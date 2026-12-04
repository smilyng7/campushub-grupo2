import { createAlova } from 'alova';
import fetchAdapter from 'alova/fetch';
import {
  EVENTO_SESION_VENCIDA,
  leerTokenGuardado,
  limpiarSesionGuardada,
} from './reservasApi';

const API_URL = 'http://localhost:3000';

export const alovaResumen = createAlova({
  baseURL: API_URL,
  requestAdapter: fetchAdapter(),
  beforeRequest(method) {
    const token = leerTokenGuardado();
    if (token) {
      method.config.headers = method.config.headers ?? {};
      method.config.headers.Authorization = `Bearer ${token}`;
    }
  },
  responded: async (response) => {
    const payload = await response.json().catch(() => ({}));

    if (response.status === 401) {
      limpiarSesionGuardada();
      window.dispatchEvent(new CustomEvent(EVENTO_SESION_VENCIDA));
      throw new Error(payload.error || 'Tu sesión venció. Vuelve a iniciar sesión.');
    }

    if (!response.ok) {
      throw new Error(payload.error || `Error HTTP ${response.status}`);
    }

    return payload;
  },
});

export function obtenerResumenReservasMethod(usuarioId) {
  return alovaResumen.Get('/reservas', {
    params: usuarioId ? { usuarioId } : undefined,
    localCache: {
      expire: 60 * 1000,
    },
  });
}

export function obtenerResumen(usuarioId) {
  const method = obtenerResumenReservasMethod(usuarioId);
  return method.then((reservas) => {
    const lista = Array.isArray(reservas) ? reservas : [];
    return lista.reduce(
      (acc, reserva) => {
        if (reserva.estado === 'aprobada') acc.aprobada += 1;
        else if (reserva.estado === 'rechazada') acc.rechazada += 1;
        else acc.pendiente += 1;
        return acc;
      },
      { pendiente: 0, aprobada: 0, rechazada: 0 }
    );
  });
}