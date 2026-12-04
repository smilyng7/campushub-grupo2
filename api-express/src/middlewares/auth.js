import jwt from 'jsonwebtoken';

const SECRETO = process.env.JWT_SECRETO ?? 'cambia-este-secreto';
const DURACION = '2h';

export const firmarToken = (usuario) => jwt.sign(
  { id: usuario.id, rol: usuario.rol },
  SECRETO,
  { expiresIn: DURACION },
);

export function verificarToken(req, res, next) {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({
      error: 'Token requerido',
      mensaje: 'Debes iniciar sesión para realizar esta operación.',
    });
  }

  try {
    req.usuario = jwt.verify(token, SECRETO);
    return next();
  } catch {
    return res.status(401).json({
      error: 'Token inválido o vencido',
      mensaje: 'Tu sesión venció o el token no es válido. Vuelve a iniciar sesión.',
    });
  }
}

export function soloAdmin(req, res, next) {
  if (req.usuario?.rol === 'admin') return next();

  return res.status(403).json({
    error: 'Solo administradores',
    mensaje: 'No tienes permisos para realizar esta operación.',
  });
}
