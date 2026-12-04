import { leerDb, mutarDb } from '../data/db.js';
import { HttpError, errorValidacion } from '../utils/http.js';
import { validarLaboratorio } from '../utils/validacion.js';

const normalizarId = (valor) => {
  const id = Number(valor);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const buscarLaboratorio = (db, id) => db.laboratorios.find(
  (laboratorio) => Number(laboratorio.id) === id,
);

const incluye = (valor, termino) => String(valor ?? '')
  .toLowerCase()
  .includes(termino);

export async function listarLaboratorios(req, res) {
  const db = await leerDb();
  const { sede, q } = req.query;
  let laboratorios = [...db.laboratorios];

  if (sede) {
    const termino = String(sede).trim().toLowerCase();
    laboratorios = laboratorios.filter((laboratorio) => (
      String(laboratorio.sede ?? '').toLowerCase() === termino
    ));
  }

  if (q) {
    const termino = String(q).trim().toLowerCase();
    laboratorios = laboratorios.filter((laboratorio) => (
      incluye(laboratorio.nombre, termino)
      || incluye(laboratorio.sede, termino)
      || incluye(laboratorio.estado, termino)
      || (laboratorio.equipos ?? []).some((equipo) => incluye(equipo, termino))
    ));
  }

  return res.json(laboratorios);
}

export async function obtenerLaboratorio(req, res) {
  const id = normalizarId(req.params.id);
  if (id === null) throw new HttpError(404, 'El laboratorio no existe.');

  const db = await leerDb();
  const laboratorio = buscarLaboratorio(db, id);
  if (!laboratorio) throw new HttpError(404, 'El laboratorio no existe.');

  return res.json(laboratorio);
}

export async function crearLaboratorio(req, res) {
  const resultado = validarLaboratorio(req.body);
  if (!resultado.valido) throw errorValidacion(resultado.errores);

  const laboratorio = await mutarDb((db) => {
    const id = db.laboratorios.reduce(
      (mayor, actual) => Math.max(mayor, Number(actual.id) || 0),
      0,
    ) + 1;

    const nuevo = { id, ...resultado.datos };
    db.laboratorios.push(nuevo);
    return nuevo;
  });

  return res.status(201).json(laboratorio);
}

export async function actualizarLaboratorio(req, res) {
  const id = normalizarId(req.params.id);
  if (id === null) throw new HttpError(404, 'El laboratorio no existe.');

  const resultado = validarLaboratorio(req.body);
  if (!resultado.valido) throw errorValidacion(resultado.errores);

  const laboratorio = await mutarDb((db) => {
    const indice = db.laboratorios.findIndex(
      (actual) => Number(actual.id) === id,
    );
    if (indice === -1) throw new HttpError(404, 'El laboratorio no existe.');

    const actualizado = { id, ...resultado.datos };
    db.laboratorios[indice] = actualizado;
    return actualizado;
  });

  return res.json(laboratorio);
}

export async function actualizarParcialLaboratorio(req, res) {
  const id = normalizarId(req.params.id);
  if (id === null) throw new HttpError(404, 'El laboratorio no existe.');

  const resultado = validarLaboratorio(req.body, { parcial: true });
  if (!resultado.valido) throw errorValidacion(resultado.errores);
  if (Object.keys(resultado.datos).length === 0) {
    throw errorValidacion(['Envía al menos un campo para actualizar.']);
  }

  const laboratorio = await mutarDb((db) => {
    const indice = db.laboratorios.findIndex(
      (actual) => Number(actual.id) === id,
    );
    if (indice === -1) throw new HttpError(404, 'El laboratorio no existe.');

    const actualizado = { ...db.laboratorios[indice], ...resultado.datos, id };
    db.laboratorios[indice] = actualizado;
    return actualizado;
  });

  return res.json(laboratorio);
}

export async function eliminarLaboratorio(req, res) {
  const id = normalizarId(req.params.id);
  if (id === null) throw new HttpError(404, 'El laboratorio no existe.');

  await mutarDb((db) => {
    const indice = db.laboratorios.findIndex(
      (actual) => Number(actual.id) === id,
    );
    if (indice === -1) throw new HttpError(404, 'El laboratorio no existe.');

    db.laboratorios.splice(indice, 1);
  });

  return res.status(204).send();
}
