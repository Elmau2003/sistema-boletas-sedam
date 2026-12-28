
// backend/src/services/correoService.js
import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';
import { pool } from '../config/db.js';
import { generarPdfDuplicado } from './duplicadoPdfService.js';

const MESES = [
  '',
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function esCorreoValido(correo) {
  if (typeof correo !== 'string') return false;
  const lim = correo.trim();
  return lim.length > 3 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lim);
}

function crearTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === 'true';
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host) {
    throw new Error('Falta configurar SMTP_HOST en las variables de entorno.');
  }

  const config = { host, port, secure };

  if (user && pass) {
    config.auth = { user, pass };
  }

  return nodemailer.createTransport(config);
}

export async function verificarConexionSmtp() {
  const transporter = crearTransporter();
  await transporter.verify();
  return true;
}

/**
 * Envía una boleta firmada por correo.
 *
 * Envío inicial:
 * - Adjunta el PDF firmado original.
 *
 * Reenvío:
 * - Genera una copia en memoria con sello DUPLICADO.
 * - No modifica ni vuelve a firmar el PDF original.
 */
export async function enviarCorreoBoleta(
  boleta,
  { esReenvio = false, motivo = null } = {}
) {
  const destino = (
    boleta.correo_objetivo ||
    boleta.correo_destino ||
    boleta.correo ||
    ''
  ).trim();

  if (!esCorreoValido(destino)) {
    throw new Error(
      `La boleta ${boleta.id || boleta.boleta_id} no tiene correo destino válido.`
    );
  }

  const rutaPdf = boleta.ruta_pdf_firmado;

  if (!rutaPdf || !fs.existsSync(rutaPdf)) {
    throw new Error(
      `No existe el PDF firmado en disco para la boleta ${boleta.id || boleta.boleta_id}.`
    );
  }

  const nombreOriginal = path.basename(
    boleta.nombre_archivo_pdf || rutaPdf
  );

  const extension = path.extname(nombreOriginal) || '.pdf';
  const nombreBase = path.basename(nombreOriginal, extension);

  let adjunto;

  if (esReenvio) {
    const pdfDuplicado = await generarPdfDuplicado(rutaPdf);

    adjunto = {
      filename: `${nombreBase}_DUPLICADO${extension}`,
      content: pdfDuplicado,
      contentType: 'application/pdf',
    };
  } else {
    adjunto = {
      filename: nombreOriginal,
      path: rutaPdf,
      contentType: 'application/pdf',
    };
  }

  const nombreMes = MESES[Number(boleta.mes)] || String(boleta.mes || '');

  const periodoTexto =
    boleta.anio && boleta.mes
      ? `${nombreMes} ${boleta.anio}`
      : 'remuneraciones';

  const prefijoAsunto = esReenvio ? '[REENVÍO DE DUPLICADO] ' : '';

  const asunto =
    `${prefijoAsunto}Boleta de Pago Firmada - ${periodoTexto} | E.P.S. SEDAM Huancayo`;

  const textoPlano = [
    `Estimado(a) ${boleta.nombres || 'trabajador(a)'},`,
    '',
    esReenvio
      ? `Adjuntamos una copia duplicada de su boleta de pago firmada digitalmente correspondiente a ${periodoTexto}.`
      : `Adjuntamos su boleta de pago firmada digitalmente correspondiente a ${periodoTexto}.`,
    boleta.dni ? `DNI: ${boleta.dni}` : null,
    esReenvio && motivo ? `Motivo de la copia: ${motivo}` : null,
    '',
    esReenvio
      ? 'El documento adjunto contiene la marca DUPLICADO y conserva la firma digital original.'
      : null,
    '',
    'E.P.S. SEDAM Huancayo - Área de Planillas / Recursos Humanos.',
  ]
    .filter(Boolean)
    .join('\n');

  const transporter = crearTransporter();
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const replyTo = process.env.SMTP_REPLY_TO || undefined;

  const info = await transporter.sendMail({
    from,
    ...(replyTo ? { replyTo } : {}),
    to: destino,
    subject: asunto,
    text: textoPlano,
    attachments: [adjunto],
  });

  return {
    messageId: info.messageId,
    accepted: info.accepted,
    rejected: info.rejected,
    destino,
    esReenvio,
    nombreAdjunto: adjunto.filename,
  };
}

export async function actualizarEstadoPlanillaSiDistribuida(
  dbClient,
  planillaId
) {
  const estadoPlanRes = await dbClient.query(
    `
    SELECT
      COUNT(*)::int AS total,
      COUNT(*) FILTER (
        WHERE estado_entrega IN (
          'PENDIENTE_FIRMA',
          'LISTO_ENVIO',
          'PENDIENTE_VENTANILLA',
          'ERROR_CORREO'
        )
      )::int AS pendientes_o_error
    FROM boletas
    WHERE planilla_id = $1
    `,
    [Number(planillaId)]
  );

  if (estadoPlanRes.rows.length === 0) return;

  const {
    total,
    pendientes_o_error: pendientesOError,
  } = estadoPlanRes.rows[0];

  if (total > 0 && pendientesOError === 0) {
    await dbClient.query(
      `
      UPDATE planillas
      SET estado = 'DISTRIBUIDO'
      WHERE id = $1 AND estado NOT IN ('ANULADA')
      `,
      [Number(planillaId)]
    );
  }
}

