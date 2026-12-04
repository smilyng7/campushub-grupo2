import { crearGeneradorCodigo } from '../../../core-js/estadisticas.js';
import { Reserva } from '../../../core-js/modelos.js';
import { leerDb, mutarDb } from '../data/db.js';
import { HttpError, errorValidacion } from '../utils/http.js';
import {
  validarEstadoReserva,
  validarFiltrosReserva,
  validarReserva,
} from '../utils/validacion.js';

const normalizarId = (valor) => {
  const id = Number(valor);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const mismaReferencia = (a, b) => String(a) === String(b);

const buscarReserva = (db, id) => db.reservas.find(
  (reserva) => Number(reserva.id) === id,
);

const buscarCruce = (reservas, candidata, idExcluido = null) => reservas.find((otra) => {
  if (idExcluido !== null && Number(otra.id) === idExcluido) return false;
  if (otra.estado === 'rechazada') return false;

  return candidata.seCruzaCon({
    ...otra,
    laboratorioId: Number(otra.laboratorioId),
  });
});

export async function listarReservas(req, res) {
  const errores = validarFiltrosReserva(req.query);
  if (errores.length) throw errorValidacion(errores);
  const db = await leerDb();
  const { usuarioId, laboratorioId, fecha, estado, codigo } = req.query;
  let reservas = req.usuario.rol === 'admin'
    ? [...db.reservas]
    : db.reservas.filter((r) => mismaReferencia(r.usuarioId, req.usuario.id));

  if (usuarioId !== undefined) {
    const usuarioSolicitado = Number(usuarioId);
    if (!Number.isInteger(usuarioSolicitado) || usuarioSolicitado <= 0) {
      throw new HttpError(400, 'El usuarioId debe ser un entero positivo.');
    }

    const esAdmin = req.usuario?.rol === 'admin';
    const esPropietario = Number(req.usuario?.id) === usuarioSolicitado;
    if (!esAdmin && !esPropietario) {
      throw new HttpError(
        403,
        'Solo puedes consultar tus propias reservas.',
      );
    }

    reservas = reservas.filter(
      (reserva) => mismaReferencia(reserva.usuarioId, usuarioSolicitado),
    );
  }
  if (laboratorioId !== undefined) {
    reservas = reservas.filter(
      (reserva) => mismaReferencia(reserva.laboratorioId, laboratorioId),
    );
  }
  if (fecha !== undefined) {
    reservas = reservas.filter((reserva) => reserva.fecha === String(fecha));
  }
  if (estado !== undefined) {
    reservas = reservas.filter((reserva) => reserva.estado === String(estado));
  }
  if (codigo !== undefined) {
    reservas = reservas.filter(
      (reserva) => mismaReferencia(reserva.codigo, codigo),
    );
  }

  return res.json(reservas);
}

export async function obtenerReserva(req, res) {
  const id = normalizarId(req.params.id);
  if (id === null) throw new HttpError(404, 'La reserva no existe.');

  const db = await leerDb();
  const reserva = buscarReserva(db, id);
  if (!reserva) throw new HttpError(404, 'La reserva no existe.');

  if (req.usuario.rol !== 'admin' && !mismaReferencia(reserva.usuarioId, req.usuario.id)) {
    throw new HttpError(403, 'Solo puedes consultar tus propias reservas.');
  }
  return res.json(reserva);
}

export async function crearReserva(req, res) {
  const resultado = validarReserva(req.body);
  if (!resultado.valido) throw errorValidacion(resultado.errores);

  const usuarioId = Number(req.usuario?.id);
  if (!Number.isInteger(usuarioId)) {
    throw new HttpError(401, 'El token no contiene un usuario válido.');
  }

  const reserva = await mutarDb((db) => {
    if (!db.usuarios.some((u) => mismaReferencia(u.id, usuarioId))) {
      throw new HttpError(401, 'El usuario de la sesión ya no existe.');
    }
    const laboratorio = db.laboratorios.find(
      (actual) => Number(actual.id) === resultado.datos.laboratorioId,
    );
    if (!laboratorio) {
      throw new HttpError(404, 'El laboratorio indicado no existe.');
    }
    if (laboratorio.estado !== 'disponible') {
      throw new HttpError(
        409,
        'El laboratorio está en mantenimiento y no admite nuevas reservas.',
      );
    }

    const candidata = new Reserva({
      ...resultado.datos,
      laboratorioId: Number(laboratorio.id),
      usuarioId,
      estado: 'pendiente',
    });

    const cruce = buscarCruce(db.reservas, candidata);
    if (cruce) {
      throw new HttpError(
        409,
        `El laboratorio ya tiene la reserva ${cruce.codigo} en ese horario.`,
      );
    }

    // Persistir los máximos evita reutilizar identificadores tras una cancelación.
    const secuencia = db.secuencias ??= {};
    const ultimoId = Math.max(Number(secuencia.reservaId) || 0,
      ...db.reservas.map((r) => Number(r.id) || 0));
    const ultimoCodigo = Math.max(Number(secuencia.reservaCodigo) || 0,
      ...db.reservas.map((r) => Number(/^RES-(\d+)$/.exec(r.codigo)?.[1]) || 0));
    const id = ultimoId + 1;
    const siguienteCodigo = crearGeneradorCodigo('RES', ultimoCodigo + 1);
    secuencia.reservaId = id;
    secuencia.reservaCodigo = ultimoCodigo + 1;

    const nueva = {
      id,
      codigo: siguienteCodigo(),
      laboratorioId: Number(laboratorio.id),
      usuarioId,
      fecha: candidata.fecha,
      horaInicio: candidata.horaInicio,
      horaFin: candidata.horaFin,
      motivo: candidata.motivo,
      estado: 'pendiente',
      creadoEn: new Date().toISOString(),
    };

    db.reservas.push(nueva);
    return nueva;
  });

  return res.status(201).json(reserva);
}

export async function cambiarEstadoReserva(req, res) {
  const id = normalizarId(req.params.id);
  if (id === null) throw new HttpError(404, 'La reserva no existe.');

  const resultado = validarEstadoReserva(req.body?.estado);
  if (!resultado.valido) throw errorValidacion(resultado.errores);

  const reserva = await mutarDb((db) => {
    const actual = buscarReserva(db, id);
    if (!actual) throw new HttpError(404, 'La reserva no existe.');

    if (resultado.datos.estado !== 'rechazada') {
      const laboratorio = db.laboratorios.find((l) => mismaReferencia(l.id, actual.laboratorioId));
      if (!laboratorio) throw new HttpError(404, 'El laboratorio indicado no existe.');
      if (laboratorio.estado !== 'disponible') {
        throw new HttpError(409, 'El laboratorio está en mantenimiento.');
      }
      const candidata = new Reserva({
        ...actual,
        laboratorioId: Number(actual.laboratorioId),
        estado: 'aprobada',
      });
      const cruce = buscarCruce(db.reservas, candidata, id);
      if (cruce) {
        throw new HttpError(
          409,
          `No se puede aprobar: se cruza con la reserva ${cruce.codigo}.`,
        );
      }
    }

    actual.estado = resultado.datos.estado;
    return actual;
  });

  return res.json(reserva);
}

export async function cancelarReserva(req, res) {
  const id = normalizarId(req.params.id);
  if (id === null) throw new HttpError(404, 'La reserva no existe.');

  await mutarDb((db) => {
    const indice = db.reservas.findIndex(
      (reserva) => Number(reserva.id) === id,
    );
    if (indice === -1) throw new HttpError(404, 'La reserva no existe.');

    const reserva = db.reservas[indice];
    const esAdmin = req.usuario?.rol === 'admin';
    const esPropietario = mismaReferencia(reserva.usuarioId, req.usuario?.id);

    if (!esAdmin && !esPropietario) {
      throw new HttpError(
        403,
        'Solo puedes cancelar tus propias reservas.',
      );
    }

    // También conservar máximos de datos importados antes de su primera creación.
    const secuencia = db.secuencias ??= {};
    secuencia.reservaId = Math.max(Number(secuencia.reservaId) || 0,
      ...db.reservas.map((r) => Number(r.id) || 0));
    secuencia.reservaCodigo = Math.max(Number(secuencia.reservaCodigo) || 0,
      ...db.reservas.map((r) => Number(/^RES-(\d+)$/.exec(r.codigo)?.[1]) || 0));
    db.reservas.splice(indice, 1);
  });

  return res.status(204).send();
}
