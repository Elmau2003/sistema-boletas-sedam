// backend/src/controllers/boletas.controller.js

import fs from 'fs';
import path from 'path';
import { pool } from '../config/db.js';

import {
  listarBoletasVentanilla,
  listarBoletasEnviadas,
  registrarEntregaVentanilla,
  reenviarBoleta,
} from '../services/ventanillaService.js';

import { importarZipFirmado } from '../services/firmaImportService.js';
import { enviarLoteCorreoPlanilla } from '../services/correoService.js';
import { generarPdfDuplicado } from '../services/duplicadoPdfService.js';

function parsearIdPositivo(valor) {
  const num = Number(valor);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export async function listarBoletas(req, res) {
  try {
    const {
      planilla_id,
      trabajador_codigo,
      estado_entrega,
      canal_asignado,
    } = req.query;

    const condiciones = [];
    const params = [];

    if (planilla_id) {
      const pId = parsearIdPositivo(planilla_id);

      if (!pId) {
        return res.status(400).json({
          ok: false,
          error: 'planilla_id no válido',
        });
      }

      params.push(pId);
      condiciones.push(`b.planilla_id = $${params.length}`);
    }

    if (trabajador_codigo) {
      params.push(trabajador_codigo.trim());
      condiciones.push(`b.trabajador_codigo = $${params.length}`);
    }

    if (estado_entrega) {
      params.push(estado_entrega);
      condiciones.push(`b.estado_entrega = $${params.length}`);
    }

    if (canal_asignado) {
      params.push(canal_asignado);
      condiciones.push(`b.canal_asignado = $${params.length}`);
    }

    const whereClause = condiciones.length
      ? `WHERE ${condiciones.join(' AND ')}`
      : '';

    const { rows } = await pool.query(
      `SELECT
         b.*,
         t.dni,
         t.nombres,
         p.anio,
         p.mes,
         p.detalle AS planilla_detalle
       FROM public.boletas b
       JOIN public.trabajadores t
         ON t.codigo = b.trabajador_codigo
       JOIN public.planillas p
         ON p.id = b.planilla_id
       ${whereClause}
       ORDER BY b.id DESC`,
      params
    );

    return res.json({
      ok: true,
      total: rows.length,
      boletas: rows,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: error.message,
    });
  }
}

export async function obtenerBoleta(req, res) {
  try {
    const boletaId = parsearIdPositivo(req.params.id);

    if (!boletaId) {
      return res.status(400).json({
        ok: false,
        error: 'ID de boleta no válido',
      });
    }

    const { rows } = await pool.query(
      `SELECT
         b.*,
         t.dni,
         t.nombres,
         t.correo AS trabajador_correo,
         p.anio,
         p.mes,
         p.detalle AS planilla_detalle
       FROM public.boletas b
       JOIN public.trabajadores t
         ON t.codigo = b.trabajador_codigo
       JOIN public.planillas p
         ON p.id = b.planilla_id
       WHERE b.id = $1`,
      [boletaId]
    );

    if (!rows.length) {
      return res.status(404).json({
        ok: false,
        error: 'Boleta no encontrada',
      });
    }

    const auditoriaRes = await pool.query(
      `SELECT
         a.*,
         u.nombres AS usuario_nombre
       FROM public.auditoria_entregas a
       LEFT JOIN public.usuarios_sistema u
         ON u.id = a.usuario_id
       WHERE a.boleta_id = $1
       ORDER BY a.registrado_en DESC`,
      [boletaId]
    );

    return res.json({
      ok: true,
      boleta: rows[0],
      auditoria: auditoriaRes.rows,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: error.message,
    });
  }
}

export async function verPdfBoleta(req, res) {
  try {
    const boletaId = parsearIdPositivo(req.params.id);

    if (!boletaId) {
      return res.status(400).json({
        ok: false,
        error: 'ID de boleta no válido',
      });
    }

    const { rows } = await pool.query(
      `SELECT
         id,
         nombre_archivo_pdf,
         ruta_pdf_firmado,
         ruta_pdf_generado
       FROM public.boletas
       WHERE id = $1`,
      [boletaId]
    );

    if (!rows.length) {
      return res.status(404).json({
        ok: false,
        error: 'Boleta no encontrada',
      });
    }

    const {
      nombre_archivo_pdf,
      ruta_pdf_firmado,
      ruta_pdf_generado,
    } = rows[0];

    const candidato = ruta_pdf_firmado || ruta_pdf_generado;

    if (!candidato) {
      return res.status(404).json({
        ok: false,
        error: 'La boleta no tiene archivo PDF asociado',
      });
    }

    const rutaResuelta = path.isAbsolute(candidato)
      ? candidato
      : path.join(process.cwd(), candidato);

    if (!fs.existsSync(rutaResuelta)) {
      return res.status(404).json({
        ok: false,
        error: 'No se encontró el archivo PDF en disco',
      });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${path.basename(
        nombre_archivo_pdf || rutaResuelta
      )}"`
    );

    return res.sendFile(rutaResuelta);
  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: error.message,
    });
  }
}

