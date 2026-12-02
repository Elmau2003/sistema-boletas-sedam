// src/controllers/planillas.controller.js
import fs from 'fs';
import path from 'path';
import { pool } from '../config/db.js';
import { procesarArchivoBoletasXls } from '../services/xlsParserService.js';
import { procesarPlanillaYGenerarPdfs } from '../services/planillaBoletaService.js';
import { exportarZipSinFirmaPlanilla } from '../services/zipExportService.js';

function parsearIdPositivo(valor) {
  const num = Number(valor);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export async function listarPlanillas(req, res) {
  try {
    const { anio, mes, grupo_id, estado } = req.query;
    const condiciones = [];
    const params = [];

    if (anio) {
      params.push(Number(anio));
      condiciones.push(`p.anio = $${params.length}`);
    }
    if (mes) {
      params.push(Number(mes));
      condiciones.push(`p.mes = $${params.length}`);
    }
    if (grupo_id) {
      const grpId = parsearIdPositivo(grupo_id);
      if (!grpId) {
        return res.status(400).json({ ok: false, error: 'grupo_id no válido' });
      }
      params.push(grpId);
      condiciones.push(`p.grupo_id = $${params.length}`);
    }
    if (estado) {
      params.push(estado);
      condiciones.push(`p.estado = $${params.length}`);
    }

    const whereClause = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT
         p.*,
         g.nombre AS grupo_nombre,
         COUNT(b.id)::int AS total_boletas,
         COUNT(b.id) FILTER (
           WHERE COALESCE(b.firmado_digitalmente, FALSE) = FALSE
             AND COALESCE(b.estado_entrega, 'PENDIENTE_FIRMA') = 'PENDIENTE_FIRMA'
         )::int AS pendientes_firma
       FROM public.planillas p
       LEFT JOIN public.grupos_laborales g ON g.id = p.grupo_id
       LEFT JOIN public.boletas b ON b.planilla_id = p.id
       ${whereClause}
       GROUP BY p.id, g.nombre
       ORDER BY p.anio DESC, p.mes DESC, p.id DESC`,
      params
    );

    return res.json({ ok: true, total: rows.length, planillas: rows });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message });
  }
}

export async function obtenerPlanilla(req, res) {
  try {
    const planillaId = parsearIdPositivo(req.params.id);
    if (!planillaId) {
      return res.status(400).json({ ok: false, error: 'ID de planilla no válido' });
    }

    const { rows } = await pool.query(
      `SELECT p.*, g.nombre AS grupo_nombre
       FROM public.planillas p
       LEFT JOIN public.grupos_laborales g ON g.id = p.grupo_id
       WHERE p.id = $1`,
      [planillaId]
    );

    if (!rows.length) {
      return res.status(404).json({ ok: false, error: 'Planilla no encontrada' });
    }

    const boletasRes = await pool.query(
      `SELECT b.id, b.trabajador_codigo, t.dni, t.nombres, b.total_ingresos,
              b.total_descuentos, b.total_aportes, b.neto_pagar,
              b.firmado_digitalmente, b.canal_asignado, b.estado_entrega, b.nombre_archivo_pdf
       FROM public.boletas b
       JOIN public.trabajadores t ON t.codigo = b.trabajador_codigo
       WHERE b.planilla_id = $1
       ORDER BY t.nombres ASC`,
      [planillaId]
    );

    return res.json({
      ok: true,
      planilla: rows[0],
      boletas: boletasRes.rows,
    });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message });
  }
}

export async function importarPlanillaXls(req, res) {
  try {
    const grupoId = parsearIdPositivo(req.body.grupo_id ?? req.body.grupoId);
    const grupoCodigo = req.body.grupo_codigo ?? req.body.grupoCodigo ?? null;

    if (!grupoId && !grupoCodigo) {
      return res.status(400).json({ ok: false, error: 'Debe indicar grupo_id o grupo_codigo' });
    }

    let bufferArchivo = req.file?.buffer || null;
    let archivoXlsNombre = req.file?.originalname || req.body.archivoXlsNombre || 'planilla.xls';
    let rutaXlsGuardado = req.body.rutaXlsGuardado || null;

    if (!bufferArchivo && rutaXlsGuardado) {
      if (!fs.existsSync(rutaXlsGuardado)) {
        return res.status(400).json({ ok: false, error: 'No se encontró el archivo Excel en la ruta indicada' });
      }
      bufferArchivo = fs.readFileSync(rutaXlsGuardado);
      archivoXlsNombre = path.basename(rutaXlsGuardado);
    }

    if (!bufferArchivo) {
      return res.status(400).json({ ok: false, error: 'Debe adjuntar un archivo Excel (campo archivo) o indicar rutaXlsGuardado' });
    }

    if (!rutaXlsGuardado) {
      const carpetaXls = path.join(process.cwd(), 'storage', 'xls');
      fs.mkdirSync(carpetaXls, { recursive: true });
      const nombreLimpio = `${Date.now()}_${path.basename(archivoXlsNombre)}`;
      rutaXlsGuardado = path.join(carpetaXls, nombreLimpio);
      fs.writeFileSync(rutaXlsGuardado, bufferArchivo);
    }

    const { metaPlanilla, resumen, boletas } = procesarArchivoBoletasXls(bufferArchivo);

    const resultado = await procesarPlanillaYGenerarPdfs({
      metaPlanilla: {
        ...metaPlanilla,
        grupoId,
        grupoCodigo,
        archivoXlsNombre,
        rutaXlsGuardado,
      },
      boletasData: boletas,
      usuarioId: req.usuario?.id ?? null,
      ipOrigen: req.ip ?? null,
    });

    return res.status(201).json({
      ok: true,
      resumen,
      ...resultado,
    });
  } catch (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }
}

export async function exportarZipPlanilla(req, res) {
  try {
    const planillaId = parsearIdPositivo(req.params.id);
    if (!planillaId) {
      return res.status(400).json({ ok: false, error: 'ID de planilla no válido' });
    }

    const soloPendientesFirma =
      req.body?.soloPendientesFirma !== undefined ? Boolean(req.body.soloPendientesFirma) : true;

    const resultado = await exportarZipSinFirmaPlanilla({
      planillaId,
      soloPendientesFirma,
      usuarioId: req.usuario?.id ?? null,
      ipOrigen: req.ip ?? null,
    });

    return res.json({ ok: true, exportacion: resultado });
  } catch (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }
}

export async function actualizarEstadoPlanilla(req, res) {
  try {
    const planillaId = parsearIdPositivo(req.params.id);
    if (!planillaId) {
      return res.status(400).json({ ok: false, error: 'ID de planilla no válido' });
    }

    const { estado } = req.body;
    const estadosValidos = [
      'PROCESADO',
      'ZIP_EXPORTADO',
      'FIRMADO_PARCIAL',
      'FIRMADO_COMPLETO',
      'DISTRIBUIDO',
      'ANULADA',
    ];

    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({ ok: false, error: 'Estado de planilla no válido' });
    }

    const { rows } = await pool.query(
      `UPDATE public.planillas
       SET estado = $1
       WHERE id = $2
       RETURNING *`,
      [estado, planillaId]
    );

    if (!rows.length) {
      return res.status(404).json({ ok: false, error: 'Planilla no encontrada' });
    }

    return res.json({ ok: true, planilla: rows[0] });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message });
  }
}

export async function descargarZipPlanilla(req, res) {
  try {
    const planillaId = parsearIdPositivo(req.params.id);
    if (!planillaId) {
      return res.status(400).json({ ok: false, error: 'ID de planilla no válido' });
    }

    const { rows } = await pool.query(
      'SELECT id, anio, mes FROM public.planillas WHERE id = $1',
      [planillaId]
    );

    if (!rows.length) {
      return res.status(404).json({ ok: false, error: 'Planilla no encontrada' });
    }

    const { anio, mes } = rows[0];
    const mm = String(mes).padStart(2, '0');
    const carpetaSinFirma = path.join(process.cwd(), 'storage', 'exports', 'sin_firma');
    const nombreEsperado = `planilla_${planillaId}_${anio}_${mm}_sin_firma.zip`;
    let rutaZip = path.join(carpetaSinFirma, nombreEsperado);

    if (!fs.existsSync(rutaZip)) {
      const creada = await exportarZipSinFirmaPlanilla({
        planillaId,
        soloPendientesFirma: true,
        usuarioId: req.usuario?.id ?? null,
        ipOrigen: req.ip ?? null,
        carpetaSalida: carpetaSinFirma,
      });
      rutaZip = creada.rutaZip;
    }

    return res.download(rutaZip, path.basename(rutaZip));
  } catch (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }
}