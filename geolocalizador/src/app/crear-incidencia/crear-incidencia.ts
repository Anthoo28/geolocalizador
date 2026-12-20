import { Component, NgZone, ChangeDetectorRef, afterNextRender, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { ApiService } from '../api.service';
import { TIPOS_DELITO } from '../models/tipo-delito';
import { ESTADOS } from '../models/estado';
import { CENTRO_ICA, RADIO_KM, dentroDelCercado } from '../utils/cobertura';
import { TIPOS_EVIDENCIA, errorDeEvidencias } from '../utils/evidencias';
import { HeaderComponent } from '../components/header/header';


@Component({
  selector: 'app-nueva-incidencia',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, HeaderComponent],
  templateUrl: './crear-incidencia.html',
  styleUrl: './crear-incidencia.css',
})
export class NuevaIncidenciaComponent {

  tabActiva: string = 'general';

  incidencia = {
    titulo: '',
    tipoDelito: 'ROBO',
    descripcion: '',
    fechaHora: '', 
    prioridad: 'ALTA',
    direccion: '',
    referencia: '',
    sector: '',      // ID del sector seleccionado
    comisaria: '',   // ID de la comisaría seleccionada
    estado: 'REGISTRADA',
    // Sin valor hasta que se elige un punto en el mapa
    latitud: null as number | null,
    longitud: null as number | null
  };

  readonly tiposDelito = TIPOS_DELITO;
  readonly estados = ESTADOS;
  readonly tiposEvidencia = TIPOS_EVIDENCIA.join(',');
  evidencias: File[] = [];
  guardando = false;
  sectores: any[] = [];
  comisarias: any[] = [];

  // Variables para el control del Toast / Popup flotante elegante
  toastMessage = '';
  toastType: 'success' | 'error' = 'error';
  private toastTimeout: any;

