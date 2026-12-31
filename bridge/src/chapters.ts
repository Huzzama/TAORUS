// The parts of a long video, for a virtual album. Nothing here knows a service:
// an adapter brings its own chapters or a description, and gets a clean list back.
// A list that cannot be trusted is no list at all. Nothing is ever filled in.
import type { Chapter, ChapterSource } from '../../shared';

/** Two times in a text can be chance. YouTube asks for three as well. */
export const FEWEST = 3;
const MOST = 400, LONGEST_TITLE = 200;

export interface Mark { title: string; start: number; end?: number | null }

const TIME = String.raw`(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?![:\d])`;
const AT_START = new RegExp(String.raw`^\W*(?:\d{1,3}[.)\]]\s+\W*)?${TIME}\W*?(?:\s*(?:-|–|—|~|to|a)\s*${TIME})?(?=\D|$)(.*)$`, 'u');
const AT_END = new RegExp(String.raw`^(.*?\S)\s*[-–—|:([]*\s*${TIME}(?:\s*(?:-|–|—|~|to|a)\s*${TIME})?\s*[)\]]*\s*$`, 'u');

function seconds(h: string | undefined, m: string | undefined, s: string | undefined): number | null {
  if (m === undefined || s === undefined) return null;
  const [a, b, c] = [Number(h ?? 0), Number(m), Number(s)];
  // 1:75:00 is no time. 75:00 without hours is one that people do write.
  return c > 59 || (h !== undefined && b > 59) ? null : a * 3600 + b * 60 + c;
}
/** Without the signs that stand between a time and a title, and without a number in front. */
const tidy = (t: string) => t.replace(/^[\s\-–—:|.•·*»>~=,\])]+/u, '').replace(/[\s\-–—:|•·*«~=,[(]+$/u, '').replace(/^\d{1,3}[.)]\s+(?=\S)/, '').replace(/\s+/g, ' ').trim();

/** Every line of a description that has one time and a title. */
export function marksIn(text: string): Mark[] {
  const before: Mark[] = [], after: Mark[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/[\u200b-\u200f\u2060\ufeff]/g, '').trim();
    if (!line || line.length > 400) continue;
    const a = AT_START.exec(line), b = a ? null : AT_END.exec(line);
    if (a) { const start = seconds(a[1], a[2], a[3]); if (start !== null) before.push({ start, end: seconds(a[4], a[5], a[6]), title: tidy(a[7]) }); }
    else if (b) { const start = seconds(b[2], b[3], b[4]); if (start !== null) after.push({ start, end: seconds(b[5], b[6], b[7]), title: tidy(b[1]) }); }
  }
  // One list is written in one way. The other lines are something else, such as opening hours.
  return before.length >= after.length ? before : after;
}

/** The longest run of entries whose times only go up. */
function rising(list: Mark[]): Mark[] {
  const best = list.map(() => 1), from = list.map(() => -1);
  let last = 0;
  list.forEach((m, i) => {
    for (let k = 0; k < i; k++) if (list[k].start < m.start && best[k] + 1 > best[i]) { best[i] = best[k] + 1; from[i] = k; }
    if (best[i] > best[last]) last = i;
  });
  const out: Mark[] = [];
  for (let i = list.length ? last : -1; i >= 0; i = from[i]) out.unshift(list[i]);
  return out;
}

const DASH = /^(.+?)\s*(?:\s[-–—]\s|\s[-–—](?=\S)|(?<=\S)[–—]\s)\s*(.+)$/u;
const same = (s: string) => s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const repeats = (l: string[]) => l.length - new Set(l.map(same)).size;

/**
 * "Artist - Title" is taken apart only when most of the list is written like that. When the second
 * half is the one that repeats, the list says "Title - Artist". Anything else stays one title.
 */
function named(list: { title: string }[]): { title: string; artist: string | null }[] {
  const cut = list.map((m) => DASH.exec(m.title)), hits = cut.filter((c) => !!c) as RegExpExecArray[];
  if (hits.length < FEWEST || hits.length < list.length * 0.6) return list.map((m) => ({ title: m.title, artist: null }));
  const swapped = repeats(hits.map((c) => c[2])) > repeats(hits.map((c) => c[1]));
  return list.map((m, n) => { const c = cut[n]; return !c ? { title: m.title, artist: null } : swapped ? { title: c[1].trim(), artist: c[2].trim() } : { title: c[2].trim(), artist: c[1].trim() }; });
}

/** Clean parts in order, or none. `duration`: of the video, in seconds, when it is known. */
export function chaptersFrom(marks: Mark[], duration: number | null): Chapter[] {
  // YouTube leaves the end of a range in its titles when it passes the hour.
  const usable = marks.map((m) => ({ ...m, title: m.title.replace(/^(?:\d{1,2}:)?\d{1,2}:\d{2}\s*(?:::|[-–—|])\s*/u, '') })).filter((m) => m.title && /[\p{L}\p{N}]/u.test(m.title) && Number.isFinite(m.start) && m.start >= 0 && (!duration || m.start < duration - 1));
  // The same entry twice in a row is one. The same time twice keeps its first title.
  const once = usable.filter((m, i) => usable.findIndex((o) => o.start === m.start) === i);
  const list = rising(once);
  // Times that mostly do not go up are lengths of songs, or belong to something else.
  if (list.length < FEWEST || list.length < once.length * 0.7) return [];
  const some = list.slice(0, MOST), names = named(some);
  return some.map((m, i) => {
    const next = some[i + 1]?.start ?? duration ?? m.end ?? m.start, own = m.end && m.end > m.start && m.end <= next ? m.end : next;
    return { title: names[i].title.slice(0, LONGEST_TITLE), artist: names[i].artist?.slice(0, LONGEST_TITLE) ?? null, start: m.start, end: own };
  });
}

/** The service's own chapters when there are any, or else the times in the description. */
export function partsOf(own: Mark[], description: string, duration: number | null): { source: ChapterSource; chapters: Chapter[] } {
  const given = chaptersFrom(own, duration);
  if (given.length) return { source: 'chapters', chapters: given };
  const read = chaptersFrom(marksIn(description), duration);
  return read.length ? { source: 'description', chapters: read } : { source: 'none', chapters: [] };
}
