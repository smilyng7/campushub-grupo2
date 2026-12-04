import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { Reserva } from '../models/reserva';

@Injectable({
  providedIn: 'root',
})
export class ReservaService {
  private readonly apiUrl = 'http://localhost:3000/reservas';

  constructor(private http: HttpClient) {}

  private manejarError(error: unknown) {
    if (error instanceof Error && !(error instanceof HttpErrorResponse)) {
      return throwError(() => error);
    }

    if (error instanceof HttpErrorResponse) {
      const mensajeServidor =
        typeof error.error === 'object' && error.error?.error ? error.error.error : null;
      return throwError(
        () => new Error(mensajeServidor || error.message || 'Error al operar con reservas')
      );
    }

    return throwError(() => new Error('Error inesperado al operar con reservas'));
  }

  // GET: Obtener todas las reservas
  obtenerReservas(): Observable<Reserva[]> {
    return this.http.get<Reserva[]>(this.apiUrl).pipe(catchError((err) => this.manejarError(err)));
  }

  // POST: Crear una reserva
  crearReserva(reserva: Omit<Reserva, 'id'>): Observable<Reserva> {
    return this.http
      .post<Reserva>(this.apiUrl, reserva)
      .pipe(catchError((err) => this.manejarError(err)));
  }

  // DELETE: Eliminar una reserva por ID
  eliminarReserva(id: number | string): Observable<void> {
    return this.http
      .delete<void>(`${this.apiUrl}/${id}`)
      .pipe(catchError((err) => this.manejarError(err)));
  }

  // PATCH: Aprobar / rechazar / actualizar estado de una reserva
  actualizarEstado(id: number | string, estado: Reserva['estado']): Observable<Reserva> {
    return this.http
      .patch<Reserva>(`${this.apiUrl}/${id}`, { estado })
      .pipe(catchError((err) => this.manejarError(err)));
  }
}
