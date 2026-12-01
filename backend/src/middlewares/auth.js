// src/middlewares/auth.js
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'cambiar_este_secreto_en_env';

export async function verificarToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const [esquema, token] = authHeader.split(' ');

    if (esquema !== 'Bearer' || !token) {
      return res.status(401).json({ ok: false, error: 'Token de autenticación requerido' });
    }

    const payload = jwt.verify(token, JWT_SECRET);

    const { rows } = await pool.query(
      `SELECT id, dni, nombres, correo, rol, activo
       FROM public.usuarios_sistema
       WHERE id = $1
       LIMIT 1`,
      [payload.id]
    );

    const usuario = rows[0];
    if (!usuario || !usuario.activo) {
      return res.status(401).json({ ok: false, error: 'Usuario no autorizado o inactivo' });
    }

    req.usuario = usuario;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      return res.status(401).json({ ok: false, error: 'Token inválido o expirado' });
    }
    return res.status(500).json({ ok: false, error: error.message });
  }
}

export function permitirRoles(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({ ok: false, error: 'No autenticado' });
    }
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({ ok: false, error: 'No tiene permisos para esta acción' });
    }
    return next();
  };
}