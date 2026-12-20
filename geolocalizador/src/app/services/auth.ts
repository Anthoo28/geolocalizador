import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { Permiso } from '../models/permiso';
import { Rol } from '../models/rol';
import { environment } from '../../environments/environment';

export interface Usuario {
  id: string;
  nombre: string;
  apellido: string;
  email: string;
  rol: Rol;
  permisos: Permiso[];
}

export interface AuthResponse {
  mensaje: string;
  token: string;
  usuario: Usuario;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/auth`;

  private readonly _usuario = signal<Usuario | null>(this.leerUsuario());
  readonly usuario = this._usuario.asReadonly();

  login(credentials: LoginCredentials): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap((res) => {
        localStorage.setItem('token', res.token);
        this.guardarUsuario(res.usuario);
      })
    );
  }

  // Trae los permisos vigentes: el administrador pudo cambiarlos con la sesión abierta
  refrescarPerfil(): Observable<Usuario> {
    return this.http.get<{ data: Usuario }>(`${this.apiUrl}/perfil`).pipe(
      map((res) => res.data),
      tap((usuario) => this.guardarUsuario(usuario))
    );
  }

  // El backend cierra las demás sesiones y devuelve un token nuevo para esta
  cambiarPassword(actual: string, nueva: string): Observable<string> {
    return this.http
      .patch<{ mensaje: string; token: string }>(`${this.apiUrl}/password`, { actual, nueva })
      .pipe(
        tap((res) => localStorage.setItem('token', res.token)),
        map((res) => res.mensaje)
      );
  }

  tienePermiso(permiso: Permiso): boolean {
    return !!this._usuario()?.permisos?.includes(permiso);
  }

  // Primera pantalla que el usuario puede abrir
  rutaInicial(): string {
    if (this.tienePermiso('dashboard.ver')) return '/dashboard';
    if (this.tienePermiso('incidencias.consultar')) return '/incidencias';
    return '/configuracion';
  }

  getToken(): string | null {
    return typeof window === 'undefined' ? null : localStorage.getItem('token');
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    this._usuario.set(null);
  }

  private guardarUsuario(usuario: Usuario): void {
    localStorage.setItem('usuario', JSON.stringify(usuario));
    this._usuario.set(usuario);
  }

  private leerUsuario(): Usuario | null {
    if (typeof window === 'undefined') return null;
    try {
      return JSON.parse(localStorage.getItem('usuario') ?? 'null');
    } catch {
      return null;
    }
  }
}
