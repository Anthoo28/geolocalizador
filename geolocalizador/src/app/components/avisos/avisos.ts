import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { AvisosService } from '../../services/avisos';

@Component({
  selector: 'app-avisos',
  templateUrl: './avisos.html',
})
export class AvisosComponent {
  readonly avisos = inject(AvisosService);
  private dialogo = viewChild<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    // showModal bloquea el resto de la página, retiene el foco y permite cerrar con Esc
    effect(() => {
      const dialogo = this.dialogo()?.nativeElement;
      if (dialogo && !dialogo.open) dialogo.showModal();
    });
  }
}
