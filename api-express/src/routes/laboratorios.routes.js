import { Router } from 'express';
import {
  actualizarLaboratorio,
  actualizarParcialLaboratorio,
  crearLaboratorio,
  eliminarLaboratorio,
  listarLaboratorios,
  obtenerLaboratorio,
} from '../controllers/laboratorio.controller.js';
import { soloAdmin, verificarToken } from '../middlewares/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get('/', asyncHandler(listarLaboratorios));
router.get('/:id', asyncHandler(obtenerLaboratorio));

router.post(
  '/',
  verificarToken,
  soloAdmin,
  asyncHandler(crearLaboratorio),
);
router.put(
  '/:id',
  verificarToken,
  soloAdmin,
  asyncHandler(actualizarLaboratorio),
);
router.patch(
  '/:id',
  verificarToken,
  soloAdmin,
  asyncHandler(actualizarParcialLaboratorio),
);
router.delete(
  '/:id',
  verificarToken,
  soloAdmin,
  asyncHandler(eliminarLaboratorio),
);

export default router;
