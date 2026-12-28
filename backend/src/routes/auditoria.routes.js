
// backend/src/routes/auditoria.routes.js

import { Router } from 'express';

import {
  consultarAuditoria,
  exportarAuditoriaExcel,
} from '../controllers/auditoria.controller.js';

import {
  verificarToken,
  permitirRoles,
} from '../middlewares/auth.js';

const router = Router();

const ROLES_AUDITORIA = [
  'ADMIN',
  'SUPERVISOR',
  'AUDITOR',
];

// Exportar auditoría mensual a Excel.
router.get(
  '/exportar',
  verificarToken,
  permitirRoles(...ROLES_AUDITORIA),
  exportarAuditoriaExcel
);

// Consultar auditoría mensual.
router.get(
  '/',
  verificarToken,
  permitirRoles(...ROLES_AUDITORIA),
  consultarAuditoria
);

export default router;
