import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface UsuarioSesion {
  id: number | string;
  nombre: string;
  correo: string;
  codigo?: string;
  rol: 'estudiante' | 'admin';
}

export interface RespuestaLogin {
  token: string;
  usuario: UsuarioSesion;
}

const API_URL = 'http://localhost:3000';
const CLAVE_TOKEN = 'campushub.admin.token';
const CLAVE_USUARIO = 'campushub.admin.usuario';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly sesion = signal(this.estaAutenticado());
  readonly sesionActiva = this.sesion.asReadonly();

  constructor(private http: HttpClient) {}

  login(correo: string, password: string): Observable<RespuestaLogin> {
    return this.http.post<RespuestaLogin>(`${API_URL}/auth/login`, { correo, password }).pipe(
      tap((respuesta) => {
        if (!respuesta?.token || respuesta.usuario?.rol !== 'admin') {
          throw new Error('El panel requiere una cuenta de administrador.');
        }
        localStorage.setItem(CLAVE_TOKEN, respuesta.token);
        localStorage.setItem(CLAVE_USUARIO, JSON.stringify(respuesta.usuario));
        this.sesion.set(true);
      })
    );
  }

  logout(): void {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
    this.sesion.set(false);
  }

  getToken(): string | null {
    const token = localStorage.getItem(CLAVE_TOKEN);
    if (!token || token === 'undefined' || token === 'null') return null;
    return token;
  }

  getUsuario(): UsuarioSesion | null {
    const raw = localStorage.getItem(CLAVE_USUARIO);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UsuarioSesion;
    } catch {
      localStorage.removeItem(CLAVE_USUARIO);
      return null;
    }
  }

  estaAutenticado(): boolean {
    return Boolean(this.getToken() && this.getUsuario()?.rol === 'admin');
  }
}
