
// backend/src/routes/grupos.routes.js

import { Router } from 'express';

import {
  listarGrupos
} from '../controllers/grupos.controller.js';

import {
  verificarToken,
  permitirRoles
} from '../middlewares/auth.js';

const router = Router();

// Roles autorizados para consultar grupos.
const ROLES_GRUPOS = [
  'ADMIN',
  'SUPERVISOR',
  'OPERADOR'
];

// Listar grupos ocupacionales.
router.get(
  '/',
  verificarToken,
  permitirRoles(...ROLES_GRUPOS),
  listarGrupos
);

export default router;
