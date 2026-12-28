
// backend/src/middlewares/auth.js

import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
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
    const coincidencia = authHeader.match(/^Bearer\s+(\S+)$/i);

    if (!coincidencia) {
      return res.status(401).json({
        ok: false,
        error: 'Token de autenticación requerido.'
      });
    }

    const token = coincidencia[1];
    const payload = jwt.verify(token, obtenerJwtSecret(), {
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
      `SELECT id, dni, nombres, correo, rol, activo, password_hash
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

    const cambioPasswordPendiente = await bcrypt.compare(
      usuario.dni,
      usuario.password_hash
    );

    req.usuario = {
      id: usuario.id,
      dni: usuario.dni,
      nombres: usuario.nombres,
      correo: usuario.correo,
      rol: usuario.rol,
      cambioPasswordPendiente
    };

    const ruta = req.originalUrl.split('?')[0];

    const esPerfil = ruta.endsWith('/auth/me');
    const esCambioPassword =
      ruta.endsWith('/auth/cambiar-password') &&
      req.method === 'POST';

    if (
      cambioPasswordPendiente &&
      !esPerfil &&
      !esCambioPassword
    ) {
      return res.status(403).json({
        ok: false,
        codigo: 'PASSWORD_CHANGE_REQUIRED',
        error: 'Debe cambiar su contraseña antes de continuar.'
      });
    }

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
