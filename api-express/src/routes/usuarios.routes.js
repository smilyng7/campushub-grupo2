import { Router } from 'express';
import { obtenerUsuario } from '../controllers/usuario.controller.js';
import { verificarToken } from '../middlewares/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get('/:id', verificarToken, asyncHandler(obtenerUsuario));

export default router;
