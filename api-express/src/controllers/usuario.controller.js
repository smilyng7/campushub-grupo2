import { leerDb } from '../data/db.js';
import { perfilPublico } from './auth.controller.js';
import { HttpError } from '../utils/http.js';

export async function listarUsuarios(req, res) {
  const db = await leerDb();
  return res.json(db.usuarios.map(({ id, nombre }) => ({ id, nombre })));
}

export async function obtenerUsuario(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(404, 'El usuario no existe.');
  }

  const esAdmin = req.usuario?.rol === 'admin';
  const esPropietario = Number(req.usuario?.id) === id;
  if (!esAdmin && !esPropietario) {
    throw new HttpError(403, 'Solo puedes consultar tu propio perfil.');
  }

  const db = await leerDb();
  const usuario = db.usuarios.find((actual) => Number(actual.id) === id);
  if (!usuario) throw new HttpError(404, 'El usuario no existe.');

  return res.json(perfilPublico(usuario));
}
