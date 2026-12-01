// src/controllers/grupos.controller.js
import { pool } from '../config/db.js';

export async function listarGrupos(req, res) {
  try {
    const { rows } = await pool.query(
      'SELECT id, codigo, nombre, orden, activo FROM public.grupos_laborales ORDER BY orden ASC, id ASC'
    );
    return res.json({ ok: true, grupos: rows });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message });
  }
}