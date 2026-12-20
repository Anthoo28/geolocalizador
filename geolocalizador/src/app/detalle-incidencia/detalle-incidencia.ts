import { Component, DestroyRef, inject, afterNextRender, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // <-- Importante para usar [(ngModel)] en la edición
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../api.service';
import { switchMap } from 'rxjs';
import { ESTADOS, etiquetaEstado } from '../models/estado';
import { TIPOS_DELITO, etiquetaTipo } from '../models/tipo-delito';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-detalle-incidencia',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink], // <-- Asegúrate de incluir FormsModule
  templateUrl: './detalle-incidencia.html',
  styleUrl: './detalle-incidencia.css'
})
export class DetalleIncidenciaComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private apiService = inject(ApiService);
  private cdr = inject(ChangeDetectorRef);

  readonly tiposDelito = TIPOS_DELITO;
  readonly estados = ESTADOS;
  readonly etiquetaTipo = etiquetaTipo;
  readonly etiquetaEstado = etiquetaEstado;
  private authService = inject(AuthService);

  // Archivos ya descargados, listos para mostrar
  evidencias: { nombre: string; tipo: string; url: string }[] = [];
  comentarioEstado = '';
  guardando = false;
  original: any = null;

  get puedeEditar(): boolean {
    return this.authService.tienePermiso('incidencias.editar');
  }

  get puedeCambiarEstado(): boolean {
    return this.authService.tienePermiso('incidencias.estado');
  }

  incidenciaId: string | null = null;
  incidencia: any = null;
  isLoading: boolean = true;
  
  // 🟢 Bandera para alternar entre ver y editar
  isEditing: boolean = false;

  private L: any;
  private map: any;

  constructor() {
    const idParam = this.route.snapshot.paramMap.get('id') || this.route.snapshot.paramMap.get('codigo');
    if (idParam) {
      this.incidenciaId = idParam;
    }

    inject(DestroyRef).onDestroy(() => this.evidencias.forEach((e) => URL.revokeObjectURL(e.url)));

    afterNextRender(() => {
      if (this.incidenciaId) {
        this.cargarDetalle(this.incidenciaId);
      } else {
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  cargarDetalle(id: string): void {
    this.isLoading = true;
    this.apiService.obtenerDetalleIncidencia(id).subscribe({
      next: async (response: any) => {
        this.incidencia = response.data || response;
        this.isLoading = false;
        this.cdr.detectChanges();
        this.cargarEvidencias();
        await this.initLeafletMap();
      },
      error: (err) => {
        console.error('Error al cargar la incidencia:', err);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Las evidencias exigen sesión, por eso se descargan con el token y no con un enlace directo
  private cargarEvidencias(): void {
    for (const e of this.incidencia.evidencias ?? []) {
      this.apiService.descargarEvidencia(this.incidencia._id, e.archivo).subscribe({
        next: (blob) => {
          this.evidencias.push({ nombre: e.nombre, tipo: e.tipo, url: URL.createObjectURL(blob) });
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error al cargar una evidencia:', err)
      });
    }
  }

  // Alterna el modo edición; al cancelar se descartan los cambios
  editarIncidencia(): void {
    if (this.isEditing) {
      this.incidencia = this.original;
    } else {
      this.original = structuredClone(this.incidencia);
      this.comentarioEstado = '';
    }
    this.isEditing = !this.isEditing;
  }

  guardarCambios(): void {
    if (!this.incidenciaId || this.guardando) return;

    const id = this.incidenciaId;
    const { titulo, tipoDelito, descripcion, prioridad, direccion, referencia, estado } = this.incidencia;
    if (!titulo?.trim() || !descripcion?.trim()) {
      alert('El título y la descripción son obligatorios.');
      return;
    }

    const editar = () =>
      this.apiService.actualizarIncidencia(id, { titulo, tipoDelito, descripcion, prioridad, direccion, referencia });
    const cambiarEstado = () =>
      this.apiService.actualizarEstadoIncidencia(id, { estado, comentario: this.comentarioEstado.trim() });

    const cambiaEstado = this.puedeCambiarEstado && estado !== this.original.estado;
    if (!this.puedeEditar && !cambiaEstado) {
      this.editarIncidencia();
      return;
    }

    const peticion = !this.puedeEditar
      ? cambiarEstado()
      : cambiaEstado
        ? editar().pipe(switchMap(cambiarEstado))
        : editar();

    this.guardando = true;
    peticion.subscribe({
      next: (res: any) => {
        this.guardando = false;
        this.isEditing = false;
        this.incidencia = res.data;
        this.cdr.detectChanges();
        alert(res.mensaje);
      },
      error: (err) => {
        this.guardando = false;
        this.cdr.detectChanges();
        alert(err.error?.mensaje || 'No se pudo completar la operación. Inténtalo nuevamente.');
      }
    });
  }

  private async initLeafletMap(): Promise<void> {
    if (!this.incidencia?.ubicacion?.coordinates) return;

    const leafletModule = await import('leaflet');
    this.L = leafletModule.default || leafletModule;

    delete (this.L.Icon.Default.prototype as any)._getIconUrl;
    this.L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });

    const [lng, lat] = this.incidencia.ubicacion.coordinates;

    setTimeout(() => {
      const container = document.getElementById('map-detalle');
      if (!container) return;

      if (this.map) {
        this.map.remove();
      }

      this.map = this.L.map('map-detalle', {
        zoomControl: true,
        dragging: true,
        scrollWheelZoom: false
      }).setView([lat, lng], 16);

      this.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
      }).addTo(this.map);

      this.L.marker([lat, lng]).addTo(this.map);
      this.map.invalidateSize();
    }, 250);
  }
}