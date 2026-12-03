// src/routes/boletas.routes.js
import { Router } from 'express';
import multer from 'multer';
import {
  listarBoletas,
  obtenerBoleta,
  verPdfBoleta,
  importarFirmasZip,
  enviarCorreoLote,
  listarVentanilla,
  listarEnviadas,
  entregarVentanilla,
  reenviarBoletaController,
} from '../controllers/boletas.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/', verificarToken, listarBoletas);
router.get('/ventanilla', verificarToken, permitirRoles('ADMIN', 'OPERADOR', 'VENTANILLA'), listarVentanilla);
router.get('/enviadas', verificarToken, permitirRoles('ADMIN', 'OPERADOR', 'VENTANILLA'), listarEnviadas);
router.get('/:id/pdf', verificarToken, permitirRoles('ADMIN', 'OPERADOR', 'VENTANILLA'), verPdfBoleta);
router.get('/:id', verificarToken, obtenerBoleta);

router.post(
  '/importar-firmas',
  verificarToken,
  permitirRoles('ADMIN', 'OPERADOR'),
  upload.single('archivo'),
  importarFirmasZip
);
router.post(
  '/enviar-correo-lote',
  verificarToken,
  permitirRoles('ADMIN', 'OPERADOR'),
  enviarCorreoLote
);
router.post(
  '/:id/entregar-ventanilla',
  verificarToken,
  permitirRoles('ADMIN', 'OPERADOR', 'VENTANILLA'),
  entregarVentanilla
);
router.post(
  '/:id/reenviar',
  verificarToken,
  permitirRoles('ADMIN', 'OPERADOR', 'VENTANILLA'),
  reenviarBoletaController
);

export default router;