
// backend/src/routes/auth.routes.js

import { Router } from 'express';

import {
  login,
  perfil,
  registrarUsuario,
  listarUsuarios,
  actualizarUsuario,
  cambiarEstadoUsuario
} from '../controllers/auth.controller.js';

import {
  verificarToken,
  permitirRoles
} from '../middlewares/auth.js';

const router = Router();

// Inicio de sesión.
router.post('/login', login);

// Perfil del usuario autenticado.
router.get('/me', verificarToken, perfil);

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

export default router;
