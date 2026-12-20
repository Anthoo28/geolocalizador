import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../api.service';
import { SidebarComponent } from '../sidebar/sidebar';
import { Comisaria, Sector } from '../models/catalogo';
import { IncidenciaService } from '../services/incidencia';

interface FilaSector {
  id: string;
  nombre: string;
  comisarias: string[];
  incidencias: number | null; // null: no se pudieron consultar
}

@Component({
  selector: 'app-sectores',
  imports: [RouterLink, SidebarComponent],
  templateUrl: './sectores.html',
})
export class SectoresComponent {
  private apiService = inject(ApiService);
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
