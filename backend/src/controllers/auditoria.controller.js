
// backend/src/controllers/auditoria.controller.js

import * as XLSX from 'xlsx';
import { obtenerAuditoriaMensual } from '../services/auditoriaService.js';

function validarPeriodo(req, res) {
  const anio = Number(req.query.anio);
  const mes = Number(req.query.mes);

  if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) {
    res.status(400).json({
      ok: false,
      error: 'El año indicado no es válido.',
    });
    return null;
  }

  if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
    res.status(400).json({
      ok: false,
      error: 'El mes debe estar entre 1 y 12.',
    });
    return null;
  }

  return { anio, mes };
}

function formatearFecha(fecha) {
  if (!fecha) return '';

  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) return '';

  return valor.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatearFechaHora(fecha) {
  if (!fecha) return '';

  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) return '';

  return valor.toLocaleString('es-PE');
}

function obtenerCanal(accion) {
  const canales = {
    CORREO_ENVIADO: 'CORREO',
    REENVIO_CORREO: 'CORREO',
    ERROR_CORREO: 'CORREO',
    ENTREGADO_VENTANILLA: 'VENTANILLA',
    ENTREGA_COPIA_VENTANILLA: 'VENTANILLA',
  };

  return canales[accion] || 'NO ESPECIFICADO';
}

function crearHoja(libro, datos, nombre, anchos) {
  const hoja = XLSX.utils.json_to_sheet(datos);
  hoja['!cols'] = anchos.map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(libro, hoja, nombre);
}

export async function consultarAuditoria(req, res) {
  try {
    const periodo = validarPeriodo(req, res);
    if (!periodo) return;

    const auditoria = await obtenerAuditoriaMensual(
      periodo.anio,
      periodo.mes,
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

export async function exportarAuditoriaExcel(req, res) {
  try {
    const periodo = validarPeriodo(req, res);
    if (!periodo) return;

    const auditoria = await obtenerAuditoriaMensual(
      periodo.anio,
      periodo.mes,
      req.usuario
    );

    const libro = XLSX.utils.book_new();

    const nombreMes = new Date(
      periodo.anio,
      periodo.mes - 1,
      1
    ).toLocaleDateString('es-PE', {
      month: 'long',
    });

    // HOJA 1: RESUMEN GENERAL Y POR RÉGIMEN.
    const resumen = [
      { Indicador: 'Institución', Resultado: 'E.P.S. SEDAM Huancayo S.A.' },
      { Indicador: 'Periodo', Resultado: `${nombreMes} ${periodo.anio}` },
      { Indicador: 'Generado por', Resultado: auditoria.generadoPor },
      { Indicador: 'Fecha y hora de generación', Resultado: formatearFechaHora(auditoria.generadoEn) },
      { Indicador: 'Total de trabajadores', Resultado: auditoria.resumen.total },
      { Indicador: 'Con boleta', Resultado: auditoria.resumen.conBoleta },
      { Indicador: 'Sin boleta', Resultado: auditoria.resumen.sinBoleta },
      { Indicador: 'Sin historial', Resultado: auditoria.resumen.sinHistorial },
      {},
      { Indicador: 'RESUMEN POR RÉGIMEN LABORAL', Resultado: '' },
      {
        Régimen: 'Régimen',
        Total: 'Total',
        'Con boleta': 'Con boleta',
        'Sin boleta': 'Sin boleta',
        'Sin historial': 'Sin historial',
      },
      ...auditoria.porRegimen.map((grupo) => ({
        Régimen: grupo.regimen,
        Total: grupo.total,
        'Con boleta': grupo.conBoleta,
        'Sin boleta': grupo.sinBoleta,
        'Sin historial': grupo.sinHistorial,
      })),
    ];

    const hojaResumen = XLSX.utils.aoa_to_sheet([
      ['INFORME DE AUDITORÍA DE BOLETAS'],
      ['E.P.S. SEDAM Huancayo S.A.'],
      [],
      ['Indicador', 'Resultado'],
      ...resumen.slice(0, 8).map((fila) => [
        fila.Indicador || '',
        fila.Resultado ?? '',
      ]),
      [],
      ['RESUMEN POR RÉGIMEN LABORAL'],
      ['Régimen', 'Total', 'Con boleta', 'Sin boleta', 'Sin historial'],
      ...auditoria.porRegimen.map((grupo) => [
        grupo.regimen,
        grupo.total,
        grupo.conBoleta,
        grupo.sinBoleta,
        grupo.sinHistorial,
      ]),
    ]);

    hojaResumen['!cols'] = [
      { wch: 32 },
      { wch: 28 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
    ];

    XLSX.utils.book_append_sheet(libro, hojaResumen, 'Resumen');

    // HOJA 2: TRABAJADORES.
    const trabajadores = auditoria.trabajadores.map((trabajador) => ({
      'Código': trabajador.codigo,
      'DNI': trabajador.dni,
      'Apellidos y nombres': trabajador.nombres,
      'Régimen laboral': trabajador.regimen,
      'Grupo laboral': trabajador.grupo_nombre || '',
      'Fecha de ingreso': formatearFecha(trabajador.fecha_ingreso_hist),
      'Fecha de cese': formatearFecha(trabajador.fecha_cese_hist),
      'ID de boleta': trabajador.boleta_id || '',
      'Estado de auditoría': trabajador.estado_auditoria,
      'Estado de entrega': trabajador.estado_entrega || '',
      'Canal asignado': trabajador.canal_asignado || '',
      'Cantidad de movimientos': trabajador.movimientos?.length || 0,
    }));

    crearHoja(
      libro,
      trabajadores,
      'Trabajadores',
      [14, 14, 38, 24, 24, 18, 18, 14, 22, 24, 18, 22]
    );

    // HOJA 3: HISTORIAL DE MOVIMIENTOS.
    const movimientos = [];

    for (const trabajador of auditoria.trabajadores) {
      for (const movimiento of trabajador.movimientos || []) {
        movimientos.push({
          'ID de boleta': trabajador.boleta_id || '',
          'Código trabajador': trabajador.codigo,
          'DNI': trabajador.dni,
          'Trabajador': trabajador.nombres,
          'Régimen laboral': trabajador.regimen,
          'Fecha y hora': formatearFechaHora(movimiento.registradoEn),
          'Acción': movimiento.accion,
          'Canal': obtenerCanal(movimiento.accion),
          'Detalle / Motivo': movimiento.detalle || '',
          'Usuario responsable': movimiento.usuarioNombre || '',
          'Rol del usuario': movimiento.usuarioRol || '',
          'IP de origen': movimiento.ipOrigen || '',
        });
      }
    }

    crearHoja(
      libro,
      movimientos,
      'Movimientos',
      [14, 18, 14, 38, 24, 24, 32, 20, 48, 28, 18, 20]
    );

    // Generar archivo en memoria.
    const buffer = XLSX.write(libro, {
      type: 'buffer',
      bookType: 'xlsx',
      compression: true,
    });

    const nombreArchivo =
      `auditoria_sedam_${periodo.anio}_${String(periodo.mes).padStart(2, '0')}.xlsx`;

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${nombreArchivo}"`
    );

    res.setHeader('Content-Length', buffer.length);

    return res.send(buffer);
  } catch (error) {
    console.error('Error al exportar auditoría Excel:', error);

    return res.status(500).json({
      ok: false,
      error: 'No se pudo exportar la auditoría a Excel.',
    });
  }
}
