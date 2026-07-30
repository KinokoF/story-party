import { Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterOutlet } from '@angular/router';

import { ThemeService } from './core/theme.service';

const THEME_UI = {
  auto: { icon: 'brightness_auto', label: 'automatico' },
  light: { icon: 'light_mode', label: 'chiaro' },
  dark: { icon: 'dark_mode', label: 'scuro' },
} as const;

@Component({
  selector: 'app-root',
  imports: [MatIconModule, RouterOutlet],
  template: `
    <button
      type="button"
      class="sp-theme-toggle"
      (click)="theme.cycle()"
      [attr.aria-label]="'Tema: ' + ui().label"
      [title]="'Tema: ' + ui().label"
    >
      <mat-icon>{{ ui().icon }}</mat-icon>
    </button>
    <router-outlet />
  `,
})
export class App {
  protected readonly theme = inject(ThemeService);
  protected readonly ui = computed(() => THEME_UI[this.theme.setting()]);
}
