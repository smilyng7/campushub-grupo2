import bcrypt from 'bcryptjs';
import { leerDb } from '../data/db.js';
import { firmarToken } from '../middlewares/auth.js';
import { HttpError, errorValidacion } from '../utils/http.js';

export const perfilPublico = (usuario) => ({
  id: usuario.id,
  nombre: usuario.nombre,
  correo: usuario.correo,
  codigo: usuario.codigo,
  rol: usuario.rol,
});

export async function iniciarSesion(req, res) {
  const correo = String(req.body?.correo ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const errores = [];

  if (!correo) errores.push('El correo es obligatorio.');
  if (!password) errores.push('La contraseña es obligatoria.');
  if (errores.length) throw errorValidacion(errores);

  const db = await leerDb();
  const usuario = db.usuarios.find(
    (actual) => String(actual.correo ?? '').toLowerCase() === correo,
  );

  if (!usuario || !(await bcrypt.compare(password, usuario.password))) {
    throw new HttpError(401, 'Correo o contraseña incorrectos.');
  }

  return res.json({
    token: firmarToken(usuario),
    usuario: perfilPublico(usuario),
  });
}
