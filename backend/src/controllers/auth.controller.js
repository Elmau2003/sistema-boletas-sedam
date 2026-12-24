// src/controllers/auth.controller.js
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';

const JWT_EXPIRES = process.env.JWT_EXPIRES || '8h';

const ROLES_VALIDOS = [
  'ADMIN',
  'SUPERVISOR',
  'OPERADOR',
  'VENTANILLA',
  'AUDITOR'
];

function obtenerJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      'JWT_SECRET no está configurado correctamente. Debe tener al menos 32 caracteres.'
    );
  }

  return secret;
}

function validarCorreo(correo) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

export async function login(req, res) {
  try {
    const { correo, dni, password } = req.body || {};

    const correoNormalizado =
      typeof correo === 'string' ? correo.trim().toLowerCase() : '';

    const dniNormalizado =
      typeof dni === 'string' ? dni.trim() : '';

    if (typeof password !== 'string' || !password) {
      return res.status(400).json({
        ok: false,
        error: 'Ingrese su contraseña.'
      });
    }

    // Se debe utilizar un único identificador: correo o DNI.
    if ((!correoNormalizado && !dniNormalizado) ||
        (correoNormalizado && dniNormalizado)) {
      return res.status(400).json({
        ok: false,
        error: 'Ingrese únicamente su correo o su DNI.'
      });
    }

    let resultado;

    if (correoNormalizado) {
      if (!validarCorreo(correoNormalizado)) {
        return res.status(400).json({
          ok: false,
          error: 'El formato del correo electrónico no es válido.'
        });
      }

      resultado = await pool.query(
        `SELECT id, dni, nombres, correo, password_hash, rol, activo
         FROM public.usuarios_sistema
         WHERE LOWER(correo) = $1
         LIMIT 1`,
        [correoNormalizado]
      );
    } else {
      if (!/^\d{8}$/.test(dniNormalizado)) {
        return res.status(400).json({
          ok: false,
          error: 'El DNI debe contener exactamente 8 dígitos.'
        });
      }

      resultado = await pool.query(
        `SELECT id, dni, nombres, correo, password_hash, rol, activo
         FROM public.usuarios_sistema
         WHERE dni = $1
         LIMIT 1`,
        [dniNormalizado]
      );
    }

    const usuario = resultado.rows[0];

    // Mensaje genérico para no revelar si existe una cuenta.
    if (!usuario || !usuario.activo) {
      return res.status(401).json({
        ok: false,
        error: 'Credenciales inválidas o usuario inactivo.'
      });
    }

    const passwordCorrecta = await bcrypt.compare(
      password,
      usuario.password_hash
    );

    if (!passwordCorrecta) {
      return res.status(401).json({
        ok: false,
        error: 'Credenciales inválidas.'
      });
    }

    const secret = obtenerJwtSecret();

    const token = jwt.sign(
      {
        id: usuario.id,
        rol: usuario.rol,
        dni: usuario.dni
      },
      secret,
      {
        expiresIn: JWT_EXPIRES,
        algorithm: 'HS256'
      }
    );

    return res.json({
      ok: true,
      token,
      usuario: {
        id: usuario.id,
        dni: usuario.dni,
        nombres: usuario.nombres,
        correo: usuario.correo,
        rol: usuario.rol
      }
    });

  } catch (error) {
    console.error('Error en login:', error);

    return res.status(500).json({
      ok: false,
      error: 'No fue posible iniciar sesión. Intente nuevamente.'
    });
  }
}

export async function perfil(req, res) {
  return res.json({
    ok: true,
    usuario: req.usuario
  });
}

export async function registrarUsuario(req, res) {
  try {
    const {
      dni,
      nombres,
      correo,
      password,
      rol = 'OPERADOR'
    } = req.body || {};

    const dniNormalizado =
      typeof dni === 'string' ? dni.trim() : '';

    const nombresNormalizados =
      typeof nombres === 'string' ? nombres.trim() : '';

    const correoNormalizado =
      typeof correo === 'string' ? correo.trim().toLowerCase() : '';

    const rolNormalizado =
      typeof rol === 'string' ? rol.trim().toUpperCase() : '';

    if (!dniNormalizado || !nombresNormalizados ||
        !correoNormalizado || typeof password !== 'string') {
      return res.status(400).json({
        ok: false,
        error: 'DNI, nombres, correo y contraseña son obligatorios.'
      });
    }

    if (!/^\d{8}$/.test(dniNormalizado)) {
      return res.status(400).json({
        ok: false,
        error: 'El DNI debe contener exactamente 8 dígitos.'
      });
    }

    if (nombresNormalizados.length > 150) {
      return res.status(400).json({
        ok: false,
        error: 'Los nombres superan la longitud permitida.'
      });
    }

    if (!validarCorreo(correoNormalizado) ||
        correoNormalizado.length > 150) {
      return res.status(400).json({
        ok: false,
        error: 'El correo electrónico no es válido.'
      });
    }

    if (password.length < 10) {
      return res.status(400).json({
        ok: false,
        error: 'La contraseña debe tener al menos 10 caracteres.'
      });
    }

    if (password.length > 128) {
      return res.status(400).json({
        ok: false,
        error: 'La contraseña supera la longitud permitida.'
      });
    }

    if (!ROLES_VALIDOS.includes(rolNormalizado)) {
      return res.status(400).json({
        ok: false,
        error: 'El rol indicado no es válido.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const { rows } = await pool.query(
      `INSERT INTO public.usuarios_sistema
        (dni, nombres, correo, password_hash, rol)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, dni, nombres, correo, rol, activo, creado_en`,
      [
        dniNormalizado,
        nombresNormalizados,
        correoNormalizado,
        passwordHash,
        rolNormalizado
      ]
    );

    return res.status(201).json({
      ok: true,
      usuario: rows[0]
    });

  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        ok: false,
        error: 'Ya existe un usuario con ese DNI o correo.'
      });
    }

    console.error('Error al registrar usuario:', error);

    return res.status(500).json({
      ok: false,
      error: 'No fue posible registrar el usuario.'
    });
  }
}
