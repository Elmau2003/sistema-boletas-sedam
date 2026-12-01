// src/routes/auth.routes.js
import { Router } from 'express';
import { login, perfil, registrarUsuario } from '../controllers/auth.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.js';

const router = Router();

router.post('/login', login);
router.get('/me', verificarToken, perfil);
router.post('/register', verificarToken, permitirRoles('ADMIN'), registrarUsuario);

export default router;