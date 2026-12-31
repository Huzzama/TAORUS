// Timed lyrics from LRCLIB (https://lrclib.net), a free and open database that
// needs no account. It learns the title and artist of songs whose lyrics are
// opened. The listener can switch it off.
import type { Item, Lyrics } from '../../../shared';
import { parseLrc } from '../../../shared/lrc';

export interface Entry { trackName: string; artistName: string; duration: number; instrumental: boolean; syncedLyrics: string | null; plainLyrics: string | null }

const plain = (t: string) => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*?\)|\[.*?\]|feat\..*$/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** The entry for this recording, or none. Timing from another version would run out of step. Words without times are the second choice. */
export function pick(entries: Entry[], item: Item): Entry | null {
  const title = plain(item.title), names = (item.artists.length ? item.artists.map((a) => a.name) : [item.subtitle]).map(plain);
  const fits = entries.filter((e) => {
    const by = plain(e.artistName);
    return by && title && (e.syncedLyrics || e.plainLyrics) && !e.instrumental && plain(e.trackName) === title && names.some((n) => n && (by.includes(n) || n.includes(by))) &&
      !!item.duration && Math.abs(e.duration - item.duration) <= 3;
  });
  return fits.sort((a, b) => Number(!!b.syncedLyrics) - Number(!!a.syncedLyrics) || Math.abs(a.duration - (item.duration!)) - Math.abs(b.duration - (item.duration!)))[0] ?? null;
}

async function ask(path: 'get' | 'search', query: Record<string, string>): Promise<unknown> {
  const answer = await fetch(`https://lrclib.net/api/${path}?${new URLSearchParams(query)}`, { signal: AbortSignal.timeout(10_000), referrerPolicy: 'no-referrer', credentials: 'omit', headers: { 'Lrclib-Client': `TAORUS ${__VERSION__}` } });
  if (answer.status === 404) return null;
  if (!answer.ok) throw new Error('LRCLIB did not answer.');
  return answer.json();
}

const kept = new Map<string, Lyrics | null>();

export async function openLyrics(item: Item): Promise<Lyrics | null> {
  if (kept.has(item.id)) return kept.get(item.id)!;
  const artist = item.artists[0]?.name || item.subtitle;
  if (!item.title || !artist || !item.duration) return null;
  const names = { track_name: item.title, artist_name: artist };
  // The exact entry is a few kilobytes. A search sends hundreds, so it is the second question.
  let best = pick([await ask('get', { ...names, duration: String(Math.round(item.duration)) }).catch(() => null)].filter(Boolean) as Entry[], item);
  if (!best?.syncedLyrics) {
    const entries = await ask('search', names).catch((e) => { if (best) return []; throw e; });
    best = pick([...(Array.isArray(entries) ? entries as Entry[] : []), ...(best ? [best] : [])], item);
  }
  const lyrics = !best ? null : best.syncedLyrics ? { lines: parseLrc(best.syncedLyrics), source: 'Timed lyrics from LRCLIB' }
    : { lines: best.plainLyrics!.split('\n').map((text) => ({ at: null, text })), source: 'Lyrics from LRCLIB, without times' };
  kept.set(item.id, lyrics);
  if (kept.size > 100) kept.delete(kept.keys().next().value!);
  return lyrics;
}
