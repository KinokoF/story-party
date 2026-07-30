import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { exportAllZip, exportStoryTxt, nicknameOf } from '../../core/export';
import { GameStore } from '../../core/game-store';
import type { Story } from '../../core/models';
import { SessionService } from '../../core/session.service';

/** Schermata Riepilogo: rilettura ed esportazione delle storie. */
@Component({
  selector: 'sp-recap',
  imports: [MatButtonModule, MatIconModule, TranslocoPipe],
  templateUrl: './recap-view.html',
})
export class RecapView {
  protected readonly store = inject(GameStore);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  protected readonly stories = this.store.orderedStories;
  protected readonly selectedIndex = signal(0);
  protected readonly selected = computed(() => this.stories()[this.selectedIndex()] ?? null);

  protected starterNameOf(story: Story): string {
    return nicknameOf(this.store.players(), story.starterId);
  }

  /** Titolo localizzato della storia, usato per visualizzazione ed export. */
  private titleOf(story: Story): string {
    return this.transloco.translate('game.storyTitle', { name: this.starterNameOf(story) });
  }

  protected exportSelected(): void {
    const story = this.selected();
    if (story) {
      exportStoryTxt(story, this.store.players(), this.titleOf(story));
    }
  }

  protected async exportAll(): Promise<void> {
    await exportAllZip(this.stories(), this.store.players(), story => this.titleOf(story));
  }

  protected backToLobby(): void {
    this.session.backToLobby();
  }

  protected goHome(): void {
    this.session.leave();
    void this.router.navigateByUrl('/');
  }

  protected authorOf(authorId: string): string {
    return nicknameOf(this.store.players(), authorId);
  }
}