/**
 * Envía todas las boletas firmadas en estado LISTO_ENVIO.
 * El envío masivo siempre utiliza el PDF firmado original.
 */
export async function enviarLoteCorreoPlanilla({
  planillaId = null,
  limite = 50,
  usuarioId = null,
  ipOrigen = null,
} = {}) {
  const params = [];

  let sql = `
    SELECT
      b.id,
      b.planilla_id,
      b.trabajador_codigo,
      b.nombre_archivo_pdf,
      b.ruta_pdf_firmado,
      b.hash_sha256_firmado,
      COALESCE(b.correo_destino, t.correo) AS correo_objetivo,
      t.dni,
      t.nombres,
      p.anio,
      p.mes
    FROM boletas b
    INNER JOIN trabajadores t ON t.codigo = b.trabajador_codigo
    INNER JOIN planillas p ON p.id = b.planilla_id
    WHERE b.firmado_digitalmente = TRUE
      AND b.estado_entrega = 'LISTO_ENVIO'
  `;

  if (planillaId !== null && planillaId !== undefined) {
    params.push(Number(planillaId));
    sql += ` AND b.planilla_id = $${params.length}`;
  }

  sql += ` ORDER BY b.id ASC`;

  if (limite) {
    params.push(Number(limite));
    sql += ` LIMIT $${params.length}`;
  }

  const pendientesRes = await pool.query(sql, params);
  const pendientes = pendientesRes.rows;

  const resultado = {
    totalEvaluadas: pendientes.length,
    enviados: [],
    errores: [],
  };

  const planillasAfectadas = new Set();

  for (const boleta of pendientes) {
    planillasAfectadas.add(boleta.planilla_id);

    const destino = (boleta.correo_objetivo || '').trim();

    if (!esCorreoValido(destino)) {
      const msg = 'Sin correo electrónico válido registrado para envío.';

      await pool.query(
        `
        UPDATE boletas
        SET estado_entrega = 'ERROR_CORREO', mensaje_error = $2
        WHERE id = $1
        `,
        [boleta.id, msg]
      );

      await pool.query(
        `
        INSERT INTO auditoria_entregas
          (boleta_id, accion, detalle, usuario_id, ip_origen)
        VALUES ($1, 'ERROR_CORREO', $2, $3, $4)
        `,
        [
          boleta.id,
          `${msg} (${boleta.dni} - ${boleta.nombres})`,
          usuarioId,
          ipOrigen,
        ]
      );

      resultado.errores.push({
        boletaId: boleta.id,
        dni: boleta.dni,
        motivo: msg,
      });

      continue;
    }

    try {
      const envioInfo = await enviarCorreoBoleta(
        { ...boleta, correo_objetivo: destino },
        { esReenvio: false }
      );

      await pool.query(
        `
        UPDATE boletas
        SET
          estado_entrega = 'ENVIADO_CORREO',
          correo_destino = $2,
          enviado_en = NOW(),
          mensaje_error = NULL
        WHERE id = $1
        `,
        [boleta.id, destino]
      );

      await pool.query(
        `
        INSERT INTO auditoria_entregas
          (boleta_id, accion, detalle, usuario_id, ip_origen)
        VALUES ($1, 'CORREO_ENVIADO', $2, $3, $4)
        `,
        [
          boleta.id,
          `Enviado a ${destino} (msgId=${envioInfo.messageId || 'ok'})`,
          usuarioId,
          ipOrigen,
        ]
      );

      resultado.enviados.push({
        boletaId: boleta.id,
        dni: boleta.dni,
        destino,
      });
    } catch (err) {
      const detalleError =
        err?.message || 'Error desconocido al enviar correo';

      await pool.query(
        `
        UPDATE boletas
        SET estado_entrega = 'ERROR_CORREO', mensaje_error = $2
        WHERE id = $1
        `,
        [boleta.id, detalleError.slice(0, 500)]
      );

      await pool.query(
        `
        INSERT INTO auditoria_entregas
          (boleta_id, accion, detalle, usuario_id, ip_origen)
        VALUES ($1, 'ERROR_CORREO', $2, $3, $4)
        `,
        [
          boleta.id,
          `Fallo envío a ${destino}: ${detalleError}`,
          usuarioId,
          ipOrigen,
        ]
      );

      resultado.errores.push({
        boletaId: boleta.id,
        dni: boleta.dni,
        destino,
        motivo: detalleError,
      });
    }
  }

  for (const pId of planillasAfectadas) {
    await actualizarEstadoPlanillaSiDistribuida(pool, pId);
  }

  return resultado;
}
