// src/controllers/auth.controller.js
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'cambiar_este_secreto_en_env';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '8h';

export async function login(req, res) {
  try {
    const { correo, dni, password } = req.body;
    if (!password || (!correo && !dni)) {
      return res.status(400).json({ ok: false, error: 'Ingrese correo (o DNI) y contraseña' });
    }

    const { rows } = await pool.query(
      `SELECT id, dni, nombres, correo, password_hash, rol, activo
       FROM public.usuarios_sistema
       WHERE ($1::text IS NOT NULL AND LOWER(correo) = LOWER($1))
          OR ($2::text IS NOT NULL AND dni = $2)
       LIMIT 1`,
      [correo || null, dni || null]
    );

    const user = rows[0];
    if (!user || !user.activo) {
      return res.status(401).json({ ok: false, error: 'Credenciales inválidas o usuario inactivo' });
    }

    const coincide = await bcrypt.compare(password, user.password_hash);
    if (!coincide) {
      return res.status(401).json({ ok: false, error: 'Credenciales inválidas' });
    }

    const token = jwt.sign(
      { id: user.id, rol: user.rol, dni: user.dni },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    );

    return res.json({
      ok: true,
      token,
      usuario: {
        id: user.id,
        dni: user.dni,
        nombres: user.nombres,
        correo: user.correo,
        rol: user.rol
      }
    });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message });
  }
}

export async function perfil(req, res) {
  return res.json({ ok: true, usuario: req.usuario });
}

export async function registrarUsuario(req, res) {
  try {
    const { dni, nombres, correo, password, rol = 'OPERADOR' } = req.body;
    if (!dni || !nombres || !correo || !password) {
      return res.status(400).json({ ok: false, error: 'dni, nombres, correo y password son obligatorios' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO public.usuarios_sistema (dni, nombres, correo, password_hash, rol)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, dni, nombres, correo, rol, activo, creado_en`,
      [dni.trim(), nombres.trim(), correo.trim(), password_hash, rol]
    );

    return res.status(201).json({ ok: true, usuario: rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ ok: false, error: 'Ya existe un usuario con ese DNI o correo' });
    }
    return res.status(500).json({ ok: false, error: error.message });
  }
}