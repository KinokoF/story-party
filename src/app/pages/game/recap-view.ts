import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';

import { exportAllZip, exportStoryTxt, nicknameOf } from '../../core/export';
import { GameStore } from '../../core/game-store';
import { SessionService } from '../../core/session.service';

/** Schermata Riepilogo: rilettura ed esportazione delle storie. */
@Component({
  selector: 'sp-recap',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './recap-view.html',
})
export class RecapView {
  protected readonly store = inject(GameStore);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  protected readonly stories = this.store.orderedStories;
  protected readonly selectedIndex = signal(0);
  protected readonly selected = computed(() => this.stories()[this.selectedIndex()] ?? null);

  protected exportSelected(): void {
    const story = this.selected();
    if (story) {
      exportStoryTxt(story, this.store.players());
    }
  }

  protected async exportAll(): Promise<void> {
    await exportAllZip(this.stories(), this.store.players());
  }

  protected goHome(): void {
    this.session.leave();
    void this.router.navigateByUrl('/');
  }

  protected authorOf(authorId: string): string {
    return nicknameOf(this.store.players(), authorId);
  }
}
