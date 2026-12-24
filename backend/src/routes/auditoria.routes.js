
// backend/src/routes/auditoria.routes.js

import { Router } from 'express';

import {
  consultarAuditoria
} from '../controllers/auditoria.controller.js';

import {
  verificarToken,
  permitirRoles
} from '../middlewares/auth.js';

const router = Router();

// Roles autorizados para consultar auditoría.
const ROLES_AUDITORIA = [
  'ADMIN',
  'SUPERVISOR',
  'AUDITOR'
];

// Consultar auditoría mensual.
router.get(
  '/',
  verificarToken,
  permitirRoles(...ROLES_AUDITORIA),
  consultarAuditoria
);

export default router;
