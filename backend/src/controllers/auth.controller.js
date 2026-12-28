
// backend/src/controllers/auth.controller.js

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
    throw new Error('JWT_SECRET no está configurado correctamente.');
  }

  return secret;
}

function validarCorreo(correo) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

function validarId(id) {
  const numero = Number(id);
  return Number.isSafeInteger(numero) && numero > 0 ? numero : null;
}

function validarPassword(password, dni) {
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    password.length > 128
  ) {
    return 'La contraseña debe tener entre 8 y 128 caracteres.';
  }

  if (!/[A-Z]/.test(password)) {
    return 'La contraseña debe contener al menos una letra mayúscula.';
  }

  if (!/[a-z]/.test(password)) {
    return 'La contraseña debe contener al menos una letra minúscula.';
  }

  if (!/[0-9]/.test(password)) {
    return 'La contraseña debe contener al menos un número.';
  }

  if (password === dni) {
    return 'La contraseña no puede ser igual al DNI.';
  }

  return null;
}

function errorDuplicado(error, res) {
  if (error.code === '23505') {
    return res.status(409).json({
      ok: false,
      error: 'Ya existe un usuario con ese DNI o correo.'
    });
  }

  return null;
}

// -----------------------------------------------------
// INICIAR SESIÓN
// -----------------------------------------------------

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

    if (
      (!correoNormalizado && !dniNormalizado) ||
      (correoNormalizado && dniNormalizado)
    ) {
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

    const cambioPasswordPendiente = password === usuario.dni;

    const token = jwt.sign(
      {
        id: usuario.id,
        rol: usuario.rol,
        dni: usuario.dni
      },
      obtenerJwtSecret(),
      {
        expiresIn: JWT_EXPIRES,
        algorithm: 'HS256'
      }
    );

    return res.json({
      ok: true,
      token,
      cambioPasswordPendiente,
      usuario: {
        id: usuario.id,
        dni: usuario.dni,
        nombres: usuario.nombres,
        correo: usuario.correo,
        rol: usuario.rol,
        cambioPasswordPendiente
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

// -----------------------------------------------------
// PERFIL DEL USUARIO AUTENTICADO
// -----------------------------------------------------

export async function perfil(req, res) {
  return res.json({
    ok: true,
    usuario: req.usuario
  });
}

// -----------------------------------------------------
// CAMBIAR CONTRASEÑA OBLIGATORIA
// -----------------------------------------------------

export async function cambiarPasswordObligatoria(req, res) {
  try {
    const { password, confirmarPassword } = req.body || {};
    const usuario = req.usuario;

    if (!usuario?.id || !usuario?.dni) {
      return res.status(401).json({
        ok: false,
        error: 'No se pudo identificar al usuario autenticado.'
      });
    }

    const validacion = validarPassword(password, usuario.dni);

    if (validacion) {
      return res.status(400).json({
        ok: false,
        error: validacion
      });
    }

    if (password !== confirmarPassword) {
      return res.status(400).json({
        ok: false,
        error: 'Las contraseñas no coinciden.'
      });
    }

    // Obtener el hash directamente de la base de datos.
    // No se utiliza req.usuario.password_hash porque el middleware
    // no debe exponer ese dato en el objeto del usuario.

    const resultado = await pool.query(
      `SELECT password_hash
       FROM public.usuarios_sistema
       WHERE id = $1 AND activo = TRUE
       LIMIT 1`,
      [usuario.id]
    );

    if (!resultado.rows.length) {
      return res.status(404).json({
        ok: false,
        error: 'No se encontró la cuenta del usuario.'
      });
    }

    const passwordHashActual = resultado.rows[0].password_hash;

    if (!passwordHashActual) {
      return res.status(500).json({
        ok: false,
        error: 'La cuenta no tiene una contraseña válida registrada.'
      });
    }

    const pendiente = await bcrypt.compare(
      usuario.dni,
      passwordHashActual
    );

    if (!pendiente) {
      return res.status(400).json({
        ok: false,
        error: 'La contraseña ya fue actualizada. Inicie sesión nuevamente.'
      });
    }

    const passwordHashNuevo = await bcrypt.hash(password, 12);

    await pool.query(
      `UPDATE public.usuarios_sistema
       SET password_hash = $1
       WHERE id = $2`,
      [passwordHashNuevo, usuario.id]
    );

    return res.json({
      ok: true,
      mensaje: 'La contraseña fue actualizada correctamente.'
    });

  } catch (error) {
    console.error('Error al cambiar contraseña:', error);

    return res.status(500).json({
      ok: false,
      error: 'No fue posible actualizar la contraseña.'
    });
  }
}

// -----------------------------------------------------
// REGISTRAR USUARIO
// Contraseña inicial = DNI
// -----------------------------------------------------

export async function registrarUsuario(req, res) {
  try {
    const {
      dni,
      nombres,
      correo,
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

    if (!dniNormalizado || !nombresNormalizados || !correoNormalizado) {
      return res.status(400).json({
        ok: false,
        error: 'DNI, nombres y correo son obligatorios.'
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

    if (!validarCorreo(correoNormalizado) || correoNormalizado.length > 150) {
      return res.status(400).json({
        ok: false,
        error: 'El correo electrónico no es válido.'
      });
    }

    if (!ROLES_VALIDOS.includes(rolNormalizado)) {
      return res.status(400).json({
        ok: false,
        error: 'El rol indicado no es válido.'
      });
    }

    const passwordHash = await bcrypt.hash(dniNormalizado, 12);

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
      mensaje: 'Usuario creado. Su contraseña inicial es su DNI.',
      usuario: rows[0]
    });

  } catch (error) {
    const duplicado = errorDuplicado(error, res);
    if (duplicado) return duplicado;

    console.error('Error al registrar usuario:', error);

    return res.status(500).json({
      ok: false,
      error: 'No fue posible registrar el usuario.'
    });
  }
}

// -----------------------------------------------------
// RESTABLECER CONTRASEÑA AL DNI
// -----------------------------------------------------

export async function restablecerPassword(req, res) {
  try {
    const id = validarId(req.params.id);

    if (!id) {
      return res.status(400).json({
        ok: false,
        error: 'El identificador del usuario no es válido.'
      });
    }

    const resultado = await pool.query(
      `SELECT id, dni, nombres, activo
       FROM public.usuarios_sistema
       WHERE id = $1`,
      [id]
    );

    const usuario = resultado.rows[0];

    if (!usuario) {
      return res.status(404).json({
        ok: false,
        error: 'Usuario no encontrado.'
      });
    }

    if (!usuario.activo) {
      return res.status(400).json({
        ok: false,
        error: 'No se puede restablecer la contraseña de un usuario inactivo.'
      });
    }

    const passwordHash = await bcrypt.hash(usuario.dni, 12);

    await pool.query(
      `UPDATE public.usuarios_sistema
       SET password_hash = $1
       WHERE id = $2`,
      [passwordHash, id]
    );

    return res.json({
      ok: true,
      mensaje: 'Contraseña restablecida al DNI. El usuario deberá cambiarla al ingresar.'
    });

  } catch (error) {
    console.error('Error al restablecer contraseña:', error);

    return res.status(500).json({
      ok: false,
      error: 'No fue posible restablecer la contraseña.'
    });
  }
}

// -----------------------------------------------------
// LISTAR USUARIOS
// -----------------------------------------------------

export async function listarUsuarios(req, res) {
  try {
    const buscar =
      typeof req.query.buscar === 'string'
        ? req.query.buscar.trim()
        : '';

    const rol =
      typeof req.query.rol === 'string'
        ? req.query.rol.trim().toUpperCase()
        : '';

    const activo = req.query.activo;

    const condiciones = [];
    const parametros = [];

    if (buscar) {
      parametros.push(`%${buscar}%`);
      const indice = parametros.length;

      condiciones.push(
        `(dni ILIKE $${indice}
          OR nombres ILIKE $${indice}
          OR correo ILIKE $${indice})`
      );
    }

    if (rol) {
      if (!ROLES_VALIDOS.includes(rol)) {
        return res.status(400).json({
          ok: false,
          error: 'El filtro de rol no es válido.'
        });
      }

      parametros.push(rol);
      condiciones.push(`rol = $${parametros.length}`);
    }

    if (activo === 'true' || activo === 'false') {
      parametros.push(activo === 'true');
      condiciones.push(`activo = $${parametros.length}`);
    }

    const where = condiciones.length
      ? `WHERE ${condiciones.join(' AND ')}`
      : '';

    const { rows } = await pool.query(
      `SELECT id, dni, nombres, correo, rol, activo, creado_en
       FROM public.usuarios_sistema
       ${where}
       ORDER BY nombres ASC`,
      parametros
    );

    return res.json({
      ok: true,
      total: rows.length,
      usuarios: rows
    });

  } catch (error) {
    console.error('Error al listar usuarios:', error);

    return res.status(500).json({
      ok: false,
      error: 'No fue posible consultar los usuarios.'
    });
  }
}

// -----------------------------------------------------
// ACTUALIZAR DATOS DEL USUARIO
// -----------------------------------------------------

export async function actualizarUsuario(req, res) {
  try {
    const id = validarId(req.params.id);

    if (!id) {
      return res.status(400).json({
        ok: false,
        error: 'El identificador del usuario no es válido.'
      });
    }

    const actual = await pool.query(
      `SELECT id, dni, nombres, correo, rol, activo
       FROM public.usuarios_sistema
       WHERE id = $1`,
      [id]
    );

    if (!actual.rows.length) {
      return res.status(404).json({
        ok: false,
        error: 'Usuario no encontrado.'
      });
    }

    const usuarioActual = actual.rows[0];
    const body = req.body || {};

    const dni = body.dni !== undefined
      ? String(body.dni).trim()
      : usuarioActual.dni;

    const nombres = body.nombres !== undefined
      ? String(body.nombres).trim()
      : usuarioActual.nombres;

    const correo = body.correo !== undefined
      ? String(body.correo).trim().toLowerCase()
      : usuarioActual.correo;

    const rol = body.rol !== undefined
      ? String(body.rol).trim().toUpperCase()
      : usuarioActual.rol;

    const password = body.password;

    if (!/^\d{8}$/.test(dni)) {
      return res.status(400).json({
        ok: false,
        error: 'El DNI debe contener exactamente 8 dígitos.'
      });
    }

    if (!nombres || nombres.length > 150) {
      return res.status(400).json({
        ok: false,
        error: 'Los nombres son obligatorios y no deben superar 150 caracteres.'
      });
    }

    if (!validarCorreo(correo) || correo.length > 150) {
      return res.status(400).json({
        ok: false,
        error: 'El correo electrónico no es válido.'
      });
    }

    if (!ROLES_VALIDOS.includes(rol)) {
      return res.status(400).json({
        ok: false,
        error: 'El rol indicado no es válido.'
      });
    }

    if (Number(req.usuario.id) === id && rol !== usuarioActual.rol) {
      return res.status(400).json({
        ok: false,
        error: 'No puede modificar su propio rol.'
      });
    }

    if (password !== undefined && password !== '') {
      const validacion = validarPassword(password, dni);

      if (validacion) {
        return res.status(400).json({
          ok: false,
          error: validacion
        });
      }
    }

    if (
      usuarioActual.activo &&
      usuarioActual.rol === 'ADMIN' &&
      rol !== 'ADMIN'
    ) {
      const conteo = await pool.query(
        `SELECT COUNT(*)::int AS total
         FROM public.usuarios_sistema
         WHERE rol = 'ADMIN' AND activo = TRUE`
      );

      if (conteo.rows[0].total <= 1) {
        return res.status(400).json({
          ok: false,
          error: 'No se puede retirar el rol del último administrador activo.'
        });
      }
    }

    const parametros = [dni, nombres, correo, rol, id];

    let consulta = `
      UPDATE public.usuarios_sistema
      SET dni = $1,
          nombres = $2,
          correo = $3,
          rol = $4
    `;

    if (password) {
      const passwordHash = await bcrypt.hash(password, 12);
      parametros.push(passwordHash);
      consulta += `, password_hash = $${parametros.length}`;
    }

    consulta += `
      WHERE id = $5
      RETURNING id, dni, nombres, correo, rol, activo, creado_en
    `;

    const { rows } = await pool.query(consulta, parametros);

    return res.json({
      ok: true,
      usuario: rows[0]
    });

  } catch (error) {
    const duplicado = errorDuplicado(error, res);
    if (duplicado) return duplicado;

    console.error('Error al actualizar usuario:', error);

    return res.status(500).json({
      ok: false,
      error: 'No fue posible actualizar el usuario.'
    });
  }
}

// -----------------------------------------------------
// ACTIVAR / DESACTIVAR USUARIO
// -----------------------------------------------------

export async function cambiarEstadoUsuario(req, res) {
  try {
    const id = validarId(req.params.id);
    const { activo } = req.body || {};

    if (!id) {
      return res.status(400).json({
        ok: false,
        error: 'El identificador del usuario no es válido.'
      });
    }

    if (typeof activo !== 'boolean') {
      return res.status(400).json({
        ok: false,
        error: 'Debe indicar el estado activo como verdadero o falso.'
      });
    }

    if (Number(req.usuario.id) === id && !activo) {
      return res.status(400).json({
        ok: false,
        error: 'No puede desactivar su propia cuenta.'
      });
    }

    const actual = await pool.query(
      `SELECT id, rol, activo
       FROM public.usuarios_sistema
       WHERE id = $1`,
      [id]
    );

    if (!actual.rows.length) {
      return res.status(404).json({
        ok: false,
        error: 'Usuario no encontrado.'
      });
    }

    const usuarioActual = actual.rows[0];

    if (
      usuarioActual.activo &&
      !activo &&
      usuarioActual.rol === 'ADMIN'
    ) {
      const conteo = await pool.query(
        `SELECT COUNT(*)::int AS total
         FROM public.usuarios_sistema
         WHERE rol = 'ADMIN' AND activo = TRUE`
      );

      if (conteo.rows[0].total <= 1) {
        return res.status(400).json({
          ok: false,
          error: 'No se puede desactivar al último administrador activo.'
        });
      }
    }

    const { rows } = await pool.query(
      `UPDATE public.usuarios_sistema
       SET activo = $1
       WHERE id = $2
       RETURNING id, dni, nombres, correo, rol, activo, creado_en`,
      [activo, id]
    );

    return res.json({
      ok: true,
      usuario: rows[0]
    });

  } catch (error) {
    console.error('Error al cambiar estado del usuario:', error);

    return res.status(500).json({
      ok: false,
      error: 'No fue posible cambiar el estado del usuario.'
    });
  }
}
