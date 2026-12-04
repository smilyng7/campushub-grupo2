import { disponibilidadPublica, reservaPublicaPorCodigo } from '../controllers/reserva-publica.controller.js';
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

// Las consultas públicas limitadas están antes del middleware privado.
router.get('/publicas/disponibilidad', asyncHandler(disponibilidadPublica));
router.get('/publicas/codigo/:codigo', asyncHandler(reservaPublicaPorCodigo));
router.use(verificarToken);
router.get('/', asyncHandler(listarReservas));
router.get('/:id', asyncHandler(obtenerReserva));

// Las operaciones de escritura sí requieren un token válido.
router.post('/', asyncHandler(crearReserva));
router.patch(
  '/:id',
  soloAdmin,
  asyncHandler(cambiarEstadoReserva),
);
router.delete('/:id', asyncHandler(cancelarReserva));

export default router;
