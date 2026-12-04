import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  EVENTO_SESION_VENCIDA,
  iniciarSesion,
  leerTokenGuardado,
  limpiarSesionGuardada,
} from '../services/reservasApi';
import { invalidarResumen } from '../services/resumenAlova';
  
const AuthContext = createContext(null);
const CLAVE_USUARIO = 'campushub.usuario';
const CLAVE_TOKEN = 'campushub.token';

function leerUsuarioGuardado() {
  const guardado = localStorage.getItem(CLAVE_USUARIO);
  if (!guardado) return null;
  try {
    const usuario = JSON.parse(guardado);
    if (usuario && usuario.id && usuario.nombre && usuario.rol) return usuario;
  } catch {
    localStorage.removeItem(CLAVE_USUARIO);
  }
  localStorage.removeItem(CLAVE_USUARIO);
  return null;
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(leerUsuarioGuardado);
  const [token, setToken] = useState(leerTokenGuardado);

  const logout = useCallback(() => {
    if (usuario) invalidarResumen(usuario.id).catch(() => {});
    limpiarSesionGuardada();
    setUsuario(null);
    setToken(null);
  }, [usuario]);

  const login = useCallback(async (correo, password) => {
    const respuesta = await iniciarSesion(correo, password);

    const cuenta = respuesta?.usuario ?? respuesta;
    const jwtToken = respuesta?.token ?? null;

    if (!cuenta || !cuenta.id || !cuenta.nombre || !cuenta.rol) {
      throw new Error('La respuesta de inicio de sesión no contiene un usuario válido.');
    }

    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(cuenta));
    setUsuario(cuenta);

    if (jwtToken) {
      localStorage.setItem(CLAVE_TOKEN, jwtToken);
      setToken(jwtToken);
    } else {
      localStorage.removeItem(CLAVE_TOKEN);
      setToken(null);
    }

    return cuenta;
  }, []);

  useEffect(() => {
    window.addEventListener(EVENTO_SESION_VENCIDA, logout);
    return () => window.removeEventListener(EVENTO_SESION_VENCIDA, logout);
  }, [logout]);

  const value = useMemo(
    () => ({
      usuario,
      token,
      estaAutenticado: Boolean(usuario && token),
      login,
      logout,
    }),
    [usuario, token, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }

  return context;
}
