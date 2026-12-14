// backend/src/routes/auditoria.routes.js
import { Router } from 'express';
import { consultarAuditoria } from '../controllers/auditoria.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.js';

const router = Router();

router.get(
  '/',
  verificarToken,
  permitirRoles('ADMIN', 'OPERADOR', 'AUDITOR'),
  consultarAuditoria
);

export default router;