/**
 * Genera y devuelve una copia PDF con el sello DUPLICADO.
 * El archivo PDF original firmado no se modifica.
 */
export async function verPdfDuplicado(req, res) {
  try {
    const boletaId = parsearIdPositivo(req.params.id);

    if (!boletaId) {
      return res.status(400).json({
        ok: false,
        error: 'ID de boleta no válido',
      });
    }

    const { rows } = await pool.query(
      `SELECT
         id,
         nombre_archivo_pdf,
         ruta_pdf_firmado
       FROM public.boletas
       WHERE id = $1`,
      [boletaId]
    );

    if (!rows.length) {
      return res.status(404).json({
        ok: false,
        error: 'Boleta no encontrada',
      });
    }

    const boleta = rows[0];
    const rutaFirmada = boleta.ruta_pdf_firmado;

    if (!rutaFirmada) {
      return res.status(404).json({
        ok: false,
        error: 'La boleta no tiene un PDF firmado asociado.',
      });
    }

    const rutaResuelta = path.isAbsolute(rutaFirmada)
      ? rutaFirmada
      : path.resolve(process.cwd(), rutaFirmada);

    if (!fs.existsSync(rutaResuelta)) {
      return res.status(404).json({
        ok: false,
        error: 'No se encontró el PDF firmado original en disco.',
      });
    }

    const pdfDuplicado = await generarPdfDuplicado(rutaResuelta);

    const nombreOriginal = path.basename(
      boleta.nombre_archivo_pdf || `boleta_${boletaId}.pdf`
    );

    const nombreBase = path.parse(nombreOriginal).name;
    const nombreDuplicado = `${nombreBase}_DUPLICADO.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${nombreDuplicado}"`
    );
    res.setHeader('Content-Length', pdfDuplicado.length);
    res.setHeader('Cache-Control', 'no-store');

    return res.send(pdfDuplicado);
  } catch (error) {
    console.error('Error al generar PDF duplicado:', error);

    return res.status(500).json({
      ok: false,
      error: error.message || 'No se pudo generar el PDF duplicado.',
    });
  }
}

export async function importarFirmasZip(req, res) {
  try {
    const planillaId =
      req.body?.planillaId !== undefined ||
      req.body?.planilla_id !== undefined
        ? parsearIdPositivo(
            req.body.planillaId ?? req.body.planilla_id
          )
        : null;

    if (
      (req.body?.planillaId || req.body?.planilla_id) &&
      !planillaId
    ) {
      return res.status(400).json({
        ok: false,
        error: 'planillaId no válido',
      });
    }

    const exigirMarcaFirmado =
      req.body?.exigirMarcaFirmado !== undefined
        ? Boolean(req.body.exigirMarcaFirmado)
        : true;

    const reporte = await importarZipFirmado({
      rutaZip: req.body?.rutaZip || null,
      bufferZip: req.file?.buffer || null,
      planillaId,
      exigirMarcaFirmado,
      usuarioId: req.usuario?.id ?? null,
      ipOrigen: req.ip ?? null,
    });

    return res.json({
      ok: true,
      reporte,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message,
    });
  }
}

