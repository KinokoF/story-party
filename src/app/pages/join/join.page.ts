import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { LanguageService } from '../../core/language.service';
import { MAX_PLAYERS, NICKNAME_MAX_LENGTH } from '../../core/models';
import type { JoinError } from '../../core/models';
import { randomNickname } from '../../core/nickname';
import { isValidRoomId } from '../../core/room-id';
import { SessionService } from '../../core/session.service';

const ERROR_UI: Record<JoinError, { icon: string; key: string }> = {
  'not-found': { icon: 'search_off', key: 'notFound' },
  started: { icon: 'sports_score', key: 'started' },
  full: { icon: 'group_off', key: 'full' },
  connect: { icon: 'wifi_off', key: 'connect' },
};

/** Schermata Invito: raggiunta tramite il link di invito. */
@Component({
  selector: 'sp-join',
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    RouterLink,
    TranslocoPipe,
  ],
  templateUrl: './join.page.html',
})
export class JoinPage {
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly lang = inject(LanguageService);

  protected readonly nickname = signal(randomNickname(this.lang.current()));
  protected readonly nicknameMaxLength = NICKNAME_MAX_LENGTH;
  protected readonly maxPlayers = MAX_PLAYERS;
  protected readonly busy = signal(false);
  protected readonly error = signal<JoinError | null>(null);
  protected readonly errorUi = computed(() => {
    const error = this.error();
    return error == null ? null : ERROR_UI[error];
  });

  private readonly roomId: string | null;

  constructor() {
    this.session.leave();
    const roomId = inject(ActivatedRoute).snapshot.paramMap.get('roomId');
    this.roomId = isValidRoomId(roomId) ? roomId : null;
    if (this.roomId == null) {
      this.error.set('not-found');
    }
  }

  protected async join(): Promise<void> {
    const nickname = this.nickname().trim();
    if (this.busy() || this.roomId == null || !nickname) {
      return;
    }
    this.busy.set(true);
    try {
      await this.session.joinGame(this.roomId, nickname);
      await this.router.navigateByUrl('/game');
    } catch (reason) {
      this.error.set(this.toJoinError(reason));
    } finally {
      this.busy.set(false);
    }
  }

  private toJoinError(reason: unknown): JoinError {
    return reason === 'not-found' || reason === 'started' || reason === 'full'
      ? reason
      : 'connect';
  }
}
