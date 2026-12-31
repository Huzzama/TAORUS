// One way to show an album, whichever service it comes from. Adapters fill in
// what their service says, and this puts it into words. A line for which the
// service gave nothing is left out.
import type { AlbumInfo, Item, Page } from '../../../shared';
import { isTrack, kindName } from './format';

export interface AlbumView {
  /** "Album", "Single", "EP", "Compilation" or "Virtual Album". */
  form: string;
  /** Not an official release: it is made from one video. */
  virtual: boolean;
  /** Beside the kind, in the head: genre and year. */
  about: string[];
  /** Under the songs: the date, how many and how long, and whose it is. */
  released: string;
  size: string;
  rights: string[];
}
const NOTHING: AlbumInfo = { form: null, released: null, genre: null, label: null, copyright: null, count: null, duration: null, video: null };

export function released(d: string | null): string {
  if (!d) return '';
  return /^\d{4}-\d\d-\d\d$/.test(d) ? new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : d.slice(0, 4);
}
export function span(seconds: number | null): string {
  const m = Math.round((seconds ?? 0) / 60), h = Math.floor(m / 60);
  return m <= 0 ? '' : h ? [`${h} hr`, m % 60 && `${m % 60} min`].filter(Boolean).join(' ') : `${m} min`;
}
/** A copyright line in one style. TIDAL and others write (P) and (C), or no sign at all. */
const right = (t: string) => t.replace(/^\s*\(p\)\s*/i, '\u2117 ').replace(/^\s*\(c\)\s*/i, '\u00a9 ').trim();

/** Null when the page is about something else. */
export function albumView(page: Page): AlbumView | null {
  const h = page.header;
  if (h?.kind !== 'album') return null;
  const a = page.album ?? NOTHING, rows = (page.sections.find((s) => s.layout === 'list')?.items ?? []).filter(isTrack);
  // What the service did not add up is added up here, but only from the whole list.
  const whole = !page.more && rows.length > 0 && (a.count === null || a.count === rows.length);
  const count = a.count ?? (whole ? rows.length : null), time = a.duration ?? (whole && rows.every((r) => r.duration) ? rows.reduce((s, r) => s + r.duration!, 0) : null);
  const year = a.released?.slice(0, 4) ?? /\b(?:19|20)\d\d$/.exec(h.subtitle)?.[0] ?? '', virtual = !!a.video;
  return {
    form: a.form ?? kindName(h), virtual,
    about: [a.genre, year].filter((x): x is string => !!x),
    // A video has a day on which it was put online. That is no release date.
    released: virtual ? page.facts.find((f) => f.startsWith('Published ')) ?? '' : released(a.released),
    size: [count ? `${count} ${count === 1 ? 'song' : 'songs'}` : '', span(time)].filter(Boolean).join(', '),
    rights: a.copyright ? a.copyright.split('\n').map(right).filter(Boolean) : a.label ? [a.label] : [],
  };
}
/** What a page's head calls it, on any page. */
export const formOf = (page: Page, h: Item): string => page.album?.form ?? kindName(h);
