import type { AppLanguage } from './language.service';
import { NICKNAME_MAX_LENGTH } from './models';

// Italiano: animale + aggettivo («TassoBirichino»).
const ANIMALS_IT = [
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

const ADJECTIVES_IT = [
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

// Inglese: aggettivo + animale («CheekyBadger»).
const ADJECTIVES_EN = [
  'Cheeky',
  'Zen',
  'Sneaky',
  'Atomic',
  'Galactic',
  'Bright',
  'Rebel',
  'Dancing',
  'Cosmic',
  'Turbo',
  'Dapper',
  'Greedy',
  'Curious',
  'Fearless',
  'Sparkly',
  'Dreamy',
  'Volcanic',
  'Singing',
  'Wobbly',
  'Mysterious',
];

const ANIMALS_EN = [
  'Badger',
  'Octopus',
  'Hedgehog',
  'Owl',
  'Tapir',
  'Narwhal',
  'Panda',
  'Hamster',
  'Pheasant',
  'Koala',
  'Lemur',
  'Walrus',
  'Penguin',
  'Sloth',
  'Capybara',
  'Chameleon',
  'Flamingo',
  'Ibex',
  'Pelican',
  'Platypus',
];

const WORDS: Record<AppLanguage, { first: readonly string[]; second: readonly string[] }> = {
  it: { first: ANIMALS_IT, second: ADJECTIVES_IT },
  en: { first: ADJECTIVES_EN, second: ANIMALS_EN },
};

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function randomNickname(lang: AppLanguage = 'it'): string {
  const words = WORDS[lang];
  for (;;) {
    const nickname = `${pick(words.first)}${pick(words.second)}`;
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
