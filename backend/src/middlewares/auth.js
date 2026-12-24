// src/middlewares/auth.js
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';

function obtenerJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      'JWT_SECRET no está configurado correctamente. Debe tener al menos 32 caracteres.'
    );
  }

  return secret;
}

export async function verificarToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';

    // Formato obligatorio: Authorization: Bearer <token>
    const coincidencia = authHeader.match(/^Bearer\s+(\S+)$/i);

    if (!coincidencia) {
      return res.status(401).json({
        ok: false,
        error: 'Token de autenticación requerido.'
      });
    }

    const token = coincidencia[1];
    const secret = obtenerJwtSecret();

    const payload = jwt.verify(token, secret, {
      algorithms: ['HS256']
    });

    const idUsuario = Number(payload.id);

    if (!Number.isSafeInteger(idUsuario) || idUsuario <= 0) {
      return res.status(401).json({
        ok: false,
        error: 'Token inválido.'
      });
    }

    const { rows } = await pool.query(
      `SELECT id, dni, nombres, correo, rol, activo
       FROM public.usuarios_sistema
       WHERE id = $1
       LIMIT 1`,
      [idUsuario]
    );

    const usuario = rows[0];

    if (!usuario || !usuario.activo) {
      return res.status(401).json({
        ok: false,
        error: 'Usuario no autorizado o inactivo.'
      });
    }

    req.usuario = usuario;

    return next();

  } catch (error) {
    if (
      error.name === 'TokenExpiredError' ||
      error.name === 'JsonWebTokenError' ||
      error.name === 'NotBeforeError'
    ) {
      return res.status(401).json({
        ok: false,
        error: 'Token inválido o expirado.'
      });
    }

    console.error('Error al verificar autenticación:', error);

    return res.status(500).json({
      ok: false,
      error: 'No fue posible verificar la autenticación.'
    });
  }
}

export function permitirRoles(...rolesPermitidos) {
  const rolesNormalizados = rolesPermitidos.map(rol =>
    String(rol).toUpperCase()
  );

  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({
        ok: false,
        error: 'No autenticado.'
      });
    }

    const rolUsuario = String(req.usuario.rol || '').toUpperCase();

    if (!rolesNormalizados.includes(rolUsuario)) {
      return res.status(403).json({
        ok: false,
        error: 'No tiene permisos para realizar esta acción.'
      });
    }

    return next();
  };
}
