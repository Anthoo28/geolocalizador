import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Permiso } from '../models/permiso';
import { AuthService } from '../services/auth';
import { SidebarComponent } from '../sidebar/sidebar';

@Component({
  selector: 'app-configuracion',
  imports: [RouterLink, SidebarComponent],
  templateUrl: './configuracion.html',
})
export class ConfiguracionComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  readonly usuario = this.authService.usuario;

  private readonly todos: { nombre: string; descripcion: string; ruta: string; permiso: Permiso }[] = [
    { nombre: 'Usuarios', descripcion: 'Cuentas, roles y permisos', ruta: '/usuarios', permiso: 'usuarios.gestionar' },
    { nombre: 'Sectores', descripcion: 'Zonas de cobertura', ruta: '/sectores', permiso: 'incidencias.consultar' },
    { nombre: 'Comisarías', descripcion: 'Comisarías por sector', ruta: '/comisarias', permiso: 'incidencias.consultar' },
  ];
  readonly accesos = computed(() => this.todos.filter((a) => this.authService.tienePermiso(a.permiso)));

  cerrarSesion(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
