import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Countdown indicativo del turno, derivato dall'ultimo sync con l'host. */
@Component({
  selector: 'sp-timer',
  imports: [MatIconModule],
  template: `
    <div
      class="flex items-center gap-1.5 rounded-full bg-white/80 px-4 py-1.5 shadow"
      [class.text-red-600]="seconds() <= 10"
    >
      <mat-icon>timer</mat-icon>
      <span class="text-xl font-bold tabular-nums">{{ display() }}</span>
    </div>
  `,
})
export class TimerComponent {
  readonly deadline = input.required<number | null>();

  private readonly now = signal(Date.now());

  readonly seconds = computed(() => {
    const deadline = this.deadline();
    if (deadline == null) {
      return 0;
    }
    return Math.max(0, Math.ceil((deadline - this.now()) / 1000));
  });

  readonly display = computed(() => {
    const total = this.seconds();
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  });

  constructor() {
    const handle = setInterval(() => this.now.set(Date.now()), 250);
    inject(DestroyRef).onDestroy(() => clearInterval(handle));
  }
}
