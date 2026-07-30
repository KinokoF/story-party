import { Injectable, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

export type AppLanguage = 'it' | 'en';

const STORAGE_KEY = 'storyparty-lang';

/**
 * Lingua dell'interfaccia: di default segue il browser, con selettore
 * manuale persistito in locale.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly transloco = inject(TranslocoService);

  readonly current = signal<AppLanguage>(this.detect());

  /** Applica la lingua e precarica le traduzioni (chiamato all'avvio). */
  init(): Promise<unknown> {
    return this.apply(this.current());
  }

  toggle(): void {
    const next: AppLanguage = this.current() === 'it' ? 'en' : 'it';
    this.current.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage non disponibile: la preferenza vale solo per la sessione
    }
    void this.apply(next);
  }

  private apply(lang: AppLanguage): Promise<unknown> {
    this.transloco.setActiveLang(lang);
    document.documentElement.lang = lang;
    return firstValueFrom(this.transloco.load(lang));
  }

  private detect(): AppLanguage {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'it' || saved === 'en') {
        return saved;
      }
    } catch {
      // storage non disponibile
    }
    return navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
  }
}
