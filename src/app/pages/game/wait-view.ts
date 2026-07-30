import { Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoPipe } from '@jsverse/transloco';

import { GameStore } from '../../core/game-store';
import { TimerComponent } from '../../ui/timer';

/** Schermata Attesa: mostrata a chi ha già inviato, finché il round non termina. */
@Component({
  selector: 'sp-wait',
  imports: [MatIconModule, TimerComponent, TranslocoPipe],
  templateUrl: './wait-view.html',
})
export class WaitView {
  protected readonly store = inject(GameStore);

  protected readonly submittedPlayers = computed(() => {
    const room = this.store.room();
    if (!room) {
      return [];
    }
    return room.players.filter(p => room.submitted.includes(p.id));
  });

  protected readonly pendingPlayers = computed(() => {
    const room = this.store.room();
    if (!room) {
      return [];
    }
    return room.players.filter(p => !room.submitted.includes(p.id));
  });
}
