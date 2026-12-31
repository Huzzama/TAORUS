import type { LyricLine } from './types/LyricLine';

/** "[01:02.34] words" to timed lines. Several stamps may share one text. */
export function parseLrc(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];
  for (const row of lrc.split(/\r?\n/)) {
    const words = row.replace(/\[[^\]]*\]/g, '').trim();
    for (const m of row.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)) lines.push({ at: Number(m[1]) * 60 + Number(m[2].replace(':', '.')), text: words });
  }
  return lines.sort((a, b) => a.at! - b.at!);
}
