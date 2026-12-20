import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Permiso } from '../models/permiso';
import { AuthService } from '../services/auth';

// Usar después de authGuard. Si falta el permiso, lleva a una pantalla permitida (RNF-05).
export const permisoGuard = (permiso: Permiso): CanActivateFn => () => {
  // En el servidor no hay sesión; la comprobación se hace en el navegador (igual que authGuard)
  if (typeof window === 'undefined') return true;

  const auth = inject(AuthService);
  const router = inject(Router);
  const comprobar = () => auth.tienePermiso(permiso) || router.createUrlTree([auth.rutaInicial()]);

  // Sesiones iniciadas antes de que existieran los permisos: se piden una vez
  if (!auth.usuario()?.permisos) {
    return auth.refrescarPerfil().pipe(
      map(comprobar),
      catchError(() => of(router.createUrlTree(['/login'])))
    );
  }

  return comprobar();
};
