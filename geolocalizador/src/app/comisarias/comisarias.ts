import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ApiService } from '../api.service';
import { SidebarComponent } from '../sidebar/sidebar';
import { Comisaria, Sector } from '../models/catalogo';

@Component({
  selector: 'app-comisarias',
  imports: [SidebarComponent],
  templateUrl: './comisarias.html',
})
export class ComisariasComponent {
  private apiService = inject(ApiService);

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
