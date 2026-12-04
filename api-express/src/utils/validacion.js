import { esCapacidadValida, esFecha, esHora } from '../../../core-js/validadores.js';
import { Reserva } from '../../../core-js/modelos.js';

const ESTADOS_LABORATORIO = ['disponible', 'mantenimiento'];
const ESTADOS_RESERVA = ['pendiente', 'aprobada', 'rechazada'];
const MAX_TEXTO = 200;

const esTexto = (valor) => typeof valor === 'string' && valor.trim().length > 0;

const normalizarTexto = (valor) => (
  typeof valor === 'string' ? valor.trim() : valor
);

const normalizarEquipos = (equipos) => (
  Array.isArray(equipos)
    ? equipos.map((equipo) => String(equipo).trim()).filter(Boolean)
    : equipos
);

/**
 * Valida y normaliza un laboratorio. Con `parcial` solo revisa los campos
 * enviados, útil para PATCH.
 */
export function validarLaboratorio(datos = {}, { parcial = false } = {}) {
  const errores = [];
  const laboratorio = {};
  const tiene = (campo) => Object.prototype.hasOwnProperty.call(datos, campo);

  if (!parcial || tiene('nombre')) {
    if (!esTexto(datos.nombre) || datos.nombre.trim().length > 100) {
      errores.push('El nombre es obligatorio y debe tener como máximo 100 caracteres.');
    } else {
      laboratorio.nombre = datos.nombre.trim();
    }
  }

  if (!parcial || tiene('sede')) {
    if (!esTexto(datos.sede) || datos.sede.trim().length > 100) {
      errores.push('La sede es obligatoria y debe tener como máximo 100 caracteres.');
    } else {
      laboratorio.sede = datos.sede.trim();
    }
  }

  if (!parcial || tiene('capacidad')) {
    if (!esCapacidadValida(datos.capacidad)) {
      errores.push('La capacidad debe ser un número entero entre 1 y 60.');
    } else {
      laboratorio.capacidad = Number(datos.capacidad);
    }
  }

  if (!parcial || tiene('equipos')) {
    const equipos = normalizarEquipos(datos.equipos ?? []);
    if (!Array.isArray(equipos)) {
      errores.push('Los equipos deben enviarse como un arreglo de cadenas.');
    } else {
      laboratorio.equipos = [...new Set(equipos)];
    }
  }

  if (!parcial || tiene('estado')) {
    const estado = datos.estado ?? 'disponible';
    if (!ESTADOS_LABORATORIO.includes(estado)) {
      errores.push(`El estado debe ser uno de: ${ESTADOS_LABORATORIO.join(', ')}.`);
    } else {
      laboratorio.estado = estado;
    }
  }

  if (errores.length) return { valido: false, errores };
  return { valido: true, datos: laboratorio };
}

/**
 * Valida los datos mínimos para crear una reserva. El usuario y el estado
 * los determina el servidor a partir del token y de las reglas de negocio.
 */
export function validarReserva(datos = {}) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    return { valido: false, errores: ['Envía un objeto JSON con los datos de la reserva.'] };
  }
  const errores = [];
  const laboratorioId = Number(datos.laboratorioId);
  const fecha = normalizarTexto(datos.fecha);
  const horaInicio = normalizarTexto(datos.horaInicio);
  const horaFin = normalizarTexto(datos.horaFin);
  const motivo = normalizarTexto(datos.motivo);

  if (!esIdPositivo(datos.laboratorioId)) {
    errores.push('El laboratorioId debe ser un entero positivo.');
  }
  if (!esFechaReal(fecha)) {
    errores.push('La fecha debe tener el formato AAAA-MM-DD.');
  }
  if (!esHora(horaInicio)) {
    errores.push('La horaInicio debe tener el formato HH:mm.');
  }
  if (!esHora(horaFin)) {
    errores.push('La horaFin debe tener el formato HH:mm.');
  }
  if (!esTexto(motivo) || motivo.length > MAX_TEXTO) {
    errores.push(`El motivo es obligatorio y debe tener como máximo ${MAX_TEXTO} caracteres.`);
  }

  if (esHora(horaInicio) && esHora(horaFin)) {
    const reserva = new Reserva({ laboratorioId, fecha, horaInicio, horaFin, motivo });
    if (!reserva.esHorarioValido()) {
      errores.push('La horaFin debe ser estrictamente posterior a la horaInicio.');
    }
  }

  if (errores.length) return { valido: false, errores };
  return {
    valido: true,
    datos: { laboratorioId, fecha, horaInicio, horaFin, motivo },
  };
}

export function validarEstadoReserva(estado) {
  if (!ESTADOS_RESERVA.includes(estado)) {
    return {
      valido: false,
      errores: [`El estado debe ser uno de: ${ESTADOS_RESERVA.join(', ')}.`],
    };
  }
  return { valido: true, datos: { estado } };
}

export { ESTADOS_LABORATORIO, ESTADOS_RESERVA };

// Complementa la expresión regular del núcleo con el calendario real.
export function esFechaReal(fecha) {
  if (typeof fecha !== 'string' || !esFecha(fecha)) return false;
  const dia = new Date(`${fecha}T00:00:00.000Z`);
  return Number.isFinite(dia.getTime()) && dia.toISOString().slice(0, 10) === fecha;
}

function esIdPositivo(valor) {
  return (typeof valor === 'number' || typeof valor === 'string')
    && /^\d+$/.test(String(valor)) && Number.isSafeInteger(Number(valor)) && Number(valor) > 0;
}

export function validarFiltrosReserva(filtros) {
  const errores = [];
  for (const campo of ['usuarioId', 'laboratorioId']) {
    if (filtros[campo] !== undefined && !esIdPositivo(filtros[campo])) {
      errores.push(`${campo} debe ser un entero positivo.`);
    }
  }
  if (filtros.fecha !== undefined && !esFechaReal(filtros.fecha)) errores.push('La fecha no es válida.');
  if (filtros.estado !== undefined && !ESTADOS_RESERVA.includes(filtros.estado)) errores.push('El estado no es válido.');
  if (filtros.codigo !== undefined && (typeof filtros.codigo !== 'string' || !/^RES-\d{4,}$/.test(filtros.codigo))) {
    errores.push('El código debe tener el formato RES-0001.');
  }
  return errores;
}
