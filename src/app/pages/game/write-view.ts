import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { TranslocoPipe } from '@jsverse/transloco';

import { nicknameOf } from '../../core/export';
import { GameStore } from '../../core/game-store';
import { SessionService } from '../../core/session.service';
import { TimerComponent } from '../../ui/timer';

/** Schermata Paragrafo: scrittura del proprio paragrafo. */
@Component({
  selector: 'sp-write',
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    TimerComponent,
    TranslocoPipe,
  ],
  templateUrl: './write-view.html',
})
export class WriteView {
  protected readonly store = inject(GameStore);
  protected readonly session = inject(SessionService);

  protected readonly text = signal('');

  protected readonly minChars = computed(() => this.store.params()?.minChars ?? 0);
  protected readonly maxChars = computed(() => this.store.params()?.maxChars ?? 200);

  /** Nickname di chi ha iniziato la storia assegnata (per il titolo localizzato). */
  protected readonly starterName = computed(() => {
    const story = this.store.myStory();
    return story ? nicknameOf(this.store.players(), story.starterId) : '';
  });

  /** Gli ultimi k paragrafi della storia assegnata (parametro «visibili»). */
  protected readonly visibleParagraphs = computed(() => {
    const story = this.store.myStory();
    const params = this.store.params();
    if (!story || !params) {
      return [];
    }
    if (params.visibleParagraphs === 'all') {
      return story.paragraphs;
    }
    if (params.visibleParagraphs === 0) {
      return [];
    }
    return story.paragraphs.slice(-params.visibleParagraphs);
  });

  protected readonly storyIsEmpty = computed(
    () => (this.store.myStory()?.paragraphs.length ?? 0) === 0,
  );

  /** Il conteggio segue ciò che l'host salverà davvero (testo trimmato). */
  protected readonly canSend = computed(() => this.text().trim().length >= this.minChars());

  private readonly round = computed(() => this.store.room()?.round);

  protected readonly sendingEmpty = computed(
    () => this.minChars() === 0 && this.text().trim().length === 0,
  );

  constructor() {
    // La bozza non deve sopravvivere al round per cui è stata scritta:
    // se l'host chiude il round mentre questa vista resta montata,
    // il campo va azzerato per la nuova storia assegnata.
    effect(() => {
      this.round();
      this.text.set('');
    });
    // Allo scadere del countdown locale il testo presente viene auto-inviato,
    // anche se sotto il minimo di caratteri.
    effect(onCleanup => {
      const deadline = this.store.localDeadline();
      if (deadline == null) {
        return;
      }
      const delay = Math.max(0, deadline - Date.now());
      const handle = setTimeout(() => this.autoSubmit(), delay);
      onCleanup(() => clearTimeout(handle));
    });
  }

  protected send(): void {
    if (!this.canSend()) {
      return;
    }
    this.session.submitParagraph(this.text());
  }

  private autoSubmit(): void {
    if (this.store.hasSubmitted() || this.session.submitPending()) {
      return;
    }
    this.session.submitParagraph(this.text());
  }
}
