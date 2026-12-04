export function noEncontrado(req, res) {
  return res.status(404).json({
    error: 'Recurso no encontrado',
    mensaje: `No existe una ruta para ${req.method} ${req.originalUrl}.`,
  });
}

/**
 * Manejador de errores centralizado. Debe registrarse al final de la app.
 */
export function manejadorErrores(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'JSON inválido',
      mensaje: 'El cuerpo de la petición debe ser un JSON válido.',
      errores: ['El cuerpo de la petición debe ser un JSON válido.'],
    });
  }

  const estado = error.status ?? 500;
  const mensaje = estado === 500
    ? 'Ocurrió un error interno en el servidor.'
    : error.message;

  if (estado >= 500) console.error(error);

  const cuerpo = {
    error: error.message ?? 'Error interno',
    mensaje,
  };

  if (error.errores?.length) cuerpo.errores = error.errores;

  return res.status(estado).json(cuerpo);
}
