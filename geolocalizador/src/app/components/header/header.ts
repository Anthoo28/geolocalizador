import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class HeaderComponent {
  private router = inject(Router);
  private authService = inject(AuthService);

  readonly usuarioSesion = this.authService.usuario;
  isDropdownOpen: boolean = false;

  // Alterna el menú desplegable del perfil
  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  cerrarSesion(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
