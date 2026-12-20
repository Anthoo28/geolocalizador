import { Component, DestroyRef, inject, afterNextRender, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // <-- Importante para usar [(ngModel)] en la edición
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../api.service';
import { forkJoin } from 'rxjs';
import { Comisaria, Sector } from '../models/catalogo';
import { dentroDelCercado } from '../utils/cobertura';
import { MAXIMO_EVIDENCIAS, TIPOS_EVIDENCIA, errorDeEvidencias } from '../utils/evidencias';
import { aFechaHoraInput } from '../utils/fechas';
import { ESTADOS, esEditable, etiquetaEstado, siguienteEstado } from '../models/estado';
import { TIPOS_DELITO, etiquetaTipo } from '../models/tipo-delito';
import { AvisosService } from '../services/avisos';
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
  private avisos = inject(AvisosService);

  // Archivos ya descargados, listos para mostrar
  evidencias: { archivo: string; nombre: string; tipo: string; url: string }[] = [];
  readonly tiposEvidencia = TIPOS_EVIDENCIA.join(',');
  readonly maximoEvidencias = MAXIMO_EVIDENCIAS;
  subiendo = false;

  // Opciones y valores del formulario de edición que no se editan directamente sobre la incidencia
  sectores: Sector[] = [];
  comisarias: Comisaria[] = [];
  responsables: { _id: string; nombre: string; apellido: string }[] = [];
  edicion = { fechaHora: '', sector: '', comisaria: '', asignadoA: '' };
  private ubicacionNueva: { latitud: number; longitud: number } | null = null;
  comentarioEstado = '';
  confirmandoEstado = false; // Panel para confirmar el paso al siguiente estado
  guardando = false;
  original: any = null;

  get puedeEditar(): boolean {
    return this.authService.tienePermiso('incidencias.editar') && this.esEditable;
  }

  get esEditable(): boolean {
    return esEditable(this.incidencia?.estado);
  }

  get siguiente() {
    return siguienteEstado(this.incidencia?.estado);
  }

  // Posición del estado actual en el recorrido
  get paso(): number {
    return ESTADOS.findIndex((e) => e.valor === this.incidencia?.estado);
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
  private marker: any;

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
    const pendientes = (this.incidencia.evidencias ?? []).filter(
      (e: any) => !this.evidencias.some((v) => v.archivo === e.archivo),
    );
    for (const e of pendientes) {
      this.apiService.descargarEvidencia(this.incidencia._id, e.archivo).subscribe({
        next: (blob) => {
          this.evidencias.push({ archivo: e.archivo, nombre: e.nombre, tipo: e.tipo, url: URL.createObjectURL(blob) });
          this.cdr.detectChanges();
        },
        error: (err) => console.error('Error al cargar una evidencia:', err)
      });
    }
  }

  // Las evidencias se guardan al momento, aunque luego se cancele la edición
  private actualizarEvidencias(evidencias: any[]): void {
    this.incidencia.evidencias = evidencias;
    if (this.original) this.original.evidencias = evidencias;
  }

  agregarEvidencias(input: HTMLInputElement): void {
    const archivos = Array.from(input.files ?? []);
    input.value = '';
    if (!archivos.length || this.subiendo) return;

    const error = errorDeEvidencias(archivos, this.incidencia.evidencias?.length ?? 0);
    if (error) {
      this.avisos.error(error);
      return;
    }

    this.subiendo = true;
    this.apiService.agregarEvidencias(this.incidencia._id, archivos).subscribe({
      next: (res) => {
        this.subiendo = false;
        this.actualizarEvidencias(res.data);
        this.avisos.exito(res.mensaje);
        this.cargarEvidencias();
        this.cdr.detectChanges();
      },
      error: (err) => this.mostrarError(err)
    });
  }

  async quitarEvidencia(archivo: string, nombre: string): Promise<void> {
    if (this.subiendo) return;
    const aceptado = await this.avisos.confirmar({
      titulo: 'Eliminar evidencia',
      texto: `Se eliminará "${nombre}". Esta acción no se puede deshacer.`,
      accion: 'Eliminar',
    });
    if (!aceptado) return;

    this.subiendo = true;
    this.apiService.quitarEvidencia(this.incidencia._id, archivo).subscribe({
      next: (res) => {
        this.subiendo = false;
        this.avisos.exito(res.mensaje);
        this.actualizarEvidencias(this.incidencia.evidencias.filter((e: any) => e.archivo !== archivo));
        this.evidencias.filter((e) => e.archivo === archivo).forEach((e) => URL.revokeObjectURL(e.url));
        this.evidencias = this.evidencias.filter((e) => e.archivo !== archivo);
        this.cdr.detectChanges();
      },
      error: (err) => this.mostrarError(err)
    });
  }

  private mostrarError(err: any): void {
    this.guardando = false;
    this.subiendo = false;
    this.cdr.detectChanges();
    this.avisos.errorDe(err);
  }

  private cargarOpciones(): void {
    if (this.sectores.length) return;
    forkJoin({
      sectores: this.apiService.obtenerSectores(),
      comisarias: this.apiService.obtenerComisarias(),
      responsables: this.apiService.obtenerResponsables(),
    }).subscribe({
      next: ({ sectores, comisarias, responsables }) => {
        this.sectores = sectores.data;
        this.comisarias = comisarias.data;
        this.responsables = responsables.data;
        this.cdr.detectChanges();
      },
      error: (err) => this.mostrarError(err)
    });
  }

  // El responsable actual se ofrece aunque ya no esté activo
  get opcionesResponsable(): { _id: string; nombre: string; apellido: string }[] {
    const actual = this.incidencia.asignadoA;
    return !actual || this.responsables.some((r) => r._id === actual._id)
      ? this.responsables
      : [actual, ...this.responsables];
  }

  private colocarMarcador(): void {
    const [lng, lat] = this.incidencia.ubicacion?.coordinates ?? [];
    if (this.marker && lat !== undefined) this.marker.setLatLng([lat, lng]);
  }

  // Alterna el modo edición; al cancelar se descartan los cambios
  editarIncidencia(): void {
    if (this.isEditing) {
      this.incidencia = this.original;
      this.colocarMarcador();
    } else {
      this.original = structuredClone(this.incidencia);
      this.confirmandoEstado = false;
      this.ubicacionNueva = null;
      this.edicion = {
        fechaHora: aFechaHoraInput(new Date(this.incidencia.fechaHora)),
        sector: this.incidencia.sector?._id ?? '',
        comisaria: this.incidencia.comisaria?._id ?? '',
        asignadoA: this.incidencia.asignadoA?._id ?? '',
      };
      this.cargarOpciones();
    }
    this.isEditing = !this.isEditing;
  }

  abrirCambioEstado(): void {
    this.comentarioEstado = '';
    this.confirmandoEstado = true;
  }

  avanzarEstado(): void {
    if (!this.siguiente || this.guardando) return;

    this.guardando = true;
    const datos = { estado: this.siguiente.valor, comentario: this.comentarioEstado.trim() };
    this.apiService.actualizarEstadoIncidencia(this.incidencia._id, datos).subscribe({
      next: (res) => this.mostrarGuardado(res),
      error: (err) => this.mostrarError(err)
    });
  }

  private mostrarGuardado(res: any): void {
    this.guardando = false;
    this.isEditing = false;
    this.confirmandoEstado = false;
    this.incidencia = res.data;
    this.avisos.exito(res.mensaje);
    this.cdr.detectChanges();
  }

  guardarCambios(): void {
    if (!this.incidenciaId || this.guardando) return;

    const id = this.incidenciaId;
    const { titulo, tipoDelito, descripcion, prioridad, direccion, referencia } = this.incidencia;
    if (!titulo?.trim() || !descripcion?.trim()) {
      this.avisos.error('El título y la descripción son obligatorios.');
      return;
    }

    // La fecha se envía solo si cambió, para no perder los segundos del valor original
    const cambiaFecha = this.edicion.fechaHora !== aFechaHoraInput(new Date(this.original.fechaHora));
    if (cambiaFecha) {
      if (!this.edicion.fechaHora || new Date(this.edicion.fechaHora) > new Date()) {
        this.avisos.error('La fecha y hora del incidente son obligatorias y no pueden ser futuras.');
        return;
      }
    }

    this.guardando = true;
    this.apiService
      .actualizarIncidencia(id, {
        titulo, tipoDelito, descripcion, prioridad, direccion, referencia,
        asignadoA: this.edicion.asignadoA,
        ...(this.edicion.sector && { sector: this.edicion.sector }),
        ...(this.edicion.comisaria && { comisaria: this.edicion.comisaria }),
        ...(cambiaFecha && { fechaHora: new Date(this.edicion.fechaHora).toISOString() }),
        ...this.ubicacionNueva,
      })
      .subscribe({
        next: (res) => this.mostrarGuardado(res),
        error: (err) => this.mostrarError(err)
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

      this.marker = this.L.marker([lat, lng]).addTo(this.map);
      this.map.on('click', ({ latlng }: any) => {
        if (!this.isEditing || !this.puedeEditar) return;
        if (!dentroDelCercado(latlng.lat, latlng.lng)) {
          this.avisos.error('La ubicación debe estar dentro del Cercado de Ica.');
          return;
        }
        this.ubicacionNueva = { latitud: latlng.lat, longitud: latlng.lng };
        this.marker.setLatLng(latlng);
      });
      this.map.invalidateSize();
    }, 250);
  }
}