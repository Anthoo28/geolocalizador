import { Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { authGuard } from './guards/auth.guard';
import { permisoGuard } from './guards/permiso.guard';

// Las vistas protegidas se cargan bajo demanda (loadComponent) para no inflar el bundle inicial
export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard-principal/dashboard-principal').then(m => m.DashboardPrincipalComponent),
    canActivate: [authGuard, permisoGuard('dashboard.ver')]
  },
  {
    path: 'incidencias',
    loadComponent: () => import('./incidencia/incidencia').then(m => m.Incidencia),
    canActivate: [authGuard, permisoGuard('incidencias.consultar')]
  },
  {
    path: 'mapa',
    loadComponent: () => import('./mapa-interactivo/mapa-interactivo').then(m => m.MapaInteractivoComponent),
    canActivate: [authGuard, permisoGuard('incidencias.consultar')]
  },
  {
    path: 'nueva-incidencia',
    loadComponent: () => import('./crear-incidencia/crear-incidencia').then(m => m.NuevaIncidenciaComponent),
    canActivate: [authGuard, permisoGuard('incidencias.registrar')]
  },
  {
    path: 'detalle-incidencia/:id',
    loadComponent: () => import('./detalle-incidencia/detalle-incidencia').then(m => m.DetalleIncidenciaComponent),
    canActivate: [authGuard, permisoGuard('incidencias.consultar')]
  },
  {
    path: 'reportes',
    loadComponent: () => import('./reportes/reportes').then(m => m.ReportesComponent),
    canActivate: [authGuard, permisoGuard('reportes.generar')]
  },
  {
    path: 'usuarios',
    loadComponent: () => import('./usuarios/usuarios').then(m => m.UsuariosComponent),
    canActivate: [authGuard, permisoGuard('usuarios.gestionar')]
  },
  {
    path: 'sectores',
    loadComponent: () => import('./sectores/sectores').then(m => m.SectoresComponent),
    canActivate: [authGuard, permisoGuard('incidencias.consultar')]
  },
  {
    path: 'comisarias',
    loadComponent: () => import('./comisarias/comisarias').then(m => m.ComisariasComponent),
    canActivate: [authGuard, permisoGuard('incidencias.consultar')]
  },
  {
    path: 'configuracion',
    loadComponent: () => import('./configuracion/configuracion').then(m => m.ConfiguracionComponent),
    canActivate: [authGuard]
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
