import { describe, expect, it } from 'vitest';

import { sanitizeFileName, storyToTxt } from './export';
import type { Player, Story } from './models';

const players: Player[] = [
  { id: 'a', nickname: 'Anna', connected: true },
  { id: 'b', nickname: 'Bruno', connected: false },
];

describe('storyToTxt', () => {
  it('produce titolo, righe vuote, nickname e testo per ogni paragrafo', () => {
    const story: Story = {
      index: 0,
      starterId: 'a',
      title: 'La storia di Anna',
      paragraphs: [
        { authorId: 'a', round: 1, text: 'Primo paragrafo.' },
        { authorId: 'b', round: 2, text: 'Secondo paragrafo.' },
      ],
    };
    expect(storyToTxt(story, players)).toBe(
      'La storia di Anna\n\nAnna:\nPrimo paragrafo.\n\nBruno:\nSecondo paragrafo.',
    );
  });

  it('una storia senza paragrafi produce il solo titolo', () => {
    const story: Story = { index: 0, starterId: 'a', title: 'La storia di Anna', paragraphs: [] };
    expect(storyToTxt(story, players)).toBe('La storia di Anna');
  });
});

describe('sanitizeFileName', () => {
  it('rimuove i caratteri vietati nei nomi file', () => {
    expect(sanitizeFileName('La storia di <Anna>: *fine*?')).toBe('La storia di Anna fine');
  });

  it('usa un fallback se non resta nulla', () => {
    expect(sanitizeFileName('<>:*?')).toBe('storia');
  });
});
