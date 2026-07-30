import { Routes } from '@angular/router';

import { gameGuard } from './core/game.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/home/home.page').then(m => m.HomePage) },
  {
    path: 'join/:roomId',
    loadComponent: () => import('./pages/join/join.page').then(m => m.JoinPage),
  },
  {
    path: 'game',
    canActivate: [gameGuard],
    loadComponent: () => import('./pages/game/game.page').then(m => m.GamePage),
  },
  { path: '**', redirectTo: '' },
];
