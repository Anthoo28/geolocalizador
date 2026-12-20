import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { ApiService } from '../api.service';
import { Sector } from '../models/catalogo';
import { ESTADOS, etiquetaEstado } from '../models/estado';
import { TIPOS_DELITO, etiquetaTipo } from '../models/tipo-delito';
import { Incidencia } from '../services/incidencia';
import { SidebarComponent } from '../sidebar/sidebar';
import { aFechaInput } from '../utils/fechas';

type Agrupacion = 'periodo' | 'sector' | 'tipo';
type IncidenciaReporte = Incidencia & { ubicacion?: { coordinates: [number, number] } };

interface Criterios {
  agrupacion: Agrupacion;
  desde: string;
  hasta: string;
  tipoDelito: string;
  estado: string;
  sector: string;
}

// Los criterios se guardan con el reporte: la exportación siempre corresponde a lo que se ve en pantalla
interface Reporte {
  criterios: Criterios;
  incidencias: IncidenciaReporte[];
}

const TITULOS: Record<Agrupacion, string> = {
  periodo: 'Incidencias por periodo',
  sector: 'Incidencias por sector',
  tipo: 'Incidencias por tipo',
};

@Component({
  selector: 'app-reportes',
  imports: [DatePipe, FormsModule, SidebarComponent],
  templateUrl: './reportes.html',
  styleUrl: './reportes.css'
})
export class ReportesComponent {
  private apiService = inject(ApiService);

  readonly titulos = TITULOS;
  readonly agrupaciones = Object.keys(TITULOS) as Agrupacion[];
  readonly estados = ESTADOS;
  readonly tiposDelito = TIPOS_DELITO;
  readonly etiquetaEstado = etiquetaEstado;
  readonly etiquetaTipo = etiquetaTipo;

  readonly sectores = signal<Sector[]>([]);
  readonly reporte = signal<Reporte | null>(null);
  readonly generando = signal(false);
  readonly error = signal('');

  criterios: Criterios = { agrupacion: 'periodo', desde: '', hasta: '', tipoDelito: '', estado: '', sector: '' };

  readonly resumen = computed(() => {
    const reporte = this.reporte();
    if (!reporte) return [];

    const conteo = new Map<string, number>();
    for (const inc of reporte.incidencias) {
      const grupo = this.grupoDe(inc, reporte.criterios.agrupacion);
      conteo.set(grupo, (conteo.get(grupo) ?? 0) + 1);
    }

    const filas = [...conteo].map(([grupo, total]) => ({
      grupo,
      total,
      porcentaje: Math.round((total / reporte.incidencias.length) * 100),
    }));
    // Las fechas ya vienen de la más reciente a la más antigua
    return reporte.criterios.agrupacion === 'periodo' ? filas : filas.sort((a, b) => b.total - a.total);
  });

  constructor() {
    afterNextRender(() => {
      const hoy = new Date();
      this.criterios.desde = aFechaInput(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
      this.criterios.hasta = aFechaInput(hoy);
      this.apiService.obtenerSectores().subscribe({
        next: (res) => this.sectores.set(res.data),
        error: (err) => console.error('Error al cargar sectores:', err),
      });
    });
  }

  generarReporte(): void {
    if (this.generando()) return;

    const criterios = { ...this.criterios };
    const { agrupacion, ...campos } = criterios;
    const filtros = Object.fromEntries(Object.entries(campos).filter(([, valor]) => valor));

    this.generando.set(true);
    this.error.set('');
    this.reporte.set(null);
    this.apiService.obtenerIncidenciasReporte(filtros).subscribe({
      next: (res) => {
        this.reporte.set({ criterios, incidencias: res.data });
        this.generando.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.mensaje || 'No se pudo generar el reporte. Inténtalo nuevamente.');
        this.generando.set(false);
      },
    });
  }

