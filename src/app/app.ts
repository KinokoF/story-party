import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { LanguageService } from './core/language.service';
import { ThemeService } from './core/theme.service';

const THEME_ICONS = {
  auto: 'brightness_auto',
  light: 'light_mode',
  dark: 'dark_mode',
} as const;

@Component({
  selector: 'app-root',
  imports: [MatIconModule, RouterOutlet, TranslocoPipe],
  template: `
    <div class="sp-corner">
      <button
        type="button"
        class="sp-corner-btn"
        (click)="lang.toggle()"
        [attr.aria-label]="'app.language' | transloco"
        [title]="'app.language' | transloco"
      >
        <span class="text-xs font-bold uppercase">{{ lang.current() }}</span>
      </button>
      <button
        type="button"
        class="sp-corner-btn"
        (click)="theme.cycle()"
        [attr.aria-label]="
          'app.theme' | transloco: { mode: 'app.themeModes.' + theme.setting() | transloco }
        "
        [title]="'app.theme' | transloco: { mode: 'app.themeModes.' + theme.setting() | transloco }"
      >
        <mat-icon>{{ icons[theme.setting()] }}</mat-icon>
      </button>
    </div>
    <router-outlet />
  `,
})
export class App {
  protected readonly theme = inject(ThemeService);
  protected readonly lang = inject(LanguageService);
  protected readonly icons = THEME_ICONS;
}
