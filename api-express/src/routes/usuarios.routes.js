import { Router } from 'express';
import { listarUsuarios, obtenerUsuario } from '../controllers/usuario.controller.js';
import { soloAdmin, verificarToken } from '../middlewares/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get('/', verificarToken, soloAdmin, asyncHandler(listarUsuarios));
router.get('/:id', verificarToken, asyncHandler(obtenerUsuario));

export default router;
