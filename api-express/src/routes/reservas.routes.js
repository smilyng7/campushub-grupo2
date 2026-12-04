import { Router } from 'express';
import {
  cambiarEstadoReserva,
  cancelarReserva,
  crearReserva,
  listarReservas,
  obtenerReserva,
} from '../controllers/reserva.controller.js';
import { soloAdmin, verificarToken } from '../middlewares/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

// Lectura pública: la usan el kiosko Vue y el portal SSR de Next.js.
// Si se filtra por usuarioId, la consulta sí exige token y permisos.
router.get(
  '/',
  (req, res, next) => (
    req.query.usuarioId === undefined
      ? next()
      : verificarToken(req, res, next)
  ),
  asyncHandler(listarReservas),
);
router.get('/:id', asyncHandler(obtenerReserva));

// Las operaciones de escritura sí requieren un token válido.
router.post('/', verificarToken, asyncHandler(crearReserva));
router.patch(
  '/:id',
  verificarToken,
  soloAdmin,
  asyncHandler(cambiarEstadoReserva),
);
router.delete('/:id', verificarToken, asyncHandler(cancelarReserva));

export default router;
