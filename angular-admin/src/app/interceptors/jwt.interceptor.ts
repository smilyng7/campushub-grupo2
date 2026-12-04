import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

const API_URL = 'http://localhost:3000';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();
  const esLogin = req.url === `${API_URL}/auth/login`;

  const peticionConToken =
    token && !esLogin && req.url.startsWith(`${API_URL}/`)
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : req;

  return next(peticionConToken).pipe(
    catchError((error: HttpErrorResponse) => {
      const mensajeBackend =
        error.error?.mensaje || error.error?.error;

      if (error.status === 401) {
        if (!esLogin && token === authService.getToken()) {
          authService.logout();
          void router.navigate(['/login']);
        }
        return throwError(
          () => new Error(mensajeBackend || 'Sesión vencida o inválida. Inicia sesión nuevamente.')
        );
      }

      if (error.status === 403) {
        return throwError(
          () => new Error(mensajeBackend || 'Acceso denegado: se requiere rol administrador.')
        );
      }

      if (error.status === 409) {
        return throwError(
          () => new Error(mensajeBackend || 'Conflicto de horario o regla de negocio.')
        );
      }

      if (error.status === 400) {
        return throwError(() => new Error(mensajeBackend || 'Datos inválidos en la petición.'));
      }

      if (error.status === 404) {
        return throwError(() => new Error(mensajeBackend || 'Recurso no encontrado.'));
      }

      return throwError(
        () => new Error(mensajeBackend || error.message || 'Error al conectar con el servidor.')
      );
    })
  );
};
