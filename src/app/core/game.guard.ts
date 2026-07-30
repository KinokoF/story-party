import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { GameStore } from './game-store';

/** Le route di gioco senza una sessione attiva reindirizzano alla home. */
export const gameGuard: CanActivateFn = () => {
  const store = inject(GameStore);
  const router = inject(Router);
  return store.status() === 'connected' ? true : router.createUrlTree(['/']);
};
