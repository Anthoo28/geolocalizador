import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../api.service';
import { PERMISOS_CONFIGURABLES, Permiso } from '../models/permiso';
import { ETIQUETAS_ROL, Rol } from '../models/rol';
import { AuthService } from '../services/auth';
import { SidebarComponent } from '../sidebar/sidebar';

export interface UsuarioSistema {
  _id: string;
  nombre: string;
  apellido: string;
  email: string;
  rol: Rol;
  estado: boolean;
}

@Component({
  selector: 'app-usuarios',
  imports: [ReactiveFormsModule, SidebarComponent],
  templateUrl: './usuarios.html',
  styleUrl: './usuarios.css',
})
export class UsuariosComponent {
  private apiService = inject(ApiService);
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);

  readonly etiquetasRol = ETIQUETAS_ROL;
  readonly roles = Object.keys(ETIQUETAS_ROL) as Rol[];
  readonly permisosConfigurables = PERMISOS_CONFIGURABLES;
  // Permisos marcados por rol; null mientras no se hayan cargado
  readonly permisosPorRol = signal<Record<Rol, Permiso[]> | null>(null);

  readonly pestana = signal<'usuarios' | 'roles'>('usuarios');
  readonly usuarios = signal<UsuarioSistema[]>([]);
  readonly cargando = signal(true);
  readonly errorCarga = signal('');
  readonly aviso = signal<{ texto: string; error: boolean } | null>(null);

  readonly busqueda = signal('');
  readonly filtroRol = signal('');
  readonly filtroEstado = signal('');

  readonly usuariosFiltrados = computed(() => {
    const termino = this.busqueda().toLowerCase().trim();
    const rol = this.filtroRol();
    const estado = this.filtroEstado();
    return this.usuarios().filter(
      (u) =>
        `${u.nombre} ${u.apellido} ${u.email}`.toLowerCase().includes(termino) &&
        (!rol || u.rol === rol) &&
        (!estado || u.estado === (estado === 'activo')),
    );
  });

  // null = cerrado, 'nuevo' = alta, usuario = edición
  readonly enFormulario = signal<UsuarioSistema | 'nuevo' | null>(null);
  readonly porConfirmar = signal<UsuarioSistema | null>(null);
  readonly guardando = signal(false);
  readonly errorFormulario = signal('');

  readonly form = this.fb.nonNullable.group({
    nombre: ['', Validators.required],
    apellido: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: [''],
    rol: ['OPERADOR' as Rol, Validators.required],
  });

  constructor() {
    afterNextRender(() => this.cargar());
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.apiService.obtenerUsuarios().subscribe({
      next: (res) => {
        this.usuarios.set(res.data);
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorCarga.set(this.mensajeDe(err, 'No se pudieron cargar los usuarios.'));
        this.cargando.set(false);
      },
    });
  }

  abrirPermisos(): void {
    this.pestana.set('roles');
    this.apiService.obtenerRoles().subscribe({
      next: (res) => {
        const roles = res.data as { nombre: Rol; permisos: Permiso[] }[];
        this.permisosPorRol.set(
          Object.fromEntries(roles.map((r) => [r.nombre, r.permisos])) as Record<Rol, Permiso[]>,
        );
      },
      error: (err) =>
        this.aviso.set({ texto: this.mensajeDe(err, 'No se pudieron cargar los permisos.'), error: true }),
    });
  }

  alternarPermiso(rol: Rol, permiso: Permiso): void {
    this.permisosPorRol.update((actual) => {
      if (!actual) return actual;
      const permisos = actual[rol].includes(permiso)
        ? actual[rol].filter((p) => p !== permiso)
        : [...actual[rol], permiso];
      return { ...actual, [rol]: permisos };
    });
  }

  guardarPermisos(rol: Rol): void {
    const permisos = this.permisosPorRol()?.[rol].filter((p) => p !== 'usuarios.gestionar');
    if (!permisos || this.guardando()) return;

    this.guardando.set(true);
    this.apiService.actualizarPermisos(rol, permisos).subscribe({
      next: (res) => {
        this.guardando.set(false);
        this.aviso.set({ texto: `${ETIQUETAS_ROL[rol]}: ${res.mensaje}`, error: false });
        // Si cambió su propio rol, el menú se actualiza en el momento
        if (rol === this.authService.usuario()?.rol) this.authService.refrescarPerfil().subscribe();
      },
      error: (err) => {
        this.guardando.set(false);
        this.aviso.set({ texto: this.mensajeDe(err, 'No se pudieron guardar los permisos.'), error: true });
      },
    });
  }

  esPropio(u: UsuarioSistema): boolean {
    return u._id === this.authService.usuario()?.id;
  }

  abrirFormulario(destino: UsuarioSistema | 'nuevo'): void {
    const esNuevo = destino === 'nuevo';
    this.form.reset(
      esNuevo
        ? {}
        : { nombre: destino.nombre, apellido: destino.apellido, email: destino.email, rol: destino.rol },
    );

    // Al editar, la contraseña vacía significa "no cambiarla"
    const { password, rol } = this.form.controls;
    password.setValidators(
      esNuevo ? [Validators.required, Validators.minLength(8)] : [Validators.minLength(8)],
    );
    password.updateValueAndValidity();

    if (!esNuevo && this.esPropio(destino)) rol.disable();
    else rol.enable();

    this.errorFormulario.set('');
    this.enFormulario.set(destino);
  }

  guardar(): void {
    const destino = this.enFormulario();
    if (!destino || this.guardando()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { password, ...datos } = this.form.getRawValue();
    const cuerpo = password ? { ...datos, password } : datos;
    const peticion =
      destino === 'nuevo'
        ? this.apiService.crearUsuario(cuerpo)
        : this.apiService.actualizarUsuario(destino._id, cuerpo);

    this.guardando.set(true);
    this.errorFormulario.set('');
    peticion.subscribe({
      next: (res) => {
        this.guardando.set(false);
        this.enFormulario.set(null);
        this.aviso.set({ texto: res.mensaje, error: false });
        this.cargar();
      },
      error: (err) => {
        this.guardando.set(false);
        this.errorFormulario.set(this.mensajeDe(err, 'No se pudo guardar el usuario.'));
      },
    });
  }

  cambiarEstado(u: UsuarioSistema): void {
    if (this.guardando()) return;
    this.guardando.set(true);
    this.apiService.cambiarEstadoUsuario(u._id, !u.estado).subscribe({
      next: (res) => {
        this.usuarios.update((lista) => lista.map((x) => (x._id === u._id ? res.data : x)));
        this.finalizarCambio(res.mensaje, false);
      },
      error: (err) => this.finalizarCambio(this.mensajeDe(err, 'No se pudo cambiar el estado.'), true),
    });
  }

  private finalizarCambio(texto: string, error: boolean): void {
    this.guardando.set(false);
    this.porConfirmar.set(null);
    this.aviso.set({ texto, error });
  }

  private mensajeDe(err: HttpErrorResponse, porDefecto: string): string {
    return err.error?.mensaje || porDefecto;
  }
}
