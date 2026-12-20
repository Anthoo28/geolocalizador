import { Injectable, signal } from '@angular/core';

export interface Aviso {
  texto: string;
  error: boolean;
}

export interface Confirmacion {
  titulo: string;
  texto: string;
  accion: string; // Texto del botón que confirma
}

// Avisos y confirmaciones de toda la aplicación. Los muestra AvisosComponent.
@Injectable({ providedIn: 'root' })
export class AvisosService {
  private temporizador?: ReturnType<typeof setTimeout>;
  private responder?: (aceptado: boolean) => void;

  private readonly _aviso = signal<Aviso | null>(null);
  private readonly _confirmacion = signal<Confirmacion | null>(null);
  readonly aviso = this._aviso.asReadonly();
  readonly confirmacion = this._confirmacion.asReadonly();

  exito(texto: string): void {
    this.mostrar({ texto, error: false }, 4000);
  }

  error(texto: string): void {
    this.mostrar({ texto, error: true }, 7000);
  }

  // Usa el mensaje del servidor si lo hay
  errorDe(err: any, porDefecto = 'No se pudo completar la operación. Inténtalo nuevamente.'): void {
    this.error(err?.error?.mensaje || porDefecto);
  }

  cerrar(): void {
    clearTimeout(this.temporizador);
    this._aviso.set(null);
  }

  confirmar(datos: Confirmacion): Promise<boolean> {
    this.resolver(false);
    this._confirmacion.set(datos);
    return new Promise((resolve) => (this.responder = resolve));
  }

  resolver(aceptado: boolean): void {
    this._confirmacion.set(null);
    this.responder?.(aceptado);
    this.responder = undefined;
  }

  private mostrar(aviso: Aviso, duracion: number): void {
    clearTimeout(this.temporizador);
    this._aviso.set(aviso);
    this.temporizador = setTimeout(() => this._aviso.set(null), duracion);
  }
}
