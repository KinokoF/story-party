import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoPipe } from '@jsverse/transloco';

import { nicknameOf } from '../../core/export';
import { GameStore } from '../../core/game-store';
import { SessionService } from '../../core/session.service';

/** Schermata Storia: lettura sincronizzata, rivelata paragrafo per paragrafo. */
@Component({
  selector: 'sp-story',
  imports: [MatButtonModule, MatIconModule, TranslocoPipe],
  templateUrl: './story-view.html',
})
export class StoryView {
  protected readonly store = inject(GameStore);
  protected readonly session = inject(SessionService);

  protected readonly reading = computed(() => this.store.room()?.reading ?? null);

  /** Nickname di chi ha iniziato la storia in lettura (per il titolo localizzato). */
  protected readonly starterName = computed(() => {
    const story = this.store.readingStory();
    return story ? nicknameOf(this.store.players(), story.starterId) : '';
  });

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

  protected readonly buttonKey = computed(() => {
    const reading = this.reading();
    const story = this.store.readingStory();
    if (!reading || !story) {
      return 'story.nextStory';
    }
    if (reading.revealed < story.paragraphs.length) {
      return 'story.nextParagraph';
    }
    return reading.pos + 1 < reading.order.length ? 'story.nextStory' : 'story.goRecap';
  });

  protected authorOf(authorId: string): string {
    return nicknameOf(this.store.players(), authorId);
  }
}
