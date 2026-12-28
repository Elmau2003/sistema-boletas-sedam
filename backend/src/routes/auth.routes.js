
// backend/src/routes/auth.routes.js

import { Router } from 'express';

import {
  login,
  perfil,
  cambiarPasswordObligatoria,
  registrarUsuario,
  listarUsuarios,
  actualizarUsuario,
  cambiarEstadoUsuario,
  restablecerPassword
} from '../controllers/auth.controller.js';

import {
  verificarToken,
  permitirRoles
} from '../middlewares/auth.js';

const router = Router();

// Inicio de sesión.
router.post('/login', login);

// Perfil autenticado.
router.get('/me', verificarToken, perfil);

// Cambio obligatorio de contraseña.
router.post(
  '/cambiar-password',
  verificarToken,
  cambiarPasswordObligatoria
);

// Administración exclusiva de ADMIN.
router.get(
  '/usuarios',
  verificarToken,
  permitirRoles('ADMIN'),
  listarUsuarios
);

router.post(
  '/register',
  verificarToken,
  permitirRoles('ADMIN'),
  registrarUsuario
);

router.patch(
  '/usuarios/:id',
  verificarToken,
  permitirRoles('ADMIN'),
  actualizarUsuario
);

router.patch(
  '/usuarios/:id/estado',
  verificarToken,
  permitirRoles('ADMIN'),
  cambiarEstadoUsuario
);

router.post(
  '/usuarios/:id/restablecer-password',
  verificarToken,
  permitirRoles('ADMIN'),
  restablecerPassword
);

export default router;
