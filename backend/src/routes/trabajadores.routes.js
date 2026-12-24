// backend/src/routes/trabajadores.routes.js

import { Router } from 'express';

import {
  listarTrabajadores,
  obtenerTrabajador,
  crearTrabajador,
  actualizarTrabajador
} from '../controllers/trabajadores.controller.js';

import {
  verificarToken,
  permitirRoles
} from '../middlewares/auth.js';

const router = Router();

// Roles autorizados para el módulo de trabajadores.
const ROLES_TRABAJADORES = [
  'ADMIN',
  'SUPERVISOR',
  'OPERADOR'
];

// Listar trabajadores.
router.get(
  '/',
  verificarToken,
  permitirRoles(...ROLES_TRABAJADORES),
  listarTrabajadores
);

// Obtener un trabajador específico.
router.get(
  '/:codigo',
  verificarToken,
  permitirRoles(...ROLES_TRABAJADORES),
  obtenerTrabajador
);

// Registrar un trabajador.
router.post(
  '/',
  verificarToken,
  permitirRoles(...ROLES_TRABAJADORES),
  crearTrabajador
);

// Actualizar información de un trabajador.
router.patch(
  '/:codigo',
  verificarToken,
  permitirRoles(...ROLES_TRABAJADORES),
  actualizarTrabajador
);

export default router;