import { Router } from 'express';
import { obtenerEstadisticas } from '../controllers/estadistica.controller.js';
import { soloAdmin, verificarToken } from '../middlewares/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get(
  '/',
  verificarToken,
  soloAdmin,
  asyncHandler(obtenerEstadisticas),
);

export default router;
