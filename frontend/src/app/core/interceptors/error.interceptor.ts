import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../services/auth.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const snack = inject(MatSnackBar);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401) {
        auth.logout();
      } else if (err.status >= 500) {
        snack.open('Error del servidor. Intentá de nuevo.', 'Cerrar', {
          duration: 4000,
          panelClass: ['snack-error'],
        });
      } else if (err.status >= 400 && err.status < 500) {
        const message = err.error?.message ?? 'Solicitud inválida';
        snack.open(message, 'Cerrar', { duration: 4000, panelClass: ['snack-error'] });
      }
      return throwError(() => err);
    }),
  );
};