  private grupoDe(inc: Incidencia, agrupacion: Agrupacion): string {
    if (agrupacion === 'sector') return inc.sector?.nombre ?? 'Sin sector';
    if (agrupacion === 'tipo') return etiquetaTipo(inc.tipoDelito);
    return new Date(inc.fechaHora).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  private descripcionCriterios({ desde, hasta, tipoDelito, estado, sector }: Criterios): string {
    const nombreSector = this.sectores().find((s) => s._id === sector)?.nombre;
    return [
      `Periodo: ${desde || 'inicio'} al ${hasta || 'hoy'}`,
      `Tipo: ${tipoDelito ? etiquetaTipo(tipoDelito) : 'Todos'}`,
      `Estado: ${estado ? etiquetaEstado(estado) : 'Todos'}`,
      `Sector: ${nombreSector ?? 'Todos'}`,
    ].join('   |   ');
  }

  private nombreArchivo({ desde, hasta }: Criterios): string {
    return `Reporte_Incidencias_${desde || 'inicio'}_al_${hasta || 'hoy'}`;
  }

  exportarPDF(): void {
    const reporte = this.reporte();
    if (!reporte?.incidencias.length) return;

    const doc = new jsPDF('landscape'); // Horizontal para dar espacio a las coordenadas

    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, 297, 25, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('SISTEMA DE SEGURIDAD CIUDADANA - ICA', 14, 16);

    doc.setTextColor(31, 41, 55);
    doc.setFontSize(11);
    doc.text(`${TITULOS[reporte.criterios.agrupacion]} - ${reporte.incidencias.length} registros`, 14, 34);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(this.descripcionCriterios(reporte.criterios), 14, 40);

    const estilo = {
      theme: 'striped' as const,
      headStyles: { fillColor: [37, 99, 235] as [number, number, number] },
      styles: { fontSize: 8, cellPadding: 2.5 },
    };

    autoTable(doc, {
      ...estilo,
      startY: 45,
      head: [['Grupo', 'Incidencias', 'Porcentaje']],
      body: this.resumen().map((f) => [f.grupo, f.total, `${f.porcentaje}%`]),
    });

    autoTable(doc, {
      ...estilo,
      head: [['Código', 'Tipo', 'Título', 'Fecha y hora', 'Sector', 'Prioridad', 'Estado', 'Latitud', 'Longitud']],
      body: reporte.incidencias.map((inc) => [
        inc.codigo,
        etiquetaTipo(inc.tipoDelito),
        inc.titulo,
        new Date(inc.fechaHora).toLocaleString('es-PE'),
        inc.sector?.nombre ?? 'Sin sector',
        inc.prioridad ?? '',
        etiquetaEstado(inc.estado),
        inc.ubicacion?.coordinates[1].toFixed(6) ?? '',
        inc.ubicacion?.coordinates[0].toFixed(6) ?? '',
      ]),
    });

    doc.save(`${this.nombreArchivo(reporte.criterios)}.pdf`);
  }

  exportarExcel(): void {
    const reporte = this.reporte();
    if (!reporte?.incidencias.length) return;

    const detalle = XLSX.utils.json_to_sheet(
      reporte.incidencias.map((inc) => ({
        'Código': inc.codigo,
        'Tipo': etiquetaTipo(inc.tipoDelito),
        'Título': inc.titulo,
        'Descripción': inc.descripcion ?? '',
        'Fecha y hora': new Date(inc.fechaHora).toLocaleString('es-PE'),
        'Sector': inc.sector?.nombre ?? 'Sin sector',
        'Comisaría': inc.comisaria?.nombre ?? '',
        'Prioridad': inc.prioridad ?? '',
        'Estado': etiquetaEstado(inc.estado),
        'Latitud': inc.ubicacion?.coordinates[1],
        'Longitud': inc.ubicacion?.coordinates[0],
      })),
    );
    detalle['!cols'] = [16, 22, 28, 40, 22, 20, 24, 12, 14, 14, 14].map((wch) => ({ wch }));

    const resumen = XLSX.utils.json_to_sheet(
      this.resumen().map((f) => ({ 'Grupo': f.grupo, 'Incidencias': f.total, 'Porcentaje': `${f.porcentaje}%` })),
    );
    resumen['!cols'] = [{ wch: 28 }, { wch: 12 }, { wch: 12 }];

    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, detalle, 'Incidencias');
    XLSX.utils.book_append_sheet(libro, resumen, 'Resumen');
    XLSX.writeFile(libro, `${this.nombreArchivo(reporte.criterios)}.xlsx`);
  }
}
