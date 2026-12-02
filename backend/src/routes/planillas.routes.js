// src/routes/planillas.routes.js
import { Router } from 'express';
import multer from 'multer';
import {
  listarPlanillas,
  obtenerPlanilla,
  importarPlanillaXls,
  exportarZipPlanilla,
  descargarZipPlanilla,
  actualizarEstadoPlanilla,
} from '../controllers/planillas.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/', verificarToken, listarPlanillas);
router.get('/:id', verificarToken, obtenerPlanilla);
router.post(
  '/importar-xls',
  verificarToken,
  permitirRoles('ADMIN', 'OPERADOR'),
  upload.single('archivo'),
  importarPlanillaXls
);
router.post(
  '/:id/exportar-zip',
  verificarToken,
  permitirRoles('ADMIN', 'OPERADOR'),
  exportarZipPlanilla
);
router.patch(
  '/:id/estado',
  verificarToken,
  permitirRoles('ADMIN', 'OPERADOR'),
  actualizarEstadoPlanilla
);

router.get(
  '/:id/descargar-zip',
  verificarToken,
  permitirRoles('ADMIN', 'OPERADOR'),
  descargarZipPlanilla
);

export default router;