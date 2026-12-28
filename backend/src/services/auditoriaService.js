// backend/src/services/auditoriaService.js

import { pool } from '../config/db.js';

export async function obtenerAuditoriaMensual(anio, mes, usuario) {
  const primerDia = `${anio}-${String(mes).padStart(2, '0')}-01`;

  const { rows } = await pool.query(
    `
    WITH datos_historial AS (
      SELECT
        b.trabajador_codigo,
        p.anio,
        p.mes,
        b.id,
        CASE
          WHEN BTRIM(b.detalle_json->'datosLaborales'->>'fechaIngreso')
               ~ '^\\d{4}-\\d{2}-\\d{2}$'
          THEN (BTRIM(b.detalle_json->'datosLaborales'->>'fechaIngreso'))::date
          ELSE NULL
        END AS fecha_ingreso,
        CASE
          WHEN BTRIM(b.detalle_json->'datosLaborales'->>'fechaCese')
               ~ '^\\d{4}-\\d{2}-\\d{2}$'
          THEN (BTRIM(b.detalle_json->'datosLaborales'->>'fechaCese'))::date
          ELSE NULL
        END AS fecha_cese,
        NULLIF(
          BTRIM(b.detalle_json->'datosLaborales'->>'regimen'),
          ''
        ) AS regimen
      FROM public.boletas b
      INNER JOIN public.planillas p ON p.id = b.planilla_id
      WHERE p.estado <> 'ANULADA'
    ),
    historial AS (
      SELECT
        trabajador_codigo,
        (
          ARRAY_AGG(fecha_ingreso ORDER BY anio DESC, mes DESC, id DESC)
          FILTER (WHERE fecha_ingreso IS NOT NULL)
        )[1] AS fecha_ingreso_hist,
        (
          ARRAY_AGG(fecha_cese ORDER BY anio DESC, mes DESC, id DESC)
          FILTER (WHERE fecha_cese IS NOT NULL)
        )[1] AS fecha_cese_hist,
        (
          ARRAY_AGG(regimen ORDER BY anio DESC, mes DESC, id DESC)
          FILTER (WHERE regimen IS NOT NULL)
        )[1] AS regimen_hist
      FROM datos_historial
      GROUP BY trabajador_codigo
    ),
    boleta_mes AS (
      SELECT DISTINCT ON (b.trabajador_codigo)
        b.trabajador_codigo,
        b.id AS boleta_id,
        b.estado_entrega,
        b.firmado_digitalmente,
        b.canal_asignado,
        b.planilla_id,
        NULLIF(
          b.detalle_json->'datosLaborales'->>'regimen',
          ''
        ) AS regimen_mes
      FROM public.boletas b
      INNER JOIN public.planillas p ON p.id = b.planilla_id
      WHERE p.anio = $1
        AND p.mes = $2
        AND p.estado <> 'ANULADA'
      ORDER BY b.trabajador_codigo, b.id DESC
    )
    SELECT
      t.codigo,
      t.dni,
      t.nombres,
      t.activo,
      t.grupo_id,
      t.regimen AS regimen_trabajador,
      g.nombre AS grupo_nombre,
      h.fecha_ingreso_hist::text AS fecha_ingreso_hist,
      h.fecha_cese_hist::text AS fecha_cese_hist,
      COALESCE(
        bm.regimen_mes,
        h.regimen_hist,
        NULLIF(t.regimen, ''),
        g.nombre,
        'SIN RÉGIMEN'
      ) AS regimen,
      bm.boleta_id,
      bm.estado_entrega,
      bm.firmado_digitalmente,
      bm.canal_asignado,
      bm.planilla_id,
      CASE
        WHEN bm.boleta_id IS NOT NULL THEN 'CON BOLETA'
        WHEN h.fecha_ingreso_hist IS NULL THEN 'SIN HISTORIAL'
        ELSE 'SIN BOLETA'
      END AS estado_auditoria
    FROM public.trabajadores t
    LEFT JOIN public.grupos_laborales g ON g.id = t.grupo_id
    LEFT JOIN historial h ON h.trabajador_codigo = t.codigo
    LEFT JOIN boleta_mes bm ON bm.trabajador_codigo = t.codigo
    WHERE
      bm.boleta_id IS NOT NULL
      OR (
        h.fecha_ingreso_hist IS NOT NULL
        AND h.fecha_ingreso_hist <=
          (DATE_TRUNC('month', $3::date) + INTERVAL '1 month - 1 day')::date
        AND (
          h.fecha_cese_hist IS NULL
          OR h.fecha_cese_hist >= $3::date
        )
      )
      OR (
        h.fecha_ingreso_hist IS NULL
        AND t.activo = TRUE
      )
    ORDER BY regimen ASC, t.nombres ASC
    `,
    [anio, mes, primerDia]
  );

  // Obtener movimientos de todas las boletas del periodo.
  const idsBoletas = rows
    .map((row) => row.boleta_id)
    .filter((id) => id !== null);

  let movimientos = [];

  if (idsBoletas.length > 0) {
    const historialRes = await pool.query(
      `
      SELECT
        a.id,
        a.boleta_id,
        a.accion,
        a.detalle,
        a.usuario_id,
        a.ip_origen,
        a.registrado_en,
        u.nombres AS usuario_nombre,
        u.rol AS usuario_rol
      FROM public.auditoria_entregas a
      LEFT JOIN public.usuarios_sistema u
        ON u.id = a.usuario_id
      WHERE a.boleta_id = ANY($1::integer[])
      ORDER BY a.registrado_en DESC, a.id DESC
      `,
      [idsBoletas]
    );

    movimientos = historialRes.rows;
  }

  // Agrupar movimientos por boleta.
  const movimientosPorBoleta = movimientos.reduce((acc, movimiento) => {
    const id = movimiento.boleta_id;

    if (!acc[id]) {
      acc[id] = [];
    }

    acc[id].push({
      id: movimiento.id,
      accion: movimiento.accion,
      detalle: movimiento.detalle,
      usuarioId: movimiento.usuario_id,
      usuarioNombre: movimiento.usuario_nombre || 'Usuario no identificado',
      usuarioRol: movimiento.usuario_rol || null,
      ipOrigen: movimiento.ip_origen,
      registradoEn: movimiento.registrado_en,
    });

    return acc;
  }, {});

  const trabajadores = rows.map((row) => ({
    ...row,
    fecha_ingreso_hist: row.fecha_ingreso_hist
      ? String(row.fecha_ingreso_hist).slice(0, 10)
      : null,
    fecha_cese_hist: row.fecha_cese_hist
      ? String(row.fecha_cese_hist).slice(0, 10)
      : null,
    estado_boleta: row.boleta_id
      ? row.estado_entrega
      : row.estado_auditoria,
    movimientos: row.boleta_id
      ? movimientosPorBoleta[row.boleta_id] || []
      : [],
  }));

  const resumen = {
    total: trabajadores.length,
    conBoleta: trabajadores.filter(
      (t) => t.estado_auditoria === 'CON BOLETA'
    ).length,
    sinBoleta: trabajadores.filter(
      (t) => t.estado_auditoria === 'SIN BOLETA'
    ).length,
    sinHistorial: trabajadores.filter(
      (t) => t.estado_auditoria === 'SIN HISTORIAL'
    ).length,
  };

  const porRegimen = Object.values(
    trabajadores.reduce((acc, trabajador) => {
      const regimen = trabajador.regimen || 'SIN RÉGIMEN';

      if (!acc[regimen]) {
        acc[regimen] = {
          regimen,
          total: 0,
          conBoleta: 0,
          sinBoleta: 0,
          sinHistorial: 0,
          trabajadores: [],
        };
      }

      const grupo = acc[regimen];

      grupo.total += 1;

      if (trabajador.estado_auditoria === 'CON BOLETA') {
        grupo.conBoleta += 1;
      }

      if (trabajador.estado_auditoria === 'SIN BOLETA') {
        grupo.sinBoleta += 1;
      }

      if (trabajador.estado_auditoria === 'SIN HISTORIAL') {
        grupo.sinHistorial += 1;
      }

      grupo.trabajadores.push(trabajador);

      return acc;
    }, {})
  );

  return {
    periodo: { anio, mes },
    generadoEn: new Date().toISOString(),
    generadoPor: usuario?.nombres || 'Usuario no identificado',
    resumen,
    porRegimen,
    trabajadores,
  };
}