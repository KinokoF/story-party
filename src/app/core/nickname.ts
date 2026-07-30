import { NICKNAME_MAX_LENGTH } from './models';

const ANIMALS = [
  'Tasso',
  'Polpo',
  'Riccio',
  'Gufo',
  'Tapiro',
  'Narvalo',
  'Panda',
  'Criceto',
  'Fagiano',
  'Koala',
  'Lemure',
  'Tricheco',
  'Pinguino',
  'Bradipo',
  'Capibara',
  'Camaleonte',
  'Fenicottero',
  'Stambecco',
  'Pellicano',
  'Cinghiale',
];

const ADJECTIVES = [
  'Birichino',
  'Filosofo',
  'Sognatore',
  'Zen',
  'Furtivo',
  'Canterino',
  'Atomico',
  'Vulcanico',
  'Galattico',
  'Brillante',
  'Ribelle',
  'Danzante',
  'Spaziale',
  'Turbo',
  'Elegante',
  'Goloso',
  'Curioso',
  'Intrepido',
  'Rocambolesco',
  'Scintillante',
];

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function randomNickname(): string {
  for (;;) {
    const nickname = `${pick(ANIMALS)}${pick(ADJECTIVES)}`;
    if (nickname.length <= NICKNAME_MAX_LENGTH) {
      return nickname;
    }
  }
}

export function sanitizeNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, NICKNAME_MAX_LENGTH).trim();
}

/**
 * Se il nickname è già in uso aggiunge un suffisso numerico: «Marco (2)»,
 * troncando la base per restare entro la lunghezza massima.
 */
export function dedupNickname(base: string, taken: readonly string[]): string {
  if (!taken.includes(base)) {
    return base;
  }
  for (let n = 2; ; n++) {
    const suffix = ` (${n})`;
    const candidate = base.slice(0, NICKNAME_MAX_LENGTH - suffix.length).trimEnd() + suffix;
    if (!taken.includes(candidate)) {
      return candidate;
    }
  }
}
