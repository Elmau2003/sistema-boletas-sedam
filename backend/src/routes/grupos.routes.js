// src/routes/grupos.routes.js
import { Router } from 'express';
import { listarGrupos } from '../controllers/grupos.controller.js';
import { verificarToken } from '../middlewares/auth.js';

const router = Router();
router.get('/', verificarToken, listarGrupos);

export default router;