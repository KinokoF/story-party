import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { NICKNAME_MAX_LENGTH } from '../../core/models';
import type { JoinError } from '../../core/models';
import { randomNickname } from '../../core/nickname';
import { isValidRoomId } from '../../core/room-id';
import { SessionService } from '../../core/session.service';

interface ErrorInfo {
  icon: string;
  title: string;
  detail: string;
}

const ERROR_INFO: Record<JoinError, ErrorInfo> = {
  'not-found': {
    icon: 'search_off',
    title: 'Partita non trovata',
    detail: "Nessuna risposta dall'host: controlla il link o chiedi un nuovo invito.",
  },
  started: {
    icon: 'sports_score',
    title: 'Partita già iniziata',
    detail: 'Questa partita è già in corso: non è più possibile entrare.',
  },
  full: {
    icon: 'group_off',
    title: 'Partita piena',
    detail: 'La lobby ha già raggiunto i 16 giocatori.',
  },
  connect: {
    icon: 'wifi_off',
    title: 'Impossibile connettersi',
    detail: "La connessione con l'host non si è stabilita: la tua rete potrebbe bloccare WebRTC.",
  },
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
  ],
  templateUrl: './join.page.html',
})
export class JoinPage {
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  protected readonly nickname = signal(randomNickname());
  protected readonly nicknameMaxLength = NICKNAME_MAX_LENGTH;
  protected readonly busy = signal(false);
  protected readonly error = signal<JoinError | null>(null);
  protected readonly errorInfo = computed(() => {
    const error = this.error();
    return error == null ? null : ERROR_INFO[error];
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
