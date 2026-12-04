import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';

import { Dashboard } from './components/dashboard/dashboard';
import { LaboratorioLista } from './components/laboratorio-lista/laboratorio-lista';
import { LaboratorioDetalle } from './components/laboratorio-detalle/laboratorio-detalle';
import { LaboratorioFormulario } from './components/laboratorio-formulario/laboratorio-formulario';
import { ReservasLista } from './components/reservas-lista/reservas-lista';
import { Login } from './components/login/login';
import { AuthService } from './services/auth.service';

const rutasAdmin: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    component: Dashboard
  },
  {
    path: 'laboratorios',
    component: LaboratorioLista
  },
  {
    path: 'laboratorios/nuevo',
    component: LaboratorioFormulario
  },
  {
    path: 'laboratorios/:id',
    component: LaboratorioDetalle
  },
  {
    path: 'laboratorios/:id/editar',
    component: LaboratorioFormulario
  },
  {
    path: 'laboratorio/:id',
    component: LaboratorioFormulario
  },
  {
    path: 'reservas',
    component: ReservasLista
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];

export const routes: Routes = [
  { path: 'login', component: Login },
  {
    path: '',
    canActivateChild: [() => inject(AuthService).estaAutenticado()
      || inject(Router).createUrlTree(['/login'])],
    children: rutasAdmin,
  },
];
