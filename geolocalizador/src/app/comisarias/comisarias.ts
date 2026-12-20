import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, forkJoin } from 'rxjs';
import { ApiService } from '../api.service';
import { SidebarComponent } from '../sidebar/sidebar';
import { Comisaria, Sector } from '../models/catalogo';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-comisarias',
  imports: [FormsModule, SidebarComponent],
  templateUrl: './comisarias.html',
})
export class ComisariasComponent {
  private apiService = inject(ApiService);
  private authService = inject(AuthService);

  readonly comisarias = signal<Comisaria[]>([]);
  readonly sectores = signal<Sector[]>([]);
  readonly cargando = signal(true);
  readonly error = signal(false);
  readonly busqueda = signal('');
  readonly sectorId = signal('');

  readonly comisariasFiltradas = computed(() => {
    const termino = this.busqueda().toLowerCase().trim();
    const sectorId = this.sectorId();
    return this.comisarias().filter(
      (c) =>
        c.nombre.toLowerCase().includes(termino) && (!sectorId || c.sector?._id === sectorId),
    );
  });

  // Formulario abierto: sin id crea, con id edita
  readonly edicion = signal<{ id?: string; nombre: string; sector: string } | null>(null);
  readonly guardando = signal(false);
  readonly aviso = signal<{ texto: string; error: boolean } | null>(null);

  get puedeGestionar(): boolean {
    return this.authService.tienePermiso('usuarios.gestionar');
  }

  abrir(datos: { id?: string; nombre: string; sector: string } = { nombre: '', sector: '' }): void {
    this.aviso.set(null);
    this.edicion.set({ ...datos });
  }

  guardar(): void {
    const edicion = this.edicion();
    if (!edicion || this.guardando()) return;

    const { id, ...datos } = edicion;
    this.ejecutar(this.apiService.guardarComisaria(datos, id));
  }

  eliminar(id: string, nombre: string): void {
    if (this.guardando() || !confirm(`¿Eliminar "${nombre}"? Esta acción no se puede deshacer.`)) return;
    this.ejecutar(this.apiService.eliminarComisaria(id));
  }

  private ejecutar(peticion: Observable<any>): void {
    this.guardando.set(true);
    this.aviso.set(null);
    peticion.subscribe({
      next: (res) => {
        this.guardando.set(false);
        this.edicion.set(null);
        this.aviso.set({ texto: res.mensaje, error: false });
        this.cargar();
      },
      error: (err) => {
        this.guardando.set(false);
        this.aviso.set({ texto: err.error?.mensaje || 'No se pudo completar la operación.', error: true });
      },
    });
  }

  constructor() {
    // Solo en el navegador: evita llamar al backend durante el prerenderizado
    afterNextRender(() => this.cargar());
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(false);

    forkJoin({
      comisarias: this.apiService.obtenerComisarias(),
      sectores: this.apiService.obtenerSectores(),
    }).subscribe({
      next: ({ comisarias, sectores }) => {
        this.comisarias.set(comisarias.data);
        this.sectores.set(sectores.data);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set(true);
        this.cargando.set(false);
      },
    });
  }
}
