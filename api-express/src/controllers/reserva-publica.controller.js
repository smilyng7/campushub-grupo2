import { leerDb } from '../data/db.js';
import { HttpError, errorValidacion } from '../utils/http.js';
import { validarFiltrosReserva } from '../utils/validacion.js';

const resumen = (r) => ({
  id: r.id, codigo: r.codigo, laboratorioId: r.laboratorioId,
  fecha: r.fecha, horaInicio: r.horaInicio, horaFin: r.horaFin, estado: r.estado,
});

// No expone usuarioId, motivo ni el perfil del estudiante.
export async function disponibilidadPublica(req, res) {
  const { fecha, laboratorioId, estado } = req.query;
  const errores = validarFiltrosReserva({ fecha, laboratorioId, estado });
  if (errores.length) throw errorValidacion(errores);
  const db = await leerDb();
  const reservas = db.reservas.filter((r) => r.estado !== 'rechazada'
    && (fecha === undefined || r.fecha === fecha)
    && (laboratorioId === undefined || String(r.laboratorioId) === laboratorioId)
    && (estado === undefined || r.estado === estado));
  return res.json(reservas.map(resumen));
}

export async function reservaPublicaPorCodigo(req, res) {
  const codigo = req.params.codigo.toUpperCase();
  const errores = validarFiltrosReserva({ codigo });
  if (errores.length) throw errorValidacion(errores);
  const db = await leerDb();
  const reserva = db.reservas.find((r) => r.codigo === codigo);
  if (!reserva) throw new HttpError(404, 'La reserva no existe.');
  return res.json(resumen(reserva));
}
