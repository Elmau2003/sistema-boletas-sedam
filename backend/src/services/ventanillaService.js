
import fs from 'fs';
import { pool } from '../config/db.js';
import {
  actualizarEstadoPlanillaSiDistribuida,
  enviarCorreoBoleta,
} from './correoService.js';

function esCorreoValido(correo) {
  if (typeof correo !== 'string') return false;
  const lim = correo.trim();
  return lim.length > 3 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lim);
}

/**
 * Lista boletas pendientes de entrega original en ventanilla.
 */
export async function listarBoletasVentanilla({
  planillaId = null,
  soloPendientes = true,
  busqueda = '',
} = {}) {
  const condiciones = ['b.firmado_digitalmente = TRUE'];
  const params = [];

  if (soloPendientes) {
    condiciones.push(`b.estado_entrega = 'PENDIENTE_VENTANILLA'`);
  } else {
    condiciones.push(
      `b.estado_entrega IN ('PENDIENTE_VENTANILLA', 'ENTREGADO_VENTANILLA')`
    );
  }

  if (planillaId !== null && planillaId !== undefined) {
    params.push(Number(planillaId));
    condiciones.push(`b.planilla_id = $${params.length}`);
  }

  if (busqueda && String(busqueda).trim()) {
    params.push(`%${String(busqueda).trim()}%`);
    const idx = params.length;
    condiciones.push(`(
      t.dni ILIKE $${idx}
      OR t.codigo ILIKE $${idx}
      OR t.nombres ILIKE $${idx}
      OR b.nombre_archivo_pdf ILIKE $${idx}
    )`);
  }

  const sql = `
    SELECT
      b.id AS boleta_id,
      b.planilla_id,
      p.anio,
      p.mes,
      p.detalle AS planilla_detalle,
      b.trabajador_codigo,
      t.dni,
      t.nombres,
      t.regimen,
      b.canal_asignado,
      b.estado_entrega,
      b.ruta_pdf_firmado,
      b.hash_sha256_firmado,
      b.entregado_por,
      b.entregado_presencial_en,
      b.enviado_en,
      COALESCE(
        NULLIF(TRIM(t.correo), ''),
        NULLIF(TRIM(b.correo_destino), '')
      ) AS correo_destino
    FROM boletas b
    INNER JOIN trabajadores t ON t.codigo = b.trabajador_codigo
    INNER JOIN planillas p ON p.id = b.planilla_id
    WHERE ${condiciones.join(' AND ')}
    ORDER BY t.nombres ASC, b.id ASC
  `;

  const res = await pool.query(sql, params);
  return res.rows;
}

/**
 * Lista boletas distribuidas originalmente o mediante copias.
 */
export async function listarBoletasEnviadas({
  planillaId = null,
  canal = null,
  busqueda = '',
} = {}) {
  const condiciones = [
    `b.estado_entrega IN (
      'ENVIADO_CORREO',
      'ENTREGADO_VENTANILLA',
      'REENVIADO_CORREO',
      'ENTREGADO_COPIA'
    )`,
  ];

  const params = [];

  if (planillaId !== null && planillaId !== undefined) {
    params.push(Number(planillaId));
    condiciones.push(`b.planilla_id = $${params.length}`);
  }

  if (canal === 'CORREO' || canal === 'VENTANILLA') {
    params.push(canal);
    condiciones.push(`b.canal_asignado = $${params.length}`);
  }

  if (busqueda && String(busqueda).trim()) {
    params.push(`%${String(busqueda).trim()}%`);
    const idx = params.length;
    condiciones.push(`(
      t.dni ILIKE $${idx}
      OR t.codigo ILIKE $${idx}
      OR t.nombres ILIKE $${idx}
      OR COALESCE(t.correo, b.correo_destino, '') ILIKE $${idx}
    )`);
  }

  const sql = `
    SELECT
      b.id AS boleta_id,
      b.planilla_id,
      p.anio,
      p.mes,
      b.trabajador_codigo,
      t.dni,
      t.nombres,
      t.correo AS trabajador_correo,
      t.autorizo_envio_digital,
      b.canal_asignado,
      b.estado_entrega,
      COALESCE(
        NULLIF(TRIM(t.correo), ''),
        NULLIF(TRIM(b.correo_destino), '')
      ) AS correo_destino,
      b.enviado_en,
      b.entregado_por,
      b.entregado_presencial_en,
      b.ruta_pdf_firmado,
      b.hash_sha256_firmado,

      (
        SELECT MAX(a.registrado_en)
        FROM auditoria_entregas a
        WHERE a.boleta_id = b.id
          AND a.accion IN (
            'ENTREGADO_VENTANILLA',
            'ENTREGA_COPIA_VENTANILLA'
          )
      ) AS ultima_entrega_ventanilla_en,

      (
        SELECT COUNT(*)::int
        FROM auditoria_entregas a
        WHERE a.boleta_id = b.id
          AND a.accion IN (
            'CORREO_ENVIADO',
            'ENTREGADO_VENTANILLA',
            'REENVIO_CORREO',
            'ENTREGA_COPIA_VENTANILLA'
          )
      ) AS total_entregas_o_envios

    FROM boletas b
    INNER JOIN trabajadores t ON t.codigo = b.trabajador_codigo
    INNER JOIN planillas p ON p.id = b.planilla_id

    WHERE ${condiciones.join(' AND ')}

    ORDER BY (
      SELECT MAX(a.registrado_en)
      FROM auditoria_entregas a
      WHERE a.boleta_id = b.id
    ) DESC NULLS LAST, b.id ASC
  `;

  const res = await pool.query(sql, params);
  return res.rows;
}

