// backend/src/routes/boletas.routes.js

import { Router } from 'express';
import multer from 'multer';

import {
  listarBoletas,
  obtenerBoleta,
  verPdfBoleta,
  verPdfDuplicado,
  importarFirmasZip,
  enviarCorreoLote,
  listarVentanilla,
  listarEnviadas,
  entregarVentanilla,
  reenviarBoletaController,
} from '../controllers/boletas.controller.js';

import {
  verificarToken,
  permitirRoles,
} from '../middlewares/auth.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
});

// Roles autorizados para consultar boletas y distribución.
const ROLES_BOLETAS = [
  'ADMIN',
  'SUPERVISOR',
  'OPERADOR',
  'VENTANILLA',
];

// Roles autorizados para importar firmas y enviar correos.
const ROLES_OPERATIVOS = [
  'ADMIN',
  'SUPERVISOR',
  'OPERADOR',
];

// Roles autorizados para entregar, consultar e imprimir copias.
const ROLES_DISTRIBUCION = [
  'ADMIN',
  'SUPERVISOR',
  'OPERADOR',
  'VENTANILLA',
];

// Listar boletas.
router.get(
  '/',
  verificarToken,
  permitirRoles(...ROLES_BOLETAS),
  listarBoletas
);

// Listar boletas pendientes de entrega en ventanilla.
router.get(
  '/ventanilla',
  verificarToken,
  permitirRoles(...ROLES_BOLETAS),
  listarVentanilla
);

// Listar boletas enviadas.
router.get(
  '/enviadas',
  verificarToken,
  permitirRoles(...ROLES_BOLETAS),
  listarEnviadas
);

// Generar y visualizar una copia marcada como DUPLICADO.
router.get(
  '/:id/pdf-duplicado',
  verificarToken,
  permitirRoles(...ROLES_DISTRIBUCION),
  verPdfDuplicado
);

// Visualizar PDF original de una boleta.
router.get(
  '/:id/pdf',
  verificarToken,
  permitirRoles(...ROLES_BOLETAS),
  verPdfBoleta
);

// Obtener información de una boleta.
router.get(
  '/:id',
  verificarToken,
  permitirRoles(...ROLES_BOLETAS),
  obtenerBoleta
);

// Importar firmas digitales.
router.post(
  '/importar-firmas',
  verificarToken,
  permitirRoles(...ROLES_OPERATIVOS),
  upload.single('archivo'),
  importarFirmasZip
);

// Enviar boletas por correo electrónico.
router.post(
  '/enviar-correo-lote',
  verificarToken,
  permitirRoles(...ROLES_OPERATIVOS),
  enviarCorreoLote
);

// Registrar entrega física original en ventanilla.
router.post(
  '/:id/entregar-ventanilla',
  verificarToken,
  permitirRoles(...ROLES_DISTRIBUCION),
  entregarVentanilla
);

// Reenviar o reentregar una boleta.
router.post(
  '/:id/reenviar',
  verificarToken,
  permitirRoles(...ROLES_DISTRIBUCION),
  reenviarBoletaController
);

export default router;