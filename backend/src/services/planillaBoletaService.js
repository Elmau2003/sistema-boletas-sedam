// backend/src/services/planillaBoletaService.js
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { pool } from '../config/db.js';
import { generarBoletaPdf } from './pdfGeneratorService.js';

function calcularSha256Archivo(rutaArchivo) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(rutaArchivo);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

function normalizarDni(dni) {
  const digitos = String(dni || '').replace(/\D/g, '').trim();
  return digitos.padStart(8, '0');
}

function armarNombreBoleta(anio, mes, dni) {
  const mm = String(mes).padStart(2, '0');
  return `${anio}_${mm}_${normalizarDni(dni)}.pdf`;
}

function resolverRegimenBoleta({ trabRegimen, grupoNombre, boletaRegimen, metaRegimen }) {
  for (const candidato of [trabRegimen, grupoNombre, boletaRegimen, metaRegimen]) {
    if (typeof candidato === 'string' && candidato.trim().length > 0) {
      return candidato.trim();
    }
  }
  return '';
}

function esCorreoValido(correo) {
  if (typeof correo !== 'string') return false;
  const lim = correo.trim();
  return lim.length > 3 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lim);
}

export async function procesarPlanillaYGenerarPdfs({
  metaPlanilla,
  boletasData,
  usuarioId = null,
  ipOrigen = null,
  carpetaSalidaBase = path.join(process.cwd(), 'storage', 'sin_firma'),
}) {
  if (!metaPlanilla || typeof metaPlanilla !== 'object') {
    throw new Error('Falta metaPlanilla para procesar la planilla.');
  }
  if (!Array.isArray(boletasData) || boletasData.length === 0) {
    throw new Error('boletasData debe contener al menos una boleta.');
  }

  const client = await pool.connect();
  const archivosGeneradosEnCorrida = [];

  try {
    await client.query('BEGIN');

    let grupoId = metaPlanilla.grupoId;
    if (!grupoId && metaPlanilla.grupoCodigo) {
      const grpRes = await client.query(
        'SELECT id, nombre FROM grupos_laborales WHERE codigo = $1',
        [metaPlanilla.grupoCodigo]
      );
      if (grpRes.rows.length === 0) {
        throw new Error(`No existe grupo_laborales con código: ${metaPlanilla.grupoCodigo}`);
      }
      grupoId = grpRes.rows[0].id;
    }

    const grpInfo = await client.query(
      'SELECT id, codigo, nombre FROM grupos_laborales WHERE id = $1',
      [grupoId]
    );
    if (grpInfo.rows.length === 0) {
      throw new Error(`No existe grupo_laborales con id: ${grupoId}`);
    }
    const grupo = grpInfo.rows[0];

    const totalesPlanilla = boletasData.reduce(
      (acc, b) => {
        acc.trabajadores += 1;
        acc.ingresos += Number(b.totalIngresos || 0);
        acc.descuentos += Number(b.totalDescuentos || 0);
        acc.aportes += Number(b.totalAportes || 0);
        acc.neto += Number(b.netoPagar || 0);
        return acc;
      },
      { trabajadores: 0, ingresos: 0, descuentos: 0, aportes: 0, neto: 0 }
    );

    const planillaRes = await client.query(
      `
      INSERT INTO planillas (
        grupo_id,
        anio,
        mes,
        fecha_desde,
        fecha_hasta,
        fecha_aprobacion,
        fecha_pago,
        codigo_planilla_regimen,
        detalle,
        fuente_financiamiento,
        archivo_xls_nombre,
        ruta_xls_guardado,
        total_trabajadores,
        total_ingresos,
        total_descuentos,
        total_aportes,
        total_neto,
        estado,
        cargado_por
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
        $13, $14, $15, $16, $17, 'PROCESADO', $18
      )
      ON CONFLICT (grupo_id, anio, mes, detalle) DO UPDATE SET
        fecha_desde             = COALESCE(EXCLUDED.fecha_desde, planillas.fecha_desde),
        fecha_hasta             = COALESCE(EXCLUDED.fecha_hasta, planillas.fecha_hasta),
        fecha_aprobacion        = COALESCE(EXCLUDED.fecha_aprobacion, planillas.fecha_aprobacion),
        fecha_pago              = COALESCE(EXCLUDED.fecha_pago, planillas.fecha_pago),
        codigo_planilla_regimen = COALESCE(EXCLUDED.codigo_planilla_regimen, planillas.codigo_planilla_regimen),
        fuente_financiamiento   = COALESCE(EXCLUDED.fuente_financiamiento, planillas.fuente_financiamiento),
        archivo_xls_nombre      = EXCLUDED.archivo_xls_nombre,
        ruta_xls_guardado       = EXCLUDED.ruta_xls_guardado,
        total_trabajadores      = EXCLUDED.total_trabajadores,
        total_ingresos          = EXCLUDED.total_ingresos,
        total_descuentos        = EXCLUDED.total_descuentos,
        total_aportes           = EXCLUDED.total_aportes,
        total_neto              = EXCLUDED.total_neto,
        estado                  = 'PROCESADO',
        cargado_por             = COALESCE(EXCLUDED.cargado_por, planillas.cargado_por),
        cargado_en              = NOW()
      RETURNING id
      `,
      [
        grupo.id,
        Number(metaPlanilla.anio),
        Number(metaPlanilla.mes),
        metaPlanilla.fechaDesde || null,
        metaPlanilla.fechaHasta || null,
        metaPlanilla.fechaAprobacion || null,
        metaPlanilla.fechaPago || null,
        metaPlanilla.codigoPlanillaRegimen || null,
        metaPlanilla.detalle,
        metaPlanilla.fuenteFinanciamiento || null,
        metaPlanilla.archivoXlsNombre,
        metaPlanilla.rutaXlsGuardado,
        totalesPlanilla.trabajadores,
        totalesPlanilla.ingresos.toFixed(2),
        totalesPlanilla.descuentos.toFixed(2),
        totalesPlanilla.aportes.toFixed(2),
        totalesPlanilla.neto.toFixed(2),
        usuarioId,
      ]
    );

    const planillaId = planillaRes.rows[0].id;
    const carpetaPlanilla = path.join(carpetaSalidaBase, String(planillaId));
    fs.mkdirSync(carpetaPlanilla, { recursive: true });

    const resultados = [];

    for (const b of boletasData) {
      const dniLimpiado = normalizarDni(b.dni);
      const nombreArchivoPdf = armarNombreBoleta(metaPlanilla.anio, metaPlanilla.mes, dniLimpiado);
      const rutaPdfGenerado = path.join(carpetaPlanilla, nombreArchivoPdf);

      const trabRes = await client.query(
        `
        SELECT
          t.codigo,
          t.correo,
          t.autorizo_envio_digital,
          t.regimen,
          t.grupo_id,
          g.nombre AS grupo_nombre
        FROM trabajadores t
        LEFT JOIN grupos_laborales g ON g.id = COALESCE(t.grupo_id, $2)
        WHERE t.codigo = $1
        `,
        [b.codigo, grupo.id]
      );

      if (trabRes.rows.length === 0) {
        throw new Error(`Trabajador no registrado en BD con código: ${b.codigo} (DNI ${dniLimpiado})`);
      }

      const trab = trabRes.rows[0];
      const regimenEfectivo = resolverRegimenBoleta({
        trabRegimen: trab.regimen,
        grupoNombre: trab.grupo_nombre || grupo.nombre,
        boletaRegimen: b.regimen,
        metaRegimen: metaPlanilla.regimenNombre,
      });

      await generarBoletaPdf({
        boleta: { ...b, dni: dniLimpiado, regimen: regimenEfectivo },
        metaPlanilla,
        regimenNombre: regimenEfectivo,
        grupoNombre: trab.grupo_nombre || grupo.nombre,
        rutaSalida: rutaPdfGenerado,
      });
      archivosGeneradosEnCorrida.push(rutaPdfGenerado);

      const hashGenerado = await calcularSha256Archivo(rutaPdfGenerado);
      const tieneCorreoValido = Boolean(trab.autorizo_envio_digital) && esCorreoValido(trab.correo);
      const canalAsignado = tieneCorreoValido ? 'CORREO' : 'VENTANILLA';
      const correoDestino = tieneCorreoValido ? trab.correo.trim() : null;

      const detalleJson = {
        ingresos: b.ingresos || [],
        descuentos: b.descuentos || [],
        aportes: b.aportes || [],
        jornada: {
          diasTrabajados: Number(b.diasTrabajados || 0),
          horasExtras: Number(b.horasExtras || 0),
          horasTardanza: Number(b.horasTardanza || 0),
          horasPermisos: Number(b.horasPermisos || 0),
          motivoSuspension: b.motivoSuspension || null,
        },
        datosLaborales: {
          cargo: b.cargo || null,
          area: b.area || b.costoCompleto || null,
          nivel: b.nivel || null,
          grupoOcupacional: b.grupoOcupacional || null,
          regimen: regimenEfectivo || grupo.nombre,
          fechaIngreso: b.fechaIngreso || null,
          fechaCese: b.fechaCese || null,
        },
      };

      const boletaRes = await client.query(
        `
        INSERT INTO boletas (
          planilla_id,
          trabajador_codigo,
          grupo_id,
          afp_nombre,
          carnet_afp,
          codigo_essalud,
          banco,
          cuenta_bancaria,
          costo_codigo,
          partida,
          dias_trabajados,
          horas_extras,
          horas_tardanza,
          horas_permisos,
          total_ingresos,
          total_descuentos,
          total_aportes,
          neto_pagar,
          detalle_json,
          nombre_archivo_pdf,
          ruta_pdf_generado,
          hash_sha256_generado,
          firmado_digitalmente,
          canal_asignado,
          estado_entrega,
          correo_destino
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
          $11, $12, $13, $14, $15, $16, $17, $18, $19::jsonb,
          $20, $21, $22, FALSE, $23, 'PENDIENTE_FIRMA', $24
        )
        ON CONFLICT (planilla_id, trabajador_codigo) DO UPDATE SET
          grupo_id             = EXCLUDED.grupo_id,
          afp_nombre           = EXCLUDED.afp_nombre,
          carnet_afp           = EXCLUDED.carnet_afp,
          codigo_essalud       = EXCLUDED.codigo_essalud,
          banco                = EXCLUDED.banco,
          cuenta_bancaria      = EXCLUDED.cuenta_bancaria,
          costo_codigo         = EXCLUDED.costo_codigo,
          partida              = EXCLUDED.partida,
          dias_trabajados      = EXCLUDED.dias_trabajados,
          horas_extras         = EXCLUDED.horas_extras,
          horas_tardanza       = EXCLUDED.horas_tardanza,
          horas_permisos       = EXCLUDED.horas_permisos,
          total_ingresos       = EXCLUDED.total_ingresos,
          total_descuentos     = EXCLUDED.total_descuentos,
          total_aportes        = EXCLUDED.total_aportes,
          neto_pagar           = EXCLUDED.neto_pagar,
          detalle_json         = EXCLUDED.detalle_json,
          nombre_archivo_pdf   = EXCLUDED.nombre_archivo_pdf,
          ruta_pdf_generado    = EXCLUDED.ruta_pdf_generado,
          hash_sha256_generado = EXCLUDED.hash_sha256_generado,
          canal_asignado       = EXCLUDED.canal_asignado,
          correo_destino       = EXCLUDED.correo_destino,
          estado_entrega       = CASE
                                   WHEN boletas.firmado_digitalmente = TRUE THEN boletas.estado_entrega
                                   ELSE 'PENDIENTE_FIRMA'
                                 END
        RETURNING id
        `,
        [
          planillaId,
          b.codigo,
          grupo.id,
          b.afpNombre || null,
          b.carnetAfp || null,
          b.codigoEssalud || null,
          b.banco || null,
          b.cuentaBancaria || null,
          b.costoCodigo || null,
          b.partida || null,
          Number(b.diasTrabajados || 0),
          Number(b.horasExtras || 0),
          Number(b.horasTardanza || 0),
          Number(b.horasPermisos || 0),
          Number(b.totalIngresos || 0).toFixed(2),
          Number(b.totalDescuentos || 0).toFixed(2),
          Number(b.totalAportes || 0).toFixed(2),
          Number(b.netoPagar || 0).toFixed(2),
          JSON.stringify(detalleJson),
          nombreArchivoPdf,
          rutaPdfGenerado,
          hashGenerado,
          canalAsignado,
          correoDestino,
        ]
      );

      const boletaId = boletaRes.rows[0].id;

      await client.query(
        `
        INSERT INTO auditoria_entregas (boleta_id, accion, detalle, usuario_id, ip_origen)
        VALUES ($1, 'PDF_GENERADO', $2, $3, $4)
        `,
        [
          boletaId,
          `Generado ${nombreArchivoPdf} (sha256=${hashGenerado.slice(0, 12)}..., canal=${canalAsignado})`,
          usuarioId,
          ipOrigen,
        ]
      );

      resultados.push({
        boletaId,
        codigo: b.codigo,
        dni: dniLimpiado,
        archivo: nombreArchivoPdf,
        hashGenerado,
      });
    }

    await client.query('COMMIT');

    return {
      planillaId,
      totalBoletas: resultados.length,
      boletas: resultados,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    for (const ruta of archivosGeneradosEnCorrida) {
      fs.rmSync(ruta, { force: true });
    }
    throw err;
  } finally {
    client.release();
  }
}