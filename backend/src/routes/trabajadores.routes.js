// src/routes/trabajadores.routes.js

import { Router } from 'express';
import {
  listarTrabajadores,
  obtenerTrabajador,
  crearTrabajador,
  actualizarTrabajador
} from '../controllers/trabajadores.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.js';

const router = Router();

router.get('/', verificarToken, listarTrabajadores);
router.get('/:codigo', verificarToken, obtenerTrabajador);
router.post('/', verificarToken, permitirRoles('ADMIN', 'OPERADOR'), crearTrabajador);
router.patch('/:codigo', verificarToken, permitirRoles('ADMIN', 'OPERADOR', 'VENTANILLA'), actualizarTrabajador);

export default router;