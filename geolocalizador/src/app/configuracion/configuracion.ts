import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Permiso } from '../models/permiso';
import { AuthService } from '../services/auth';
import { AvisosService } from '../services/avisos';
import { SidebarComponent } from '../sidebar/sidebar';

@Component({
  selector: 'app-configuracion',
  imports: [FormsModule, RouterLink, SidebarComponent],
  templateUrl: './configuracion.html',
})
export class ConfiguracionComponent {
  private authService = inject(AuthService);
  private avisos = inject(AvisosService);
  private router = inject(Router);

  readonly usuario = this.authService.usuario;

  private readonly todos: { nombre: string; descripcion: string; ruta: string; permiso: Permiso }[] = [
    { nombre: 'Usuarios', descripcion: 'Cuentas, roles y permisos', ruta: '/usuarios', permiso: 'usuarios.gestionar' },
    { nombre: 'Sectores', descripcion: 'Zonas de cobertura', ruta: '/sectores', permiso: 'incidencias.consultar' },
    { nombre: 'Comisarías', descripcion: 'Comisarías por sector', ruta: '/comisarias', permiso: 'incidencias.consultar' },
  ];
  readonly accesos = computed(() => this.todos.filter((a) => this.authService.tienePermiso(a.permiso)));

  clave = { actual: '', nueva: '', repetida: '' };
  readonly guardando = signal(false);

  cambiarPassword(): void {
    if (this.guardando()) return;

    const { actual, nueva, repetida } = this.clave;
    const error =
      !actual || !nueva || !repetida
        ? 'Completa los tres campos.'
        : nueva.length < 8
          ? 'La contraseña nueva debe tener al menos 8 caracteres.'
          : nueva !== repetida
            ? 'Las contraseñas nuevas no coinciden.'
            : '';
    if (error) {
      this.avisos.error(error);
      return;
    }

    this.guardando.set(true);
    this.authService.cambiarPassword(actual, nueva).subscribe({
      next: (texto) => {
        this.clave = { actual: '', nueva: '', repetida: '' };
        this.guardando.set(false);
        this.avisos.exito(texto);
      },
      error: (err) => {
        this.guardando.set(false);
        this.avisos.errorDe(err, 'No se pudo cambiar la contraseña.');
      },
    });
  }

  cerrarSesion(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
