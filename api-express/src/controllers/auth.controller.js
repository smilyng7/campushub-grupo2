import bcrypt from 'bcryptjs';
import { esCorreoUTP } from '../../../core-js/validadores.js';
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
  const { correo: correoEnviado, password } = req.body ?? {};
  const correo = typeof correoEnviado === 'string' ? correoEnviado.trim().toLowerCase() : '';
  const errores = [];

  if (!esCorreoUTP(correo)) errores.push('Ingresa un correo institucional válido.');
  if (typeof password !== 'string' || !password) {
    errores.push('La contraseña es obligatoria y debe ser texto.');
  } else if (Buffer.byteLength(password, 'utf8') > 72) {
    errores.push('La contraseña debe ocupar como máximo 72 bytes.');
  }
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
