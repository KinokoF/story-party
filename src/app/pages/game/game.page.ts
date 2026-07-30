import { Component, effect, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';

import { GameStore } from '../../core/game-store';
import { SessionService } from '../../core/session.service';
import { LobbyView } from './lobby-view';
import { RecapView } from './recap-view';
import { StoryView } from './story-view';
import { WaitView } from './wait-view';
import { WriteView } from './write-view';

/** Contenitore della partita: mostra la vista corrispondente alla fase. */
@Component({
  selector: 'sp-game',
  imports: [LobbyView, RecapView, StoryView, WaitView, WriteView],
  template: `
    @switch (store.phase()) {
      @case ('lobby') {
        <sp-lobby />
      }
      @case ('writing') {
        @if (store.hasSubmitted() || session.submitPending()) {
          <sp-wait />
        } @else {
          <sp-write />
        }
      }
      @case ('reading') {
        <sp-story />
      }
      @case ('recap') {
        <sp-recap />
      }
    }
  `,
})
export class GamePage {
  protected readonly store = inject(GameStore);
  protected readonly session = inject(SessionService);

  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  constructor() {
    // Partita terminata (caduta dell'host o della connessione):
    // avviso e ritorno alla Schermata Host.
    effect(() => {
      if (this.store.status() === 'ended') {
        const message = this.store.endMessage() ?? 'La partita è terminata';
        this.session.leave();
        void this.router.navigateByUrl('/');
        this.snackBar.open(message, 'OK', { duration: 8000 });
      }
    });
  }
}
