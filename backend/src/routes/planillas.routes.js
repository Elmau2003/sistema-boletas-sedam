// backend/src/routes/planillas.routes.js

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

import {
  verificarToken,
  permitirRoles
} from '../middlewares/auth.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage()
});

// Roles autorizados para el módulo de planillas.
const ROLES_PLANILLAS = [
  'ADMIN',
  'SUPERVISOR',
  'OPERADOR'
];

// Consultar planillas.
router.get(
  '/',
  verificarToken,
  permitirRoles(...ROLES_PLANILLAS),
  listarPlanillas
);

// Obtener una planilla específica.
router.get(
  '/:id',
  verificarToken,
  permitirRoles(...ROLES_PLANILLAS),
  obtenerPlanilla
);

// Importar archivo Excel.
router.post(
  '/importar-xls',
  verificarToken,
  permitirRoles(...ROLES_PLANILLAS),
  upload.single('archivo'),
  importarPlanillaXls
);

// Exportar boletas de una planilla a ZIP.
router.post(
  '/:id/exportar-zip',
  verificarToken,
  permitirRoles(...ROLES_PLANILLAS),
  exportarZipPlanilla
);

// Actualizar estado de una planilla.
router.patch(
  '/:id/estado',
  verificarToken,
  permitirRoles(...ROLES_PLANILLAS),
  actualizarEstadoPlanilla
);

// Descargar ZIP de una planilla.
router.get(
  '/:id/descargar-zip',
  verificarToken,
  permitirRoles(...ROLES_PLANILLAS),
  descargarZipPlanilla
);

export default router;