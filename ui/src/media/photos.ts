// Photographs for the poster, from Wikimedia Commons. Every picture there has a
// licence that allows reuse and a known author, who is named beside it.
// It is asked only when the listener allows it, because it learns the artist.
import { random } from './design';
import { yearIn } from './release';
import type { Ask } from './story';
import { query, type Who } from './who';

export interface Photo {
  url: string; author: string; licence: string; page: string;
  /** The year it was taken, if its page says so. */
  year: number | null;
  /** A scan of the release itself, whose rights stay with its makers. */
  scan?: string;
  /** Not from the time of the release, and the book says so. */
  other?: boolean;
  /** Found by a search of the web. The host of its page is named under it, because its rights stay with others. */
  web?: { host: string; title: string; text: string; relation: 'album' | 'era' | 'artist'; kind: string };
}
/** What the core answers for a photograph of the web. The address and its page come from the search, never from a writer. */
export interface WebPhoto { url: string; page: string; host: string; title: string; text: string; relation: 'album' | 'era' | 'artist'; kind: string }
export interface PhotoQuestion { artist: string; title: string; year: number | null; songs: string[] }
/** The most photographs of the web for one album, whatever comes back. */
export const MOST = 10;
export const fromWeb = (list: WebPhoto[]): Photo[] => list.slice(0, MOST).map((p) => ({ url: p.url, page: p.page, author: '', licence: '', year: null, web: { host: p.host, title: p.title, text: p.text, relation: p.relation, kind: p.kind } }));
/** Large enough to print, and neither a banner nor a strip. */
export const printable = (w: number, h: number) => Math.min(w, h) >= 480 && w / h <= 2.2 && h / w <= 2.2;
export interface Candidate extends Photo { title: string; width: number; height: number; mime: string }

const COMMONS = 'https://commons.wikimedia.org/w/api.php';

