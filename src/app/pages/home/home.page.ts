import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { LanguageService } from '../../core/language.service';
import { NICKNAME_MAX_LENGTH } from '../../core/models';
import { randomNickname } from '../../core/nickname';
import { SessionService } from '../../core/session.service';

/** Schermata Host: la pagina iniziale dell'app. */
@Component({
  selector: 'sp-home',
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    TranslocoPipe,
  ],
  templateUrl: './home.page.html',
})
export class HomePage {
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly lang = inject(LanguageService);

  protected readonly nickname = signal(randomNickname(this.lang.current()));
  protected readonly nicknameMaxLength = NICKNAME_MAX_LENGTH;

  constructor() {
    // Tornare alla home chiude l'eventuale sessione ancora aperta.
    this.session.leave();
  }

  protected host(): void {
    const nickname = this.nickname().trim();
    if (!nickname) {
      return;
    }
    this.session.hostGame(nickname);
    void this.router.navigateByUrl('/game');
  }
}
