import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Laboratorio, LaboratorioService } from './laboratorio.service';

describe('LaboratorioService', () => {
  const api = 'http://localhost:3000/laboratorios';
  const laboratorio: Laboratorio = {
    id: 7,
    nombre: 'Laboratorio de redes',
    sede: 'Lima Centro',
    capacidad: 24,
    equipos: ['Router'],
    estado: 'disponible',
  };
  let servicio: LaboratorioService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(LaboratorioService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista los laboratorios', async () => {
    const resultado = firstValueFrom(servicio.obtenerLaboratorios());
    http.expectOne({ method: 'GET', url: api }).flush([laboratorio]);
    await expect(resultado).resolves.toEqual([laboratorio]);
  });

  it('consulta un laboratorio por ID', async () => {
    const resultado = firstValueFrom(servicio.obtenerLaboratorio(7));
    http.expectOne({ method: 'GET', url: `${api}/7` }).flush(laboratorio);
    await expect(resultado).resolves.toEqual(laboratorio);
  });

  it('envía los datos al crear un laboratorio', async () => {
    const datos: Laboratorio = { ...laboratorio, id: undefined };
    const resultado = firstValueFrom(servicio.crearLaboratorio(datos));
    const peticion = http.expectOne({ method: 'POST', url: api });
    expect(peticion.request.body).toEqual(datos);
    peticion.flush(laboratorio, { status: 201, statusText: 'Created' });
    await expect(resultado).resolves.toEqual(laboratorio);
  });

  it('actualiza el laboratorio indicado con PUT', async () => {
    const datos = { ...laboratorio, estado: 'mantenimiento' };
    const resultado = firstValueFrom(servicio.actualizarLaboratorio(7, datos));
    const peticion = http.expectOne({ method: 'PUT', url: `${api}/7` });
    expect(peticion.request.body).toEqual(datos);
    peticion.flush(datos);
    await expect(resultado).resolves.toEqual(datos);
  });

  it('elimina el laboratorio indicado y acepta una respuesta sin cuerpo', async () => {
    const resultado = firstValueFrom(servicio.eliminarLaboratorio(7));
    http.expectOne({ method: 'DELETE', url: `${api}/7` })
      .flush(null, { status: 204, statusText: 'No Content' });
    await expect(resultado).resolves.toBeNull();
  });

  it('propaga el 404 cuando el laboratorio no existe', async () => {
    const resultado = firstValueFrom(servicio.obtenerLaboratorio(99));
    http.expectOne({ method: 'GET', url: `${api}/99` })
      .flush({ mensaje: 'Laboratorio no encontrado' }, { status: 404, statusText: 'Not Found' });
    await expect(resultado).rejects.toMatchObject({ status: 404 });
  });
});
