import type { Player, Story } from './models';

const FORBIDDEN_FILE_CHARS = '\\/:*?"<>|';

export function nicknameOf(players: readonly Player[], playerId: string): string {
  return players.find(p => p.id === playerId)?.nickname ?? 'Sconosciuto';
}

/**
 * Formato .txt: titolo sulla prima riga; poi, per ogni paragrafo, una riga
 * vuota, una riga con «{nickname}:» e il testo. Una storia senza paragrafi
 * produce il solo titolo.
 */
export function storyToTxt(story: Story, players: readonly Player[]): string {
  const lines = [story.title];
  for (const paragraph of story.paragraphs) {
    lines.push('', `${nicknameOf(players, paragraph.authorId)}:`, paragraph.text);
  }
  return lines.join('\n');
}

/** Rimuove i caratteri non ammessi nei nomi file (Windows) e quelli di controllo. */
export function sanitizeFileName(name: string): string {
  const cleaned = Array.from(name)
    .filter(ch => ch.charCodeAt(0) >= 32 && !FORBIDDEN_FILE_CHARS.includes(ch))
    .join('')
    .trim();
  return cleaned.length > 0 ? cleaned : 'storia';
}

function download(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function exportStoryTxt(story: Story, players: readonly Player[]): void {
  const blob = new Blob([storyToTxt(story, players)], { type: 'text/plain;charset=utf-8' });
  download(blob, `${sanitizeFileName(story.title)}.txt`);
}

export async function exportAllZip(
  stories: readonly Story[],
  players: readonly Player[],
): Promise<void> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const used = new Map<string, number>();
  for (const story of stories) {
    const base = sanitizeFileName(story.title);
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    const fileName = count === 1 ? `${base}.txt` : `${base} (${count}).txt`;
    zip.file(fileName, storyToTxt(story, players));
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  download(blob, 'storyparty.zip');
}
