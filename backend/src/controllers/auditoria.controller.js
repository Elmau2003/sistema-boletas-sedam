// backend/src/controllers/auditoria.controller.js
import { obtenerAuditoriaMensual } from '../services/auditoriaService.js';

export async function consultarAuditoria(req, res) {
  try {
    const anio = Number(req.query.anio);
    const mes = Number(req.query.mes);

    if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) {
      return res.status(400).json({
        ok: false,
        error: 'El año indicado no es válido.',
      });
    }

    if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
      return res.status(400).json({
        ok: false,
        error: 'El mes debe estar entre 1 y 12.',
      });
    }

    const auditoria = await obtenerAuditoriaMensual(
      anio,
      mes,
      req.usuario
    );

    return res.json({ ok: true, auditoria });
  } catch (error) {
    console.error('Error al consultar auditoría mensual:', error);
    return res.status(500).json({
      ok: false,
      error: 'No se pudo generar la auditoría mensual.',
    });
  }
}
