import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { GameStore } from '../../core/game-store';
import { MAX_PLAYERS, MIN_PLAYERS, PARAM_LIMITS } from '../../core/models';
import { SessionService } from '../../core/session.service';

/** Schermata Lobby: parametri (host), elenco giocatori, link di invito. */
@Component({
  selector: 'sp-lobby',
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    TranslocoPipe,
  ],
  templateUrl: './lobby-view.html',
})
export class LobbyView {
  protected readonly store = inject(GameStore);
  protected readonly session = inject(SessionService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  protected readonly limits = PARAM_LIMITS;
  protected readonly minPlayers = MIN_PLAYERS;
  protected readonly maxPlayers = MAX_PLAYERS;

  protected readonly allVisible = computed(() => this.store.params()?.visibleParagraphs === 'all');
  protected readonly visibleCount = computed(() => {
    const value = this.store.params()?.visibleParagraphs;
    return value === 'all' || value == null ? null : value;
  });
  protected readonly canStart = computed(() => this.store.players().length >= MIN_PLAYERS);

  protected copyLink(): void {
    void navigator.clipboard.writeText(this.session.inviteLink).then(() =>
      this.snackBar.open(this.transloco.translate('lobby.linkCopied'), undefined, {
        duration: 3000,
      }),
    );
  }

  // I setter risincronizzano l'input col valore clampato dal motore: se il
  // clamp restituisce il valore già presente nello stato, il binding [value]
  // non riscriverebbe il DOM e l'input resterebbe desincronizzato.
  protected setRounds(input: HTMLInputElement): void {
    this.session.updateParams({ rounds: Number(input.value) });
    input.value = String(this.store.params()?.rounds ?? '');
  }

  protected setMinChars(input: HTMLInputElement): void {
    this.session.updateParams({ minChars: Number(input.value) });
    input.value = String(this.store.params()?.minChars ?? '');
  }

  protected setMaxChars(input: HTMLInputElement): void {
    this.session.updateParams({ maxChars: Number(input.value) });
    input.value = String(this.store.params()?.maxChars ?? '');
  }

  protected setVisibleParagraphs(input: HTMLInputElement): void {
    this.session.updateParams({ visibleParagraphs: Number(input.value) });
    input.value = String(this.visibleCount() ?? '');
  }

  protected toggleAllVisible(checked: boolean): void {
    this.session.updateParams({ visibleParagraphs: checked ? 'all' : 2 });
  }

  protected setTurnSeconds(input: HTMLInputElement): void {
    this.session.updateParams({ turnSeconds: Number(input.value) });
    input.value = String(this.store.params()?.turnSeconds ?? '');
  }
}
