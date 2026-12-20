import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // --- CATÁLOGOS ---
  obtenerSectores(): Observable<any> {
    return this.http.get(`${this.apiUrl}/catalogos/sectores`); //[cite: 6]
  }

  obtenerComisarias(): Observable<any> {
    return this.http.get(`${this.apiUrl}/catalogos/comisarias`); //[cite: 6]
  }

  // Crea el registro si no se indica id
  guardarSector(datos: { nombre: string }, id?: string): Observable<any> {
    return this.guardarCatalogo('sectores', datos, id);
  }

  eliminarSector(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/catalogos/sectores/${id}`);
  }

  guardarComisaria(datos: { nombre: string; sector: string }, id?: string): Observable<any> {
    return this.guardarCatalogo('comisarias', datos, id);
  }

  eliminarComisaria(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/catalogos/comisarias/${id}`);
  }

  private guardarCatalogo(catalogo: string, datos: object, id?: string): Observable<any> {
    const url = `${this.apiUrl}/catalogos/${catalogo}`;
    return id ? this.http.put(`${url}/${id}`, datos) : this.http.post(url, datos);
  }

  // --- INCIDENCIAS ---
  registrarIncidencia(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/incidencias`, data); //[cite: 6]
  }

  actualizarEstadoIncidencia(id: string, data: any): Observable<any> {
    return this.http.patch(`${this.apiUrl}/incidencias/${id}/estado`, data); //[cite: 6]
  }

  obtenerDetalleIncidencia(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/incidencias/${id}`); //[cite: 6]
  }

  actualizarIncidencia(id: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/incidencias/${id}`, data); //[cite: 6]
  }

  buscarIncidenciasCercanas(lat: number, lng: number, radioMetros: number = 3000): Observable<any> {
    const params = new HttpParams()
      .set('lat', lat.toString())
      .set('lng', lng.toString())
      .set('radioMetros', radioMetros.toString());
    return this.http.get(`${this.apiUrl}/incidencias/cercanas`, { params }); //[cite: 6]
  }

  descargarEvidencia(id: string, archivo: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/incidencias/${id}/evidencias/${archivo}`, { responseType: 'blob' });
  }

  agregarEvidencias(id: string, archivos: File[]): Observable<any> {
    const datos = new FormData();
    archivos.forEach((archivo) => datos.append('evidencias', archivo));
    return this.http.post(`${this.apiUrl}/incidencias/${id}/evidencias`, datos);
  }

  quitarEvidencia(id: string, archivo: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/incidencias/${id}/evidencias/${archivo}`);
  }

  // Operadores a los que se puede asignar una incidencia
  obtenerResponsables(): Observable<any> {
    return this.http.get(`${this.apiUrl}/incidencias/responsables`);
  }

  // --- REPORTES ---
  obtenerIncidenciasReporte(filtros: Record<string, string>): Observable<any> {
    return this.http.get(`${this.apiUrl}/reportes/incidencias`, { params: filtros });
  }

  // --- DASHBOARD / MÉTRICAS ---
  obtenerMetricas(): Observable<any> {
    return this.http.get(`${this.apiUrl}/dashboard/metricas`); //[cite: 6]
  }

  // --- USUARIOS ---
  obtenerRoles(): Observable<any> {
    return this.http.get(`${this.apiUrl}/roles`);
  }

  actualizarPermisos(rol: string, permisos: string[]): Observable<any> {
    return this.http.put(`${this.apiUrl}/roles/${rol}`, { permisos });
  }

  obtenerUsuarios(): Observable<any> {
    return this.http.get(`${this.apiUrl}/usuarios`);
  }

  actualizarUsuario(id: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/usuarios/${id}`, data);
  }

  cambiarEstadoUsuario(id: string, estado: boolean): Observable<any> {
    return this.http.patch(`${this.apiUrl}/usuarios/${id}/estado`, { estado });
  }

  crearUsuario(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/usuarios`, data); //[cite: 6]
  }
}