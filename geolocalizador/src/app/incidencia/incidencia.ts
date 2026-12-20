import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IncidenciaService, Incidencia as IncidenciaModel } from '../services/incidencia';
import { ESTADOS, etiquetaEstado } from '../models/estado';
import { TIPOS_DELITO, etiquetaTipo } from '../models/tipo-delito';
import { enRangoDeFechas } from '../utils/fechas';
import { AuthService } from '../services/auth';
import { SidebarComponent } from '../sidebar/sidebar';

const POR_PAGINA = 15;

@Component({
  selector: 'app-incidencia',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SidebarComponent],
  templateUrl: './incidencia.html',
  styleUrl: './incidencia.css',
})
export class Incidencia implements OnInit {
  private incidenciaService = inject(IncidenciaService);
  private cdr = inject(ChangeDetectorRef);

  private authService = inject(AuthService);

  readonly estados = ESTADOS;
  readonly tiposDelito = TIPOS_DELITO;
  readonly etiquetaTipo = etiquetaTipo;
  readonly formatearEstado = etiquetaEstado;

  get puedeRegistrar(): boolean {
    return this.authService.tienePermiso('incidencias.registrar');
  }

  incidencias: IncidenciaModel[] = [];
  incidenciasFiltradas: IncidenciaModel[] = [];
  totalRegistros: number = 0;
  isLoading: boolean = true;
  searchTerm: string = '';
  
  errorCarga: boolean = false;
  filtros = { tipo: '', estado: '', sector: '', desde: '', hasta: '' };
  sectores: { id: string; nombre: string }[] = []; // Zonas presentes en los registros

  pagina = 1;

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.incidenciasFiltradas.length / POR_PAGINA));
  }

  get incidenciasPagina(): IncidenciaModel[] {
    return this.incidenciasFiltradas.slice((this.pagina - 1) * POR_PAGINA, this.pagina * POR_PAGINA);
  }

  ngOnInit(): void {
    this.cargarIncidencias();
  }

  cargarIncidencias(): void {
    this.isLoading = true;
    this.errorCarga = false;
    this.incidenciaService.getIncidencias().subscribe({
      next: (res: any) => {
        if (Array.isArray(res)) {
          this.incidencias = res;
          this.totalRegistros = res.length;
        } else if (res && Array.isArray(res.data)) {
          this.incidencias = res.data;
          this.totalRegistros = res.total || res.data.length;
        } else if (res && Array.isArray(res.incidencias)) {
          this.incidencias = res.incidencias;
          this.totalRegistros = res.total || res.incidencias.length;
        } else {
          this.incidencias = [];
          this.totalRegistros = 0;
        }

        this.sectores = [
          ...new Map(this.incidencias.filter((i) => i.sector).map((i) => [i.sector!._id, i.sector!.nombre])),
        ].map(([id, nombre]) => ({ id, nombre }));
        this.filtrar();
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar incidencias:', err);
        this.incidencias = [];
        this.incidenciasFiltradas = [];
        this.errorCarga = true;
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  filtrar(): void {
    this.pagina = 1;
    const term = this.searchTerm.toLowerCase().trim();
    const { tipo, estado, sector, desde, hasta } = this.filtros;

    this.incidenciasFiltradas = this.incidencias.filter(inc => {
      const cumpleTexto = !term ||
        inc.codigo?.toLowerCase().includes(term) ||
        inc.titulo?.toLowerCase().includes(term) ||
        inc.direccion?.toLowerCase().includes(term);

      return cumpleTexto &&
        (!tipo || inc.tipoDelito === tipo) &&
        (!estado || inc.estado === estado) &&
        (!sector || inc.sector?._id === sector) &&
        enRangoDeFechas(inc.fechaHora, desde, hasta);
    });
  }

  limpiarFiltros(): void {
    this.searchTerm = '';
    this.filtros = { tipo: '', estado: '', sector: '', desde: '', hasta: '' };
    this.filtrar();
  }

  obtenerClaseEstado(estado: string): string {
    switch (estado?.toUpperCase()) {
      case 'REGISTRADA':
      case 'PENDIENTE':
        return 'bg-amber-100 text-amber-800 border border-amber-200';
      case 'EN_ATENCION':
      case 'EN_PROCESO':
        return 'bg-blue-100 text-blue-800 border border-blue-200';
      case 'ATENDIDA':
      case 'RESUELTA':
        return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
      case 'CERRADA':
        return 'bg-gray-200 text-gray-800 border border-gray-300';
      default:
        return 'bg-gray-100 text-gray-800 border border-gray-200';
    }
  }
}
