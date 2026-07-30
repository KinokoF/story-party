import { Injectable, computed, effect, signal } from '@angular/core';

export type ThemeSetting = 'auto' | 'light' | 'dark';

const STORAGE_KEY = 'storyparty-theme';
const ORDER: ThemeSetting[] = ['auto', 'light', 'dark'];

/**
 * Tema chiaro/scuro: di default segue il sistema ('auto'), con forzatura
 * manuale persistita in locale. Applica il tema impostando sul root:
 * - `color-scheme`, che pilota i colori di Material (light-dark());
 * - `data-theme`, che pilota la variante `dark:` di Tailwind.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly media = matchMedia('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media.matches);

  readonly setting = signal<ThemeSetting>(this.load());

  readonly effective = computed<'light' | 'dark'>(() => {
    const setting = this.setting();
    if (setting !== 'auto') {
      return setting;
    }
    return this.systemDark() ? 'dark' : 'light';
  });

  constructor() {
    this.media.addEventListener('change', event => this.systemDark.set(event.matches));
    effect(() => {
      const effective = this.effective();
      const root = document.documentElement;
      root.style.colorScheme = effective;
      root.setAttribute('data-theme', effective);
    });
  }

  cycle(): void {
    const next = ORDER[(ORDER.indexOf(this.setting()) + 1) % ORDER.length];
    this.setting.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage non disponibile: la preferenza vale solo per la sessione
    }
  }

  private load(): ThemeSetting {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      if (value === 'auto' || value === 'light' || value === 'dark') {
        return value;
      }
    } catch {
      // storage non disponibile
    }
    return 'auto';
  }
}
