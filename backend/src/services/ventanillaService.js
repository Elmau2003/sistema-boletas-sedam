// backend/src/services/ventanillaService.js
import fs from 'fs';
import { pool } from '../../db.js';

/**
 * Lista boletas para ventanilla (pendientes o ya entregadas).
 */
export async function listarBoletasVentanilla({
  planillaId = null,
  soloPendientes = true,
  busqueda = '',
} = {}) {
  const condiciones = [`b.firmado_digitalmente = TRUE`];
  const params = [];

  if (soloPendientes) {
    condiciones.push(`b.estado_entrega = 'PENDIENTE_VENTANILLA'`);
  } else {
    condiciones.push(`b.estado_entrega IN ('PENDIENTE_VENTANILLA', 'ENTREGADO_VENTANILLA')`);
  }

  if (planillaId !== null && planillaId !== undefined) {
    params.push(Number(planillaId));
    condiciones.push(`b.planilla_id = $${params.length}`);
  }

  if (busqueda && String(busqueda).trim().length > 0) {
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
      b.enviado_en,
      b.correo_destino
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
 * Consulta boletas ya enviadas por correo o entregadas en ventanilla
 * para visualizar o volver a enviar / reentregar.
 */
export async function listarBoletasEnviadas({
  planillaId = null,
  canal = null, // 'CORREO' | 'VENTANILLA' | null
  busqueda = '',
} = {}) {
  const condiciones = [`b.estado_entrega IN ('ENVIADO_CORREO', 'ENTREGADO_VENTANILLA')`];
  const params = [];

  if (planillaId !== null && planillaId !== undefined) {
    params.push(Number(planillaId));
    condiciones.push(`b.planilla_id = $${params.length}`);
  }

  if (canal === 'CORREO' || canal === 'VENTANILLA') {
    params.push(canal);
    condiciones.push(`b.canal_asignado = $${params.length}`);
  }

  if (busqueda && String(busqueda).trim().length > 0) {
    params.push(`%${String(busqueda).trim()}%`);
    const idx = params.length;
    condiciones.push(`(
      t.dni ILIKE $${idx}
      OR t.codigo ILIKE $${idx}
      OR t.nombres ILIKE $${idx}
      OR COALESCE(b.correo_destino, t.correo, '') ILIKE $${idx}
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
      b.canal_asignado,
      b.estado_entrega,
      COALESCE(b.correo_destino, t.correo) AS correo_destino,
      b.enviado_en,
      b.entregado_por,
      b.ruta_pdf_firmado,
      b.hash_sha256_firmado,
      (
        SELECT MAX(a.registrado_en)
        FROM auditoria_entregas a
        WHERE a.boleta_id = b.id
          AND a.accion = 'ENTREGADO_VENTANILLA'
      ) AS ultima_entrega_ventanilla_en,
      (
        SELECT COUNT(*)::int
        FROM auditoria_entregas a
        WHERE a.boleta_id = b.id
          AND a.accion IN ('CORREO_ENVIADO', 'ENTREGADO_VENTANILLA')
      ) AS total_entregas_o_envios
    FROM boletas b
    INNER JOIN trabajadores t ON t.codigo = b.trabajador_codigo
    INNER JOIN planillas p ON p.id = b.planilla_id
    WHERE ${condiciones.join(' AND ')}
    ORDER BY COALESCE(
      b.enviado_en,
      (
        SELECT MAX(a.registrado_en)
        FROM auditoria_entregas a
        WHERE a.boleta_id = b.id
          AND a.accion = 'ENTREGADO_VENTANILLA'
      )
    ) DESC NULLS LAST, b.id ASC
  `;

  const res = await pool.query(sql, params);
  return res.rows;
}

/**
 * Registra la entrega en ventanilla de una boleta firmada.
 */
export async function registrarEntregaVentanilla({
  boletaId,
  observacion = null,
  usuarioId = null,
  ipOrigen = null,
}) {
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
        b.entregado_por,
        t.dni,
        t.nombres
      FROM boletas b
      INNER JOIN trabajadores t ON t.codigo = b.trabajador_codigo
      WHERE b.id = $1
      FOR UPDATE OF b
      `,
      [Number(boletaId)]
    );

    if (bolRes.rows.length === 0) {
      throw new Error(`No existe la boleta con id: ${boletaId}`);
    }

    const boleta = bolRes.rows[0];
    if (!boleta.firmado_digitalmente || !boleta.ruta_pdf_firmado || !fs.existsSync(boleta.ruta_pdf_firmado)) {
      throw new Error(`La boleta ${boleta.id} no tiene un PDF firmado válido en disco.`);
    }

    const yaEntregada = boleta.estado_entrega === 'ENTREGADO_VENTANILLA';
    const prefijo = yaEntregada ? 'REIMPRESION_VENTANILLA' : 'ENTREGA_VENTANILLA';

    await client.query(
      `
      UPDATE boletas
      SET
        estado_entrega = 'ENTREGADO_VENTANILLA',
        entregado_por = COALESCE($2, entregado_por),
        mensaje_error = NULL
      WHERE id = $1
      `,
      [boleta.id, usuarioId]
    );

    await client.query(
      `
      INSERT INTO auditoria_entregas (boleta_id, accion, detalle, usuario_id, ip_origen)
      VALUES ($1, 'ENTREGADO_VENTANILLA', $2, $3, $4)
      `,
      [
        boleta.id,
        observacion
          ? `${prefijo} (${boleta.dni} - ${boleta.nombres}): ${observacion}`
          : `${prefijo} (${boleta.dni} - ${boleta.nombres})`,
        usuarioId,
        ipOrigen,
      ]
    );

    const estadoPlanRes = await client.query(
      `
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE estado_entrega IN ('ENVIADO_CORREO', 'ENTREGADO_VENTANILLA'))::int AS distribuidas
      FROM boletas
      WHERE planilla_id = $1
      `,
      [boleta.planilla_id]
    );

    const { total, distribuidas } = estadoPlanRes.rows[0];
    if (total > 0 && distribuidas === total) {
      await client.query(
        `
        UPDATE planillas
        SET estado = 'DISTRIBUIDO'
        WHERE id = $1 AND estado NOT IN ('ANULADA')
        `,
        [boleta.planilla_id]
      );
    }

    await client.query('COMMIT');

    return {
      boletaId: boleta.id,
      planillaId: boleta.planilla_id,
      dni: boleta.dni,
      nombres: boleta.nombres,
      estadoEntrega: 'ENTREGADO_VENTANILLA',
      esReimpresion: yaEntregada,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Reenvía por correo o reentrega en ventanilla una boleta firmada.
 */
export async function reenviarBoleta({
  boletaId,
  correoDestinoOverride = null,
  motivo = null,
  enviarFn = null,
  usuarioId = null,
  ipOrigen = null,
}) {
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
        COALESCE($2, b.correo_destino, t.correo) AS correo_objetivo,
        t.dni,
        t.nombres
      FROM boletas b
      INNER JOIN trabajadores t ON t.codigo = b.trabajador_codigo
      WHERE b.id = $1
      FOR UPDATE OF b
      `,
      [Number(boletaId), correoDestinoOverride]
    );

    if (bolRes.rows.length === 0) {
      throw new Error(`No existe la boleta con id: ${boletaId}`);
    }

    const boleta = bolRes.rows[0];
    if (!boleta.firmado_digitalmente || !boleta.ruta_pdf_firmado || !fs.existsSync(boleta.ruta_pdf_firmado)) {
      throw new Error(`La boleta ${boleta.id} aún no tiene PDF firmado en disco.`);
    }

    if (boleta.canal_asignado === 'CORREO' || boleta.correo_objetivo) {
      if (!boleta.correo_objetivo || !String(boleta.correo_objetivo).includes('@')) {
        throw new Error(`La boleta ${boleta.id} no tiene un correo destino válido para reenviar.`);
      }

      if (typeof enviarFn === 'function') {
        await enviarFn(boleta);
      }

      await client.query(
        `
        UPDATE boletas
        SET
          estado_entrega = 'ENVIADO_CORREO',
          correo_destino = $2,
          enviado_en = NOW(),
          mensaje_error = NULL
        WHERE id = $1
        `,
        [boleta.id, boleta.correo_objetivo]
      );

      await client.query(
        `
        INSERT INTO auditoria_entregas (boleta_id, accion, detalle, usuario_id, ip_origen)
        VALUES ($1, 'CORREO_ENVIADO', $2, $3, $4)
        `,
        [
          boleta.id,
          `REENVIO_CORREO a ${boleta.correo_objetivo}${motivo ? ` | Motivo: ${motivo}` : ''}`,
          usuarioId,
          ipOrigen,
        ]
      );

      await client.query('COMMIT');
      return {
        boletaId: boleta.id,
        canal: 'CORREO',
        correoDestino: boleta.correo_objetivo,
        estadoEntrega: 'ENVIADO_CORREO',
      };
    }

    await client.query(
      `
      UPDATE boletas
      SET
        estado_entrega = 'ENTREGADO_VENTANILLA',
        entregado_por = COALESCE($2, entregado_por),
        mensaje_error = NULL
      WHERE id = $1
      `,
      [boleta.id, usuarioId]
    );

    await client.query(
      `
      INSERT INTO auditoria_entregas (boleta_id, accion, detalle, usuario_id, ip_origen)
      VALUES ($1, 'ENTREGADO_VENTANILLA', $2, $3, $4)
      `,
      [
        boleta.id,
        `REIMPRESION_VENTANILLA para ${boleta.dni} - ${boleta.nombres}${motivo ? ` | Motivo: ${motivo}` : ''}`,
        usuarioId,
        ipOrigen,
      ]
    );

    await client.query('COMMIT');
    return {
      boletaId: boleta.id,
      canal: 'VENTANILLA',
      estadoEntrega: 'ENTREGADO_VENTANILLA',
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}