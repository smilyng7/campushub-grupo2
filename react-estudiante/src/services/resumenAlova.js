import { createAlova, invalidateCache } from 'alova';
import fetchAdapter from 'alova/fetch';
import ReactHook from 'alova/react';
import { reservasPorEstado } from '../../../core-js/estadisticas.js';
import {
  API_URL,
  EVENTO_SESION_VENCIDA,
  leerTokenGuardado,
  limpiarSesionGuardada,
} from './reservasApi';

const alovaResumen = createAlova({
  baseURL: API_URL,
  statesHook: ReactHook,
  requestAdapter: fetchAdapter(),
  beforeRequest(method) {
    const token = leerTokenGuardado();
    if (token) {
      method.config.headers = method.config.headers ?? {};
      method.config.headers.Authorization = `Bearer ${token}`;
    }
  },
  responded: async (response, method) => {
    const payload = await response.json().catch(() => ({}));

    if (response.status === 401) {
      const tokenActual = leerTokenGuardado();
      if (tokenActual && method.config.headers?.Authorization === `Bearer ${tokenActual}`) {
        limpiarSesionGuardada();
        window.dispatchEvent(new CustomEvent(EVENTO_SESION_VENCIDA));
      }
      throw new Error(payload.error || 'Tu sesión venció. Vuelve a iniciar sesión.');
    }

    if (!response.ok) {
      throw new Error(payload.error || `Error HTTP ${response.status}`);
    }

    return payload;
  },
});

export function obtenerResumen(usuarioId) {
  return alovaResumen.Get('/reservas', {
    params: { usuarioId },
    cacheFor: 30000,
    transform: reservasPorEstado,
  });
}

export function invalidarResumen(usuarioId) {
  return invalidateCache(obtenerResumen(usuarioId));
}