/**
 * Registra la entrega original en ventanilla.
 */
export async function registrarEntregaVentanilla({
  boletaId,
  observacion = null,
  usuarioId = null,
  ipOrigen = null,
}) {
  const idNum = Number(boletaId);

  if (!Number.isInteger(idNum) || idNum <= 0) {
    throw new Error(`boletaId inválido: ${boletaId}`);
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const bolRes = await client.query(
      `
      SELECT
        b.id,
        b.planilla_id,
        b.trabajador_codigo,
        b.firmado_digitalmente,
        b.ruta_pdf_firmado,
        b.estado_entrega,
        t.dni,
        t.nombres
      FROM boletas b
      INNER JOIN trabajadores t ON t.codigo = b.trabajador_codigo
      WHERE b.id = $1
      FOR UPDATE OF b
      `,
      [idNum]
    );

    if (!bolRes.rows.length) {
      throw new Error(`No existe la boleta con id: ${boletaId}`);
    }

    const boleta = bolRes.rows[0];

    if (
      !boleta.firmado_digitalmente ||
      !boleta.ruta_pdf_firmado ||
      !fs.existsSync(boleta.ruta_pdf_firmado)
    ) {
      throw new Error(
        `La boleta ${boleta.id} no tiene un PDF firmado válido en disco.`
      );
    }

    if (boleta.estado_entrega !== 'PENDIENTE_VENTANILLA') {
      throw new Error(
        'Esta boleta no está pendiente de su entrega original por ventanilla.'
      );
    }

    await client.query(
      `
      UPDATE boletas
      SET
        estado_entrega = 'ENTREGADO_VENTANILLA',
        canal_asignado = 'VENTANILLA',
        entregado_por = COALESCE($2, entregado_por),
        entregado_presencial_en = NOW(),
        mensaje_error = NULL
      WHERE id = $1
      `,
      [boleta.id, usuarioId]
    );

    await client.query(
      `
      INSERT INTO auditoria_entregas
        (boleta_id, accion, detalle, usuario_id, ip_origen)
      VALUES ($1, 'ENTREGADO_VENTANILLA', $2, $3, $4)
      `,
      [
        boleta.id,
        observacion
          ? `ENTREGA_ORIGINAL (${boleta.dni} - ${boleta.nombres}): ${observacion}`
          : `ENTREGA_ORIGINAL (${boleta.dni} - ${boleta.nombres})`,
        usuarioId,
        ipOrigen,
      ]
    );

    await actualizarEstadoPlanillaSiDistribuida(
      client,
      boleta.planilla_id
    );

    await client.query('COMMIT');

    return {
      boletaId: boleta.id,
      planillaId: boleta.planilla_id,
      dni: boleta.dni,
      nombres: boleta.nombres,
      estadoEntrega: 'ENTREGADO_VENTANILLA',
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Registra una copia de una boleta previamente distribuida.
 *
 * CORREO:
 * - exige autorización digital vigente;
 * - utiliza exclusivamente el correo registrado del trabajador;
 * - cambia el estado después del envío SMTP exitoso.
 *
 * VENTANILLA:
 * - registra la entrega física de la copia;
 * - no requiere afiliación al correo.
 */
export async function reenviarBoleta({
  boletaId,
  canal,
  motivo = null,
  enviarFn = null,
  usuarioId = null,
  ipOrigen = null,
}) {
  const idNum = Number(boletaId);
  const canalNormalizado = String(canal || '').trim().toUpperCase();

  if (!Number.isInteger(idNum) || idNum <= 0) {
    throw new Error(`boletaId inválido: ${boletaId}`);
  }

  if (!['CORREO', 'VENTANILLA'].includes(canalNormalizado)) {
    throw new Error('Debes seleccionar un canal válido: CORREO o VENTANILLA.');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const bolRes = await client.query(
      `
      SELECT
        b.id,
        b.planilla_id,
        b.trabajador_codigo,
        b.canal_asignado,
        b.estado_entrega,
        b.firmado_digitalmente,
        b.ruta_pdf_firmado,
        b.nombre_archivo_pdf,
        b.hash_sha256_firmado,
        b.correo_destino,
        t.dni,
        t.nombres,
        t.correo AS trabajador_correo,
        t.autorizo_envio_digital,
        p.anio,
        p.mes
      FROM boletas b
      INNER JOIN trabajadores t ON t.codigo = b.trabajador_codigo
      INNER JOIN planillas p ON p.id = b.planilla_id
      WHERE b.id = $1
      FOR UPDATE OF b
      `,
      [idNum]
    );

    if (!bolRes.rows.length) {
      throw new Error(`No existe la boleta con id: ${boletaId}`);
    }

    const boleta = bolRes.rows[0];

    const estadosDistribuidos = [
      'ENVIADO_CORREO',
      'ENTREGADO_VENTANILLA',
      'REENVIADO_CORREO',
      'ENTREGADO_COPIA',
    ];

    if (!estadosDistribuidos.includes(boleta.estado_entrega)) {
      throw new Error(
        'Solo puedes emitir copias de boletas que ya fueron distribuidas originalmente.'
      );
    }

    if (
      !boleta.firmado_digitalmente ||
      !boleta.ruta_pdf_firmado ||
      !fs.existsSync(boleta.ruta_pdf_firmado)
    ) {
      throw new Error(
        `La boleta ${boleta.id} no tiene un PDF firmado válido en disco.`
      );
    }

    const motivoTexto = String(motivo || '').trim();

    // ---------------------------------------------
    // COPIA POR CORREO
    // ---------------------------------------------
    if (canalNormalizado === 'CORREO') {
      if (!boleta.autorizo_envio_digital) {
        throw new Error(
          'No se puede enviar la copia por correo: el trabajador no tiene autorización para el envío digital de boletas.'
        );
      }

      const destino = String(boleta.trabajador_correo || '').trim();

      if (!esCorreoValido(destino)) {
        throw new Error(
          'El trabajador tiene autorización digital, pero no tiene un correo electrónico válido registrado.'
        );
      }

      const ejecutorEnvio =
        typeof enviarFn === 'function'
          ? enviarFn
          : (b) =>
              enviarCorreoBoleta(b, {
                esReenvio: true,
                motivo: motivoTexto || 'Solicitud de copia',
              });

      await ejecutorEnvio({
        ...boleta,
        correo_objetivo: destino,
      });

      // El estado cambia únicamente si el envío SMTP fue exitoso.
      await client.query(
        `
        UPDATE boletas
        SET
          estado_entrega = 'REENVIADO_CORREO',
          canal_asignado = 'CORREO',
          correo_destino = $2,
          enviado_en = NOW(),
          mensaje_error = NULL
        WHERE id = $1
        `,
        [boleta.id, destino]
      );

      await client.query(
        `
        INSERT INTO auditoria_entregas
          (boleta_id, accion, detalle, usuario_id, ip_origen)
        VALUES ($1, 'REENVIO_CORREO', $2, $3, $4)
        `,
        [
          boleta.id,
          `COPIA_REENVIADA_POR_CORREO a ${destino}. Periodo: ${boleta.mes}/${boleta.anio}. ${
            motivoTexto ? `Motivo: ${motivoTexto}` : ''
          }`,
          usuarioId,
          ipOrigen,
        ]
      );

      await actualizarEstadoPlanillaSiDistribuida(
        client,
        boleta.planilla_id
      );

      await client.query('COMMIT');

      return {
        boletaId: boleta.id,
        canal: 'CORREO',
        correoDestino: destino,
        estadoAnterior: boleta.estado_entrega,
        estadoEntrega: 'REENVIADO_CORREO',
      };
    }

    // ---------------------------------------------
    // COPIA FÍSICA POR VENTANILLA
    // ---------------------------------------------
    await client.query(
      `
      UPDATE boletas
      SET
        estado_entrega = 'ENTREGADO_COPIA',
        canal_asignado = 'VENTANILLA',
        entregado_por = COALESCE($2, entregado_por),
        entregado_presencial_en = NOW(),
        mensaje_error = NULL
      WHERE id = $1
      `,
      [boleta.id, usuarioId]
    );

    await client.query(
      `
      INSERT INTO auditoria_entregas
        (boleta_id, accion, detalle, usuario_id, ip_origen)
      VALUES ($1, 'ENTREGA_COPIA_VENTANILLA', $2, $3, $4)
      `,
      [
        boleta.id,
        `COPIA_ENTREGADA_FISICAMENTE. Periodo: ${boleta.mes}/${boleta.anio}. DNI: ${boleta.dni}. Trabajador: ${boleta.nombres}. ${
          motivoTexto ? `Motivo: ${motivoTexto}` : ''
        }`,
        usuarioId,
        ipOrigen,
      ]
    );

    await actualizarEstadoPlanillaSiDistribuida(
      client,
      boleta.planilla_id
    );

    await client.query('COMMIT');

    return {
      boletaId: boleta.id,
      canal: 'VENTANILLA',
      estadoAnterior: boleta.estado_entrega,
      estadoEntrega: 'ENTREGADO_COPIA',
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
