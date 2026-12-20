import { Component, inject, ChangeDetectorRef } from '@angular/core'; // <--- 1. Importar ChangeDetectorRef
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth';
import { AvisosService } from '../services/avisos';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cd = inject(ChangeDetectorRef); // <--- 2. Inyectarlo aquí

  showPassword = false;
  isLoading = false;
  
  private avisos = inject(AvisosService);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  onLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.avisos.cerrar();

    const credentials = {
      email: this.loginForm.value.email!,
      password: this.loginForm.value.password!
    };

    this.authService.login(credentials).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        this.avisos.exito(res.mensaje);
        this.router.navigate([this.authService.rutaInicial()]);
      },
      error: (err) => {
        this.isLoading = false; // <--- Desactiva el "Iniciando sesión..." al instante
        // Sin respuesta o error del servidor: no es un problema de credenciales
        this.avisos.errorDe(err, 'El servicio no está disponible. Inténtalo nuevamente en unos minutos.');
        this.cd.detectChanges();
      }
    });
  }
}