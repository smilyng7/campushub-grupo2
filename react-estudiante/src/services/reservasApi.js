import axios from 'axios';

const API_URL = 'http://localhost:3000';
const CLAVE_USUARIO = 'campushub.usuario';
const CLAVE_TOKEN = 'campushub.token';
export const EVENTO_SESION_VENCIDA = 'campushub:sesion-vencida';

export function leerTokenGuardado() {
  const token = localStorage.getItem(CLAVE_TOKEN);
  if (!token || token === 'undefined' || token === 'null') return null;
  return token;
}

export function limpiarSesionGuardada() {
  localStorage.removeItem(CLAVE_USUARIO);
  localStorage.removeItem(CLAVE_TOKEN);
}

export const apiCliente = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiCliente.interceptors.request.use(
  (config) => {
    const token = leerTokenGuardado();
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiCliente.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const mensajeServidor = error.response?.data?.error;

    if (status === 401) {
      limpiarSesionGuardada();
      window.dispatchEvent(new CustomEvent(EVENTO_SESION_VENCIDA));
      return Promise.reject(
        new Error(mensajeServidor || 'Tu sesión venció o no es válida. Inicia sesión nuevamente.')
      );
    }

    if (status === 403) {
      return Promise.reject(
        new Error(mensajeServidor || 'No tienes permisos para realizar esta acción.')
      );
    }

    if (status === 409) {
      return Promise.reject(
        new Error(mensajeServidor || 'Existe un cruce de horarios o conflicto con la regla de negocio.')
      );
    }

    if (status === 400) {
      return Promise.reject(
        new Error(mensajeServidor || 'Los datos enviados no son válidos.')
      );
    }

    if (status === 404) {
      return Promise.reject(
        new Error(mensajeServidor || 'El recurso solicitado no existe.')
      );
    }

    return Promise.reject(
      new Error(mensajeServidor || error.message || 'Error al comunicarse con el servidor.')
    );
  }
);

export async function iniciarSesion(correo, password) {
  const { data } = await apiCliente.post('/auth/login', { correo, password });
  return data;
}

export async function listarReservasPorUsuario(usuarioId) {
  const { data } = await apiCliente.get('/reservas', {
    params: usuarioId ? { usuarioId } : undefined,
  });
  return Array.isArray(data) ? data : [];
}

export async function crearReservaApi(reserva) {
  const { data } = await apiCliente.post('/reservas', reserva);
  return data;
}

export async function cancelarReservaApi(id) {
  const { data } = await apiCliente.delete(`/reservas/${id}`);
  return data;
}