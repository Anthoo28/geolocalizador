import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../api.service';
import { SidebarComponent } from '../sidebar/sidebar';
import { Comisaria, Sector } from '../models/catalogo';
import { AuthService } from '../services/auth';
import { AvisosService } from '../services/avisos';
import { IncidenciaService } from '../services/incidencia';

interface FilaSector {
  id: string;
  nombre: string;
  comisarias: string[];
  incidencias: number | null; // null: no se pudieron consultar
}

@Component({
  selector: 'app-sectores',
  imports: [FormsModule, RouterLink, SidebarComponent],
  templateUrl: './sectores.html',
})
export class SectoresComponent {
  private apiService = inject(ApiService);
  private authService = inject(AuthService);
  private avisos = inject(AvisosService);
  private incidenciaService = inject(IncidenciaService);

  readonly filas = signal<FilaSector[]>([]);
  readonly cargando = signal(true);
  readonly error = signal(false);
  readonly busqueda = signal('');

  readonly filasFiltradas = computed(() => {
    const termino = this.busqueda().toLowerCase().trim();
    return this.filas().filter(
      (f) =>
        f.nombre.toLowerCase().includes(termino) ||
        f.comisarias.some((c) => c.toLowerCase().includes(termino)),
    );
  });

  // Formulario abierto: sin id crea, con id edita
  readonly edicion = signal<{ id?: string; nombre: string } | null>(null);
  readonly guardando = signal(false);

  get puedeGestionar(): boolean {
    return this.authService.tienePermiso('usuarios.gestionar');
  }

  abrir(datos: { id?: string; nombre: string } = { nombre: '' }): void {
    this.edicion.set({ ...datos });
  }

  guardar(): void {
    const edicion = this.edicion();
    if (!edicion || this.guardando()) return;

    const { id, ...datos } = edicion;
    this.ejecutar(this.apiService.guardarSector(datos, id));
  }

  async eliminar(id: string, nombre: string): Promise<void> {
    if (this.guardando()) return;
    const aceptado = await this.avisos.confirmar({
      titulo: 'Eliminar sector',
      texto: `Se eliminará "${nombre}". Esta acción no se puede deshacer.`,
      accion: 'Eliminar',
    });
    if (aceptado) this.ejecutar(this.apiService.eliminarSector(id));
  }

  private ejecutar(peticion: Observable<any>): void {
    this.guardando.set(true);
    peticion.subscribe({
      next: (res) => {
        this.guardando.set(false);
        this.edicion.set(null);
        this.avisos.exito(res.mensaje);
        this.cargar();
      },
      error: (err) => {
        this.guardando.set(false);
        this.avisos.errorDe(err);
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
      sectores: this.apiService.obtenerSectores(),
      comisarias: this.apiService.obtenerComisarias(),
      // El conteo es complementario: si falla, el listado se muestra igual
      incidencias: this.incidenciaService.getIncidencias().pipe(catchError(() => of(null))),
    }).subscribe({
      next: ({ sectores, comisarias, incidencias }) => {
        const listaComisarias: Comisaria[] = comisarias.data;
        this.filas.set(
          (sectores.data as Sector[]).map((s) => ({
            id: s._id,
            nombre: s.nombre,
            comisarias: listaComisarias.filter((c) => c.sector?._id === s._id).map((c) => c.nombre),
            incidencias: incidencias
              ? incidencias.data.filter((i) => i.sector?._id === s._id).length
              : null,
          })),
        );
        this.cargando.set(false);
      },
      error: () => {
        this.error.set(true);
        this.cargando.set(false);
      },
    });
  }
}
