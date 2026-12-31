// Questions every interface asks about a page of music. They only read the page, so they can be
// tested without a window. `PageDesk` in pageview.svelte.ts puts them together with what is open now.
import type { Item, Page, Section } from '../../../shared';
import { isTrack } from './format';

/** The page's own songs: a list that comes first. Without one the page is a collection of other things. */
export const lead = (p: Page): Section | null => (p.sections[0]?.layout === 'list' ? p.sections[0] : null);
export const songs = (items: Item[]) => items.length > 0 && items.every(isTrack);
/** Copyright lines belong under the songs, not in the head. */
export const legal = (fact: string) => /^[℗©]/.test(fact);

/** A search that is not narrowed. Some services mark their first filter, "All", for that. */
export const everything = (p: Page) => !p.filters.some((f) => f.selected) || !!p.filters[0]?.selected;
/** The best match of a search, when the service puts it first under a title of its own. */
export const best = (p: Page): Item | null => {
  const [first] = p.sections;
  return everything(p) && p.sections.length > 1 && first.title && (first.layout === 'list' || first.items.length === 1) ? (first.items[0] ?? null) : null;
};
/** Leads to the whole of a search section, when there is a filter of that name. */
export const filterFor = (p: Page, s: Section) => (everything(p) ? p.filters.find((f, n) => n > 0 && f.label === s.title) : undefined);

const plain = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** The words a song is found by. Which of them count differs: Spotify leaves the artists' names to the
 *  second line it shows, Deezer has a column for each. */
export const byLine = (i: Item) => `${i.title} ${i.subtitle} ${i.album?.name ?? ''}`;
export const byArtists = (i: Item) => `${i.title} ${i.subtitle} ${i.artists.map((a) => a.name).join(' ')} ${i.album?.name ?? ''}`;
/** Rows keep their real position, so reordering and removing stay right while words are typed. */
export const sift = (items: Item[], wanted: string, by: (i: Item) => string) => {
  const all = items.map((i, k) => ({ i, k })), want = plain(wanted.trim());
  return want ? all.filter(({ i }) => plain(by(i)).includes(want)) : all;
};

/** What a big play button starts. Liked songs and other lists without a head start with a song of their own. */
export const starter = (p: Page, mixed = false, dice = Math.random): Item | null => {
  if (p.header?.play) return p.header;
  const all = lead(p)?.items.filter((i) => i.play) ?? [];
  return all[mixed ? Math.floor(dice() * all.length) : 0] ?? null;
};
