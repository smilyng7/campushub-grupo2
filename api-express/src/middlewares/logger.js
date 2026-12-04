/**
 * Registra método, ruta, código HTTP y tiempo de respuesta.
 */
export function registrarPeticion(req, res, next) {
  const inicio = process.hrtime.bigint();

  res.on('finish', () => {
    const milisegundos = Number(process.hrtime.bigint() - inicio) / 1e6;
    console.log(
      `${req.method} ${req.originalUrl} ${res.statusCode} ${milisegundos.toFixed(1)}ms`,
    );
  });

  next();
}
