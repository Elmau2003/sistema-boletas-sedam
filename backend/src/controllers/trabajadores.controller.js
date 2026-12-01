// src/controllers/trabajadores.controller.js
import { pool } from '../config/db.js';

export async function listarTrabajadores(req, res) {
  try {
    const { buscar = '', grupo_id, activo } = req.query;
    const condiciones = [];
    const params = [];

    if (buscar.trim()) {
      params.push(`%${buscar.trim()}%`);
      const idx = params.length;
      condiciones.push(`(t.codigo ILIKE $${idx} OR t.dni ILIKE $${idx} OR t.nombres ILIKE $${idx})`);
    }
    if (grupo_id) {
      params.push(Number(grupo_id));
      condiciones.push(`t.grupo_id = $${params.length}`);
    }
    if (activo !== undefined && activo !== '') {
      params.push(activo === 'true');
      condiciones.push(`t.activo = $${params.length}`);
    }

    const whereClause = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT t.*, g.nombre AS grupo_nombre, g.codigo AS grupo_codigo
       FROM public.trabajadores t
       LEFT JOIN public.grupos_laborales g ON g.id = t.grupo_id
       ${whereClause}
       ORDER BY t.nombres ASC`,
      params
    );

    return res.json({ ok: true, total: rows.length, trabajadores: rows });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message });
  }
}

export async function obtenerTrabajador(req, res) {
  try {
    const { codigo } = req.params;
    const { rows } = await pool.query(
      `SELECT t.*, g.nombre AS grupo_nombre
       FROM public.trabajadores t
       LEFT JOIN public.grupos_laborales g ON g.id = t.grupo_id
       WHERE t.codigo = $1 OR t.dni = $1
       LIMIT 1`,
      [codigo]
    );
    if (!rows.length) {
      return res.status(404).json({ ok: false, error: 'Trabajador no encontrado' });
    }
    return res.json({ ok: true, trabajador: rows[0] });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message });
  }
}

export async function crearTrabajador(req, res) {
  try {
    const {
      codigo, dni, nombres, grupo_id, cargo = null, area = null, nivel = null,
      regimen = null, fecha_ingreso = null, fecha_cese = null, correo = null,
      telefono = null, autorizo_envio_digital = false, nro_solicitud_digital = null,
      fecha_solicitud_digital = null, activo = true, grupo_ocupacional = null
    } = req.body;

    if (!codigo || !dni || !nombres) {
      return res.status(400).json({ ok: false, error: 'codigo, dni y nombres son obligatorios' });
    }

    const { rows } = await pool.query(
      `INSERT INTO public.trabajadores (
        codigo, dni, nombres, grupo_id, cargo, area, nivel, regimen,
        fecha_ingreso, fecha_cese, correo, telefono, autorizo_envio_digital,
        nro_solicitud_digital, fecha_solicitud_digital, activo, grupo_ocupacional
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12, $13,
        $14, $15, $16, $17
      ) RETURNING *`,
      [
        codigo.trim(), dni.trim(), nombres.trim(), grupo_id || null, cargo, area, nivel, regimen,
        fecha_ingreso, fecha_cese, correo, telefono, Boolean(autorizo_envio_digital),
        nro_solicitud_digital, fecha_solicitud_digital, Boolean(activo), grupo_ocupacional
      ]
    );

    return res.status(201).json({ ok: true, trabajador: rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ ok: false, error: 'Ya existe un trabajador con ese código o DNI' });
    }
    if (error.code === '23503') {
      return res.status(400).json({ ok: false, error: 'El grupo_id indicado no existe en grupos_laborales' });
    }
    return res.status(500).json({ ok: false, error: error.message });
  }
}

export async function actualizarTrabajador(req, res) {
  try {
    const { codigo } = req.params;
    const camposPermitidos = [
      'dni', 'nombres', 'grupo_id', 'cargo', 'area', 'nivel', 'regimen',
      'fecha_ingreso', 'fecha_cese', 'correo', 'telefono', 'autorizo_envio_digital',
      'nro_solicitud_digital', 'fecha_solicitud_digital', 'activo', 'grupo_ocupacional'
    ];

    const sets = [];
    const params = [];

    for (const campo of camposPermitidos) {
      if (req.body[campo] !== undefined) {
        let valor = req.body[campo];
        if (campo === 'activo' && typeof valor === 'string') {
          valor = valor === 'true';
        }
        if (campo === 'autorizo_envio_digital' && typeof valor === 'string') {
          valor = valor === 'true';
        }
        params.push(valor);
        sets.push(`${campo} = $${params.length}`);
      }
    }

    if (!sets.length) {
      return res.status(400).json({ ok: false, error: 'No se enviaron campos para actualizar' });
    }

    sets.push('actualizado_en = NOW()');
    params.push(codigo);

    const { rows } = await pool.query(
      `UPDATE public.trabajadores
       SET ${sets.join(', ')}
       WHERE codigo = $${params.length}
       RETURNING *`,
      params
    );

    if (!rows.length) {
      return res.status(404).json({ ok: false, error: 'Trabajador no encontrado' });
    }

    return res.json({ ok: true, trabajador: rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ ok: false, error: 'Ya existe un trabajador con ese DNI o dato único' });
    }
    if (error.code === '23503') {
      return res.status(400).json({ ok: false, error: 'El grupo_id indicado no existe en grupos_laborales' });
    }
    return res.status(500).json({ ok: false, error: error.message });
  }
}