export async function enviarCorreoLote(req, res) {
  try {
    const planillaId =
      req.body?.planillaId !== undefined ||
      req.body?.planilla_id !== undefined
        ? parsearIdPositivo(
            req.body.planillaId ?? req.body.planilla_id
          )
        : null;

    if (
      (req.body?.planillaId || req.body?.planilla_id) &&
      !planillaId
    ) {
      return res.status(400).json({
        ok: false,
        error: 'planillaId no válido',
      });
    }

    const resultado = await enviarLoteCorreoPlanilla({
      planillaId,
      limite: req.body?.limite
        ? Number(req.body.limite)
        : 50,
      usuarioId: req.usuario?.id ?? null,
      ipOrigen: req.ip ?? null,
    });

    return res.json({
      ok: true,
      ...resultado,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message,
    });
  }
}

export async function listarVentanilla(req, res) {
  try {
    const {
      planilla_id,
      solo_pendientes = 'true',
      q = '',
    } = req.query;

    const planillaId = planilla_id
      ? parsearIdPositivo(planilla_id)
      : null;

    if (planilla_id && !planillaId) {
      return res.status(400).json({
        ok: false,
        error: 'planilla_id no válido',
      });
    }

    const boletas = await listarBoletasVentanilla({
      planillaId,
      soloPendientes: solo_pendientes !== 'false',
      busqueda: String(q || ''),
    });

    return res.json({
      ok: true,
      total: boletas.length,
      boletas,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: error.message,
    });
  }
}

export async function listarEnviadas(req, res) {
  try {
    const {
      planilla_id,
      canal = null,
      q = '',
    } = req.query;

    const planillaId = planilla_id
      ? parsearIdPositivo(planilla_id)
      : null;

    if (planilla_id && !planillaId) {
      return res.status(400).json({
        ok: false,
        error: 'planilla_id no válido',
      });
    }

    const boletas = await listarBoletasEnviadas({
      planillaId,
      canal: canal
        ? String(canal).toUpperCase()
        : null,
      busqueda: String(q || ''),
    });

    return res.json({
      ok: true,
      total: boletas.length,
      boletas,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: error.message,
    });
  }
}

export async function entregarVentanilla(req, res) {
  try {
    const boletaId = parsearIdPositivo(req.params.id);

    if (!boletaId) {
      return res.status(400).json({
        ok: false,
        error: 'ID de boleta no válido',
      });
    }

    const resultado = await registrarEntregaVentanilla({
      boletaId,
      observacion:
        req.body?.observacion ??
        req.body?.detalle ??
        null,
      usuarioId: req.usuario?.id ?? null,
      ipOrigen: req.ip ?? null,
    });

    return res.json({
      ok: true,
      ...resultado,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message,
    });
  }
}

export async function reenviarBoletaController(req, res) {
  try {
    const boletaId = parsearIdPositivo(req.params.id);

    if (!boletaId) {
      return res.status(400).json({
        ok: false,
        error: 'ID de boleta no válido',
      });
    }

    const canal = String(
      req.body?.canal || ''
    ).trim().toUpperCase();

    if (!['CORREO', 'VENTANILLA'].includes(canal)) {
      return res.status(400).json({
        ok: false,
        error: 'Debes seleccionar CORREO o VENTANILLA.',
      });
    }

    const resultado = await reenviarBoleta({
      boletaId,
      canal,
      motivo:
        req.body?.motivo ??
        req.body?.observacion ??
        null,
      usuarioId: req.usuario?.id ?? null,
      ipOrigen: req.ip ?? null,
    });

    return res.json({
      ok: true,
      ...resultado,
    });
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message,
    });
  }
}