import { Injectable } from '@angular/core';

/**
 * Tiene lo schermo attivo durante la partita (Screen Wake Lock API).
 * Nessun fallback dove l'API non è supportata.
 */
@Injectable({ providedIn: 'root' })
export class WakeLockService {
  private sentinel: WakeLockSentinel | null = null;
  private wanted = false;

  constructor() {
    document.addEventListener('visibilitychange', () => {
      if (this.wanted && document.visibilityState === 'visible') {
        void this.request();
      }
    });
  }

  async acquire(): Promise<void> {
    this.wanted = true;
    await this.request();
  }

  async release(): Promise<void> {
    this.wanted = false;
    try {
      await this.sentinel?.release();
    } catch {
      // già rilasciato
    }
    this.sentinel = null;
  }

  private async request(): Promise<void> {
    if (this.sentinel != null && !this.sentinel.released) {
      return;
    }
    try {
      this.sentinel = (await navigator.wakeLock?.request('screen')) ?? null;
    } catch {
      this.sentinel = null;
    }
  }
}
