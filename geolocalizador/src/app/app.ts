import { Component, afterNextRender, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AvisosComponent } from './components/avisos/avisos';
import { AuthService } from './services/auth';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [AvisosComponent, RouterOutlet],
  templateUrl: './app.html'
})
export class App {
  private authService = inject(AuthService);

  constructor() {
    // Al abrir la aplicación se verifica la sesión y se actualizan los permisos
    afterNextRender(() => {
      if (this.authService.isLoggedIn()) {
        this.authService.refrescarPerfil().subscribe({ error: () => {} });
      }
    });
  }
}
