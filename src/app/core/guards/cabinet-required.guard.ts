import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { map, take } from 'rxjs/operators';
import { CabinetService } from '../services';

/**
 * Bloque l'acces aux routes (ex. patients) si le praticien n'a aucun cabinet avec adresse (lat/lng).
 * Redirige vers /cabinet dans ce cas.
 * Optionnel : a activer sur les routes concernees (ex. canActivate: [authGuard, cabinetRequiredGuard]).
 */
export const cabinetRequiredGuard: CanActivateFn = () => {
  const cabinetService = inject(CabinetService);
  const router = inject(Router);
  return cabinetService.getAll().pipe(
    take(1),
    map((cabinets) => {
      const hasCabinetWithAddress = cabinets.some(
        (c) => c.latitude != null && c.longitude != null,
      );
      if (hasCabinetWithAddress) return true;
      return router.createUrlTree(['/cabinet'], {
        queryParams: { from: 'patients' },
      });
    }),
  );
};
