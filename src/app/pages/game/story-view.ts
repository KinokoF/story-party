import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { nicknameOf } from '../../core/export';
import { GameStore } from '../../core/game-store';
import { SessionService } from '../../core/session.service';

/** Schermata Storia: lettura sincronizzata, rivelata paragrafo per paragrafo. */
@Component({
  selector: 'sp-story',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './story-view.html',
})
export class StoryView {
  protected readonly store = inject(GameStore);
  protected readonly session = inject(SessionService);

  protected readonly reading = computed(() => this.store.room()?.reading ?? null);

  protected readonly revealedParagraphs = computed(() => {
    const reading = this.reading();
    const story = this.store.readingStory();
    if (!reading || !story) {
      return [];
    }
    return story.paragraphs.slice(0, reading.revealed);
  });

  protected readonly storyIsEmpty = computed(
    () => (this.store.readingStory()?.paragraphs.length ?? 0) === 0,
  );

  protected readonly storyNumber = computed(() => (this.reading()?.pos ?? 0) + 1);
  protected readonly storyCount = computed(() => this.reading()?.order.length ?? 0);

  protected readonly buttonLabel = computed(() => {
    const reading = this.reading();
    const story = this.store.readingStory();
    if (!reading || !story) {
      return '';
    }
    if (reading.revealed < story.paragraphs.length) {
      return 'Prossimo paragrafo';
    }
    return reading.pos + 1 < reading.order.length ? 'Prossima storia' : 'Vai al riepilogo';
  });

  protected authorOf(authorId: string): string {
    return nicknameOf(this.store.players(), authorId);
  }
}
