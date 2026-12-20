import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.getToken();

  if (!token || req.url.endsWith('/auth/login')) return next(req);

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        // Sesión expirada o usuario dado de baja: se vuelve al login
        auth.logout();
        router.navigate(['/login']);
      } else if (error.status === 403) {
        // Los permisos cambiaron: se actualizan el menú y los botones
        auth.refrescarPerfil().subscribe({ error: () => {} });
      }
      return throwError(() => error);
    })
  );
};
