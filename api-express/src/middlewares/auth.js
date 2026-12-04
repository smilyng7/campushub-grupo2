import { randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';

const SECRETO = process.env.JWT_SECRETO?.trim() || randomBytes(32);
const DURACION = '2h';
const ALGORITMO = 'HS256';

export const firmarToken = (usuario) => jwt.sign(
  { id: usuario.id, rol: usuario.rol },
  SECRETO,
  { algorithm: ALGORITMO, expiresIn: DURACION },
);

export function verificarToken(req, res, next) {
  const cabecera = req.headers.authorization;
  const token = /^Bearer +([^\s]+)$/i.exec(cabecera ?? '')?.[1];

  if (!cabecera) {
    return res.status(401).json({
      error: 'Token requerido',
      mensaje: 'Debes iniciar sesión para realizar esta operación.',
    });
  }

  try {
    const datos = jwt.verify(token, SECRETO, { algorithms: [ALGORITMO] });
    const id = datos?.id;
    const idValido = (typeof id === 'number' || typeof id === 'string')
      && Number.isSafeInteger(Number(id)) && Number(id) > 0;
    if (!idValido || !['estudiante', 'admin'].includes(datos.rol)
      || !Number.isFinite(datos.exp)) {
      throw new Error('Token sin datos de sesión válidos.');
    }
    req.usuario = datos;
  } catch {
    return res.status(401).json({
      error: 'Token inválido o vencido',
      mensaje: 'Tu sesión venció o el token no es válido. Vuelve a iniciar sesión.',
    });
  }
  return next();
}

export function soloAdmin(req, res, next) {
  if (req.usuario?.rol === 'admin') return next();

  return res.status(403).json({
    error: 'Solo administradores',
    mensaje: 'No tienes permisos para realizar esta operación.',
  });
}