  private map: any;
  private marker: any;
  private L: any;

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private apiService: ApiService,
    private router: Router,
    private zone: NgZone,
    private cdr: ChangeDetectorRef
  ) { 
    this.incidencia.fechaHora = this.obtenerFechaHoraActual();

    afterNextRender(() => {
      this.cargarCatalogos();
    });
  }

  private obtenerFechaHoraActual(): string {
    const ahora = new Date();
    const anio = ahora.getFullYear();
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    const dia = String(ahora.getDate()).padStart(2, '0');
    const hora = String(ahora.getHours()).padStart(2, '0');
    const minutos = String(ahora.getMinutes()).padStart(2, '0');
    return `${anio}-${mes}-${dia}T${hora}:${minutos}`;
  }

  showToast(message: string, type: 'success' | 'error' = 'error', duration: number = 4000): void {
    this.zone.run(() => {
      this.toastMessage = message;
      this.toastType = type;

      if (this.toastTimeout) clearTimeout(this.toastTimeout);

      this.toastTimeout = setTimeout(() => {
        this.toastMessage = '';
        this.cdr.detectChanges();
      }, duration);

      this.cdr.detectChanges();
    });
  }

  cargarCatalogos(): void {
    this.apiService.obtenerSectores().subscribe({
      next: (response: any) => {
        this.zone.run(() => {
          if (Array.isArray(response)) {
            this.sectores = response;
          } else if (response && Array.isArray(response.data)) {
            this.sectores = response.data;
          } else {
            this.sectores = [];
          }
          this.cdr.detectChanges();
        });
      },
      error: (err: any) => console.error('Error al cargar sectores:', err)
    });

    this.apiService.obtenerComisarias().subscribe({
      next: (response: any) => {
        this.zone.run(() => {
          if (Array.isArray(response)) {
            this.comisarias = response;
          } else if (response && Array.isArray(response.data)) {
            this.comisarias = response.data;
          } else {
            this.comisarias = [];
          }
          this.cdr.detectChanges();
        });
      },
      error: (err: any) => console.error('Error al cargar comisarías:', err)
    });

    if (isPlatformBrowser(this.platformId)) {
      this.initLeafletMap();
    }
  }

  private async initLeafletMap(): Promise<void> {
    const leafletModule = await import('leaflet');
    this.L = leafletModule.default || leafletModule;
    this.initMiniMap();
  }

  private initMiniMap(): void {
    delete (this.L.Icon.Default.prototype as any)._getIconUrl;
    this.L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });

    setTimeout(() => {
      this.map = this.L.map('mini-map', {
        zoomControl: true,
        maxBounds: [
          [-14.0950, -75.7550], // Límite Suroeste de Ica
          [-14.0400, -75.7000]  // Límite Noreste de Ica
        ],
        maxBoundsViscosity: 1.0,
        minZoom: 14,
        maxZoom: 18
      }).setView(CENTRO_ICA, 15.5);

      this.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
      }).addTo(this.map);

      // 🟢 MÁSCARA CIRCULAR (Igual al mapa de navegación principal)
      const numPuntos = 48; 
      const huecoCircular: [number, number][] = [];

      for (let i = 0; i < numPuntos; i++) {
        const angulo = (i * 2 * Math.PI) / numPuntos;
        const latOffset = (RADIO_KM / 111) * Math.cos(angulo);
        const lngOffset = (RADIO_KM / (111 * Math.cos(CENTRO_ICA[0] * Math.PI / 180))) * Math.sin(angulo);
        huecoCircular.push([CENTRO_ICA[0] + latOffset, CENTRO_ICA[1] + lngOffset]);
      }

      const mundoExterior: [number, number][] = [
        [-90, -180],
        [-90, 180],
        [90, 180],
        [90, -180]
      ];

      this.L.polygon([mundoExterior, huecoCircular], {
        color: 'transparent',
        fillColor: '#0f172a', 
        fillOpacity: 0.65,    
        weight: 0,
        interactive: false
      }).addTo(this.map);

      this.map.on('click', (event: any) => {
        if (dentroDelCercado(event.latlng.lat, event.latlng.lng)) {
          this.fijarUbicacion(event.latlng.lat, event.latlng.lng);
        } else {
          this.showToast('Ubicación fuera del área de cobertura. Seleccione un punto dentro del círculo.', 'error');
        }
      });

      this.map.invalidateSize();
    }, 150);
  }

  // Coloca el marcador (o lo mueve) y toma sus coordenadas
  private fijarUbicacion(lat: number, lng: number): void {
    if (!this.marker) {
      this.marker = this.L.marker([lat, lng], { draggable: true }).addTo(this.map);
      this.marker.on('dragend', () => {
        const posicion = this.marker.getLatLng();
        if (dentroDelCercado(posicion.lat, posicion.lng)) {
          this.actualizarCoordenadas(posicion.lat, posicion.lng);
        } else {
          this.showToast('Solo se pueden registrar incidencias dentro del Cercado de Ica.', 'error');
          this.marker.setLatLng([this.incidencia.latitud, this.incidencia.longitud]);
        }
      });
    } else {
      this.marker.setLatLng([lat, lng]);
    }
    this.actualizarCoordenadas(lat, lng);
  }

  private actualizarCoordenadas(lat: number, lng: number): void {
    this.zone.run(() => {
      this.incidencia.latitud = Number(lat.toFixed(6));
      this.incidencia.longitud = Number(lng.toFixed(6));
      this.cdr.detectChanges();
    });
  }

  buscarDireccion(query: string): void {
    if (!query || query.trim() === '') return;
    
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Ica, Peru')}`;

    fetch(url)
      .then(response => response.json())
      .then(data => {
        this.zone.run(() => {
          if (data && data.length > 0) {
            const lat = parseFloat(data[0].lat);
            const lon = parseFloat(data[0].lon);

            if (dentroDelCercado(lat, lon)) {
              if (this.map) {
                this.map.setView([lat, lon], 17);
                this.fijarUbicacion(lat, lon);
              }
              this.incidencia.direccion = data[0].display_name;
            } else {
              this.showToast('La dirección encontrada está fuera de la jurisdicción permitida (Cercado de Ica).', 'error');
            }
          } else {
            this.showToast('No se encontró la dirección especificada.', 'error');
          }
          this.cdr.detectChanges();
        });
      })
      .catch(err => {
        console.error('Error en la búsqueda de dirección:', err);
      });
  }

  agregarEvidencias(input: HTMLInputElement): void {
    const archivos = Array.from(input.files ?? []);
    input.value = ''; // Permite volver a elegir el mismo archivo

    const error = errorDeEvidencias(archivos, this.evidencias.length);
    if (error) {
      this.showToast(error, 'error');
      return;
    }
    this.evidencias.push(...archivos);
  }

  quitarEvidencia(indice: number): void {
    this.evidencias.splice(indice, 1);
  }

  private errorDeValidacion(): string | null {
    const { titulo, descripcion, fechaHora, sector, comisaria, latitud, longitud } = this.incidencia;
    const faltantes = [
      !titulo.trim() && 'título',
      !descripcion.trim() && 'descripción',
      !fechaHora && 'fecha y hora',
      !sector && 'sector',
      !comisaria && 'comisaría',
    ].filter(Boolean);

    if (faltantes.length) return `Completa los campos obligatorios: ${faltantes.join(', ')}.`;
    if (new Date(fechaHora) > new Date()) return 'La fecha y hora del incidente no pueden ser futuras.';
    if (latitud === null || longitud === null) return 'Selecciona la ubicación en el mapa.';
    return null;
  }

  guardarIncidencia(): void {
    if (this.guardando) return;

    const error = this.errorDeValidacion();
    if (error) {
      this.showToast(error, 'error');
      return;
    }

    const datos = new FormData();
    const campos = { ...this.incidencia, fechaHora: new Date(this.incidencia.fechaHora).toISOString() };
    Object.entries(campos).forEach(([campo, valor]) => datos.append(campo, String(valor)));
    this.evidencias.forEach((archivo) => datos.append('evidencias', archivo));

    // Se mantiene en true tras el éxito para que otro clic no genere una segunda incidencia
    this.guardando = true;
    this.apiService.registrarIncidencia(datos).subscribe({
      next: () => {
        this.showToast('¡Incidencia registrada correctamente!', 'success', 2000);
        setTimeout(() => this.router.navigate(['/incidencias']), 1200);
      },
      error: (err: any) => {
        // Los datos ingresados se conservan para poder reintentar
        this.guardando = false;
        this.showToast(err.error?.mensaje || 'No se pudo registrar la incidencia. Tus datos se conservan; inténtalo nuevamente.', 'error');
      }
    });
  }
}
