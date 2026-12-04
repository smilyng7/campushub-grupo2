export class HttpError extends Error {
  constructor(status, mensaje, errores) {
    super(mensaje);
    this.name = 'HttpError';
    this.status = status;
    if (errores?.length) this.errores = errores;
  }
}

export const errorValidacion = (errores) => new HttpError(
  400,
  'Los datos enviados no son válidos.',
  errores,
);

/**
 * Envuelve controladores async para que sus rechazos lleguen al manejador
 * de errores centralizado.
 */
export const asyncHandler = (controlador) => (req, res, next) => {
  Promise.resolve(controlador(req, res, next)).catch(next);
};