const plain = (html: string | undefined) => (html ?? '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&(quot|#34);/g, '"').replace(/&#0?39;/g, "'").replace(/&\w+;/g, ' ').replace(/\s+/g, ' ').trim();
/** Things filed under an artist that are not photographs of them. */
const NOISE = /logo|signature|autograph|firma|icon|map|chart|graph|diagram|poster|ticket|setlist|plaque|grave|tomb|statue|star on|walk of fame|handprint|wax|tussaud|museum|house|building|street|stamp|coin|screenshot|cover|album|vinyl|\bcd\b|cosplay|tribute|drawing|painting|mural|graffiti|guitar pick|parade|comic.?con|sdcc|otakuthon|convention|look.?alike|impersonat|fan art/i;
const FREE = /^(cc0|cc[- ]by([- ]sa)?([- ]|$)|public domain|pd\b|attribution|no restrictions|fal\b)/i;

/** Keeps real photographs with a clear licence, one of each. */
export function sift(list: Candidate[]): Candidate[] {
  const seen = new Set<string>();
  return list.filter((c) => {
    // "Band live 2019 (12).jpg" and "(13).jpg" are nearly the same picture.
    const same = c.title.replace(/^File:/, '').replace(/\.\w+$/, '').replace(/[\s_(-]*\(?\d{1,3}\)?$/, '').replace(/\b(cropped|crop|retouched|edit(ed)?)\b/gi, '').replace(/[\W_]+/g, ' ').trim().toLowerCase();
    if (!/^image\/(jpeg|png|webp)$/.test(c.mime) || Math.min(c.width, c.height) < 600 || c.width / c.height > 2.2 || c.height / c.width > 2.2) return false;
    if (NOISE.test(c.title) || !FREE.test(c.licence) || !c.author || seen.has(same)) return false;
    seen.add(same);
    return true;
  });
}
/** How far a photograph may be from the release, in years, to show the artist of that time. */
export const ERA = 2;
/** Photographs from the time of the release only. Without a year for the release nothing can be compared, so all stay. */
export const ofEra = <T extends { year: number | null }>(list: T[], year: number | null): T[] => (year ? list.filter((c) => c.year !== null && Math.abs(c.year - year) <= ERA) : list);

/** A picture as 64 bits: whether each spot of a 9 by 8 grid is brighter than its neighbour. */
export function print64(pixels: ArrayLike<number>): boolean[] {
  const grey = (n: number) => pixels[n * 4] * 0.3 + pixels[n * 4 + 1] * 0.59 + pixels[n * 4 + 2] * 0.11;
  return Array.from({ length: 64 }, (_, n) => { const at = Math.floor(n / 8) * 9 + (n % 8); return grey(at) > grey(at + 1); });
}
/** Leaves out pictures that look like one before them, such as crops and shots of the same second. */
export function distinct<T>(list: { item: T; print: boolean[] | null }[], most: number): T[] {
  const kept: { item: T; print: boolean[] | null }[] = [];
  for (const c of list) {
    if (kept.length === most) break;
    if (!kept.some((k) => k.print && c.print && k.print.filter((v, i) => v !== c.print![i]).length <= 10)) kept.push(c);
  }
  return kept.map((k) => k.item);
}

/** The kinds of scans that show something, best first. The sleeve and the disc are already on the table. */
const WORTH = ['Booklet', 'Poster', 'Liner', 'Back'];
/** Scans of exactly this edition, without its front, which is on the sleeve already. */
export async function scans(release: string, ask: Ask): Promise<Photo[]> {
  const list = (await ask(`https://coverartarchive.org/release/${release}`).catch(() => null))?.images ?? [];
  return list.flatMap((i: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const kind = (i.types ?? []).find((t: string) => WORTH.includes(t)), at = i.thumbnails?.['1200'] ?? i.thumbnails?.large;
    if (!kind || !i.approved || i.front || !at) return [];
    return [{ url: String(at).replace(/^http:/, 'https:'), author: '', licence: '', page: `https://musicbrainz.org/release/${release}/cover-art`, year: null, scan: kind }];
  }).sort((a: Photo, b: Photo) => WORTH.indexOf(a.scan!) - WORTH.indexOf(b.scan!)).slice(0, 24);
}

/** A random few, in random order. The same seed gives the same ones. */
export function choose<T>(list: T[], count: number, seed: number): T[] {
  const next = random(seed), left = [...list], out: T[] = [];
  while (left.length && out.length < count) out.push(...left.splice(Math.floor(next() * left.length), 1));
  return out;
}

const read = (pages: any[] | undefined, limit: number): Candidate[] => (pages ?? []).slice(0, limit).flatMap((p: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
  // Since 2026 the smaller sizes come from a host of their own. The part after "?" only counts visitors.
  const i = p.imageinfo?.[0], url = String(i?.thumburl ?? i?.url).split('?')[0];
  if (!/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(url)) return [];
  return [{ url, title: p.title, width: i.width, height: i.height, mime: i.mime, author: plain(i.extmetadata?.Artist?.value).slice(0, 80), licence: plain(i.extmetadata?.LicenseShortName?.value), page: i.descriptionurl ?? '', year: yearIn(plain(i.extmetadata?.DateTimeOriginal?.value)) }];
});
const INFO = { prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '1280', iiextmetadatafilter: 'Artist|LicenseShortName|DateTimeOriginal' };

/**
 * Reads the descriptions of up to `limit` files for each question, and no pictures at all. Files that
 * say they show the artist go first, then the artist's collection, where fans in costume may be too, and last the one picture of the entry.
 */
export async function candidates(artist: Who | null, limit: number, year: number | null, ask: Ask): Promise<Candidate[]> {
  if (!artist) return [];
  // Files from the years around the release, by any date their page mentions. `ofEra` then reads the real one.
  const years = year ? ` (${Array.from({ length: ERA * 2 + 1 }, (_, n) => year - ERA + n).join(' OR ')})` : '', most = Math.min(100, limit);
  const files = async (what: string) => read((await ask(query(COMMONS, { action: 'query', generator: 'search', gsrsearch: `${what} filetype:bitmap -cosplay -cosplayers -cosplayer${years}`, gsrnamespace: '6', gsrlimit: String(most), ...INFO }))).query?.pages, limit);
  // One way that is refused does not close the others.
  let refused: unknown = null;
  const out: Candidate[] = await files(`haswbstatement:P180=${artist.id}`).catch((e) => { refused = e; return [] as Candidate[]; });
  const enough = () => ofEra(sift(out), year).length >= Math.min(limit, 5);
  if (!enough() && artist.category) out.push(...(await files(`deepcategory:"${artist.category}"`).catch((e) => { refused = e; return []; })));
  if (!out.length && !year && artist.picture) out.push(...read((await ask(query(COMMONS, { action: 'query', titles: `File:${artist.picture}`, ...INFO }))).query?.pages, 1));
  if (!out.length && refused) throw refused;
  return out.filter((c, n) => out.findIndex((o) => o.title === c.title) === n);
}

/** From other times, when there is none from the time of the release: the nearest years first, those without a date last. */
export function nearest<T extends { year: number | null }>(list: T[], year: number): T[] {
  const off = (c: T) => (c.year === null ? Infinity : Math.abs(c.year - year));
  return [...list].sort((a, b) => (off(a) === off(b) ? 0 : off(a) - off(b)));
}
