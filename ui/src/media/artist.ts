// More about an artist than the service that plays: a wide photograph, the name
// in the artist's own lettering, a silent moving picture and coming concerts.
// They come from the artist's public page on Apple Music, read signed out, one
// page for each artist the listener opens. Nothing here can touch playback.
//
// The page is found through numbers: the service's number, MusicBrainz or
// Wikidata, Apple's number. An artist whose number neither knows is found by name
// and by records together: the albums on the service's page must be the ones that
// MusicBrainz lists, or else the ones that Apple's own open catalogue lists. The name on Apple's page must belong to this artist as well.
// When in doubt, nothing.
import type { Page, ProviderId } from '../../../shared';
import { artistOf, bare, fold, MB, type Ask } from './story';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Read = (url: string) => Promise<string>;
export interface Concert { id: string; city: string; place: string; at: string; zone: string; url: string }
export interface Extras {
  /** The page it came from, for the credit. */
  page: string;
  name: string;
  /** Addresses with their size left open, for `sized`. */
  photo: { url: string; ratio: number } | null;
  /** A square portrait, for artists without a wide photograph. */
  face: string | null;
  logo: { url: string; ratio: number } | null;
  /** The list of a moving picture's versions. */
  motion: string | null;
  /** Null when the page says nothing about concerts, which does not mean that there are none. */
  concerts: Concert[] | null;
  /** The page has concerts, but they could not be read. The rest of it is fine. */
  broken?: boolean;
}
export interface Match { id: string; names: string[] }

const query = (p: Record<string, string>) => `https://www.wikidata.org/w/api.php?${new URLSearchParams({ format: 'json', origin: '*', ...p })}`;
/** Where Wikidata keeps each service's own number for an artist. */
const NUMBER: Partial<Record<ProviderId, string>> = { spotify: 'P1902', deezer: 'P2722', tidal: 'P4576', 'youtube-music': 'P2397' };
const unique = (list: string[]) => [...new Set(list)];

/** Titles of albums and singles on the page of an artist, which tell apart two artists of one name. */
export const worksOf = (page: Page): string[] => unique(page.sections.flatMap((s) => s.items).filter((i) => i.kind === 'album').map((i) => bare(i.title)).filter(Boolean));

const entity = async (id: string, ask: Ask) => (await ask(query({ action: 'wbgetentities', ids: id, props: 'claims|labels|aliases' }))).entities?.[id];
const holder = async (property: string, id: string, ask: Ask): Promise<any> => {
  const found = ((await ask(query({ action: 'query', list: 'search', srsearch: `haswbstatement:${property}=${id}`, srlimit: '2' }))).query?.search ?? []).map((s: any) => s.title);
  return found.length === 1 ? entity(found[0], ask) : null;
};
const applesIn = (e: any): string[] => unique((e?.claims?.P2850 ?? []).filter((c: any) => c.rank !== 'deprecated').map((c: any) => c.mainsnak?.datavalue?.value).filter((v: any) => /^\d+$/.test(v)));
const namesIn = (e: any): string[] => [...Object.values(e?.labels ?? {}), ...Object.values(e?.aliases ?? {}).flat()].map((l: any) => l.value);

/** One of several of Apple's numbers: the one that has most of these albums, by a clear margin. */
async function choose(numbers: string[], works: () => Promise<string[]>, ask: Ask): Promise<string | null> {
  if (numbers.length < 2) return numbers[0] ?? null;
  const ours = new Set(await works());
  if (!ours.size) return null;
  const [first, second] = await shared(numbers, ours, ask);
  return first.n > 0 && first.n >= second.n * 2 ? first.id : null;
}
/** How many of these albums each of Apple's numbers has, the most first. */
const shared = async (numbers: string[], ours: Set<string>, ask: Ask) => (await Promise.all(numbers.slice(0, 4).map(async (id) => {
  const albums = (await ask(`https://itunes.apple.com/lookup?${new URLSearchParams({ id, entity: 'album', limit: '200' })}`)).results ?? [];
  return { id, n: new Set(albums.filter((x: any) => x.wrapperType === 'collection' && String(x.artistId) === id).map((x: any) => bare(x.collectionName ?? '')).filter((t: string) => ours.has(t))).size };
}))).sort((a, b) => b.n - a.n);

/** Many independent artists are in neither database. Apple's own open search knows them by name, and again the records decide who is who. */
async function byStore(name: string, works: () => Promise<string[]>, ask: Ask): Promise<string | null> {
  const ours = new Set((await works()).filter((t) => t !== fold(name)));
  if (!ours.size) return null;
  const found = (await ask(`https://itunes.apple.com/search?${new URLSearchParams({ term: name, media: 'music', entity: 'musicArtist', limit: '10' })}`)).results ?? [];
  const same = unique(found.filter((a: any) => a.wrapperType === 'artist' && fold(a.artistName ?? '') === fold(name)).map((a: any) => String(a.artistId)).filter((id: string) => /^\d+$/.test(id)));
  if (!same.length) return null;
  const [first, second] = await shared(same, ours, ask);
  return first.n >= (second ? 2 : 1) && first.n > (second?.n ?? 0) * 2 ? first.id : null;
}

/** The artist of this name in MusicBrainz whose records are the ones on the service's own page. */
async function byWorks(name: string, works: () => Promise<string[]>, ask: Ask): Promise<string | null> {
  const ours = new Set((await works()).filter((t) => t !== fold(name)));
  if (!ours.size) return null;
  const quoted = `"${name.replace(/[\\"]/g, ' ').trim()}"`;
  const found = (await ask(`${MB}artist/?${new URLSearchParams({ query: `artist:${quoted} OR alias:${quoted}`, limit: '15', fmt: 'json' })}`)).artists ?? [];
  const same = found.filter((a: any) => [a.name, ...(a.aliases ?? []).map((x: any) => x.name)].some((n: string) => fold(n ?? '') === fold(name))).slice(0, 4);
  const counts: { id: string; n: number }[] = [];
  for (const a of same) {
    const groups = (await ask(`${MB}release-group?${new URLSearchParams({ artist: a.id, limit: '100', fmt: 'json' })}`))['release-groups'] ?? [];
    counts.push({ id: a.id, n: new Set(groups.map((g: any) => bare(g.title)).filter((t: string) => ours.has(t))).size });
  }
  const [first, second] = counts.sort((a, b) => b.n - a.n);
  // One shared title can be chance when several artists have this name.
  return first && first.n >= (second ? 2 : 1) && first.n > (second?.n ?? 0) * 2 ? first.id : null;
}

/** Apple's number for exactly this artist, or null. */
export async function match(provider: ProviderId, id: string, name: string, askAny: Ask, works: () => Promise<string[]> = async () => []): Promise<Match | null> {
  if (!/^[\w-]+$/.test(id)) return null;
  if (provider === 'apple-music') return /^\d+$/.test(id) ? { id, names: [name] } : null;
  // An artist without a link is an answer. A busy source is not, and must not be remembered as one.
  let busy: unknown = null;
  const ask: Ask = (u) => askAny(u).catch((e) => { if (!/not found/i.test(String(e))) busy = e; throw e; });
  const quiet = <T>(p: Promise<T>) => p.catch(() => null);
  const settle = async (numbers: string[], names: string[]) => { const one = numbers.length ? await quiet(choose(numbers, works, ask)) : null; return one ? { id: one, names: unique(names) } : null; };

  const inBrainz = async (mbid: string): Promise<Match | null> => {
    const a = await quiet(ask(`${MB}artist/${mbid}?${new URLSearchParams({ inc: 'url-rels+aliases', fmt: 'json' })}`));
    if (!a) return null;
    const names = [name, a.name, a['sort-name'], ...(a.aliases ?? []).map((x: any) => x.name)].filter(Boolean);
    const links = (a.relations ?? []).filter((r: any) => !r.ended).map((r: any) => String(r.url?.resource ?? ''));
    const there = unique(links.map((l: string) => /^https:\/\/(?:music|itunes)\.apple\.com\/(?:[a-z]{2}\/)?artist\/(?:[^/]+\/)?(?:id)?(\d+)$/.exec(l)?.[1]).filter(Boolean) as string[]);
    if (there.length) return settle(there, names);
    const q = links.map((l: string) => /^https:\/\/www\.wikidata\.org\/wiki\/(Q\d+)$/.exec(l)?.[1]).find(Boolean);
    const e = q ? await quiet(entity(q, ask)) : null;
    return settle(applesIn(e), [...names, ...namesIn(e)]);
  };

  // Both are asked at once, and the first that knows is enough.
  let linked: string | null = null;
  const brainz = (async () => { linked = await artistOf(provider, id, ask); return linked ? inBrainz(linked) : null; })();
  const wiki = quiet(holder(NUMBER[provider]!, id, ask)).then((e) => (e ? settle(applesIn(e), [name, ...namesIn(e)]) : null));
  const known = await Promise.race([brainz.then((m) => m ?? wiki), wiki.then((m) => m ?? brainz)]);
  if (known) return known;
  // Neither knows this number. Then the records decide, never the name alone. Both catalogues are asked at
  // once, because MusicBrainz answers one question a second and Apple's own does not have to wait for it.
  const shop = quiet(byStore(name, works, ask)).then((id): Match | null => (id ? { id, names: [name] } : null));
  const shelf = linked ? Promise.resolve(null) : quiet(byWorks(name, works, ask)).then((id) => (id ? inBrainz(id) : null));
  const one = await Promise.race([shelf.then((m) => m ?? shop), shop.then((m) => m ?? shelf)]);
  if (one) return one;
  if (busy) throw busy;
  return null;
}

export const pageOf = (id: string) => `https://music.apple.com/us/artist/${id}`;
const address = (d: any): string | null => (typeof d?.url === 'string' && /^https:\/\/[\w-]+\.mzstatic\.com\/image\//.test(d.url) && /\{w\}x\{h\}/.test(d.url) ? d.url : null);
const picture = (d: any) => { const url = address(d); return url && d.width > 0 && d.height > 0 ? { url, ratio: d.width / d.height } : null; };
/** The address of a picture in this size. The source makes it, so no more is loaded than is shown. */
export const sized = (url: string, w: number, h: number, crop = '') => url.replace('{w}', String(Math.round(w))).replace('{h}', String(Math.round(h))).replace('{c}', crop).replace('{f}', 'webp');

const concertsIn = (items: any[]): Concert[] => items.flatMap((c: any): Concert[] => {
  const at = c.artwork?.date, id = c.contentDescriptor?.identifiers?.storeAdamID ?? c.id;
  if (!c.title || Number.isNaN(Date.parse(at)) || !/^ce\.[\w-]+$/.test(id)) return [];
  return [{ id, city: c.title, place: String(c.subtitle ?? '').split('\u202f\u00b7\u202f')[0], at, zone: c.artwork.timeZone ?? 'UTC', url: `https://music.apple.com/us/concerts/${id}` }];
});

/** Takes the few things TAORUS shows out of a page. Null when it is about somebody else, or has changed. */
export function read(html: string, who: Match): Extras | null {
  let data: any;
  try { data = JSON.parse(/id="serialized-server-data"[^>]*>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? 'null'); } catch { return null; }
  const page = (Array.isArray(data) ? data[0] : data?.data?.[0])?.data, sections: any[] = Array.isArray(page?.sections) ? page.sections : [];
  const head = sections.find((s) => s.itemKind === 'artistDetailHeader')?.items?.[0];
  if (!head || head.contentDescriptor?.identifiers?.storeAdamID !== who.id || !who.names.some((n) => fold(n) === fold(head.title ?? ''))) return null;
  const logo = head.artistLogo?.dictionary, wide = head.wideVideoArtwork?.dictionary ?? {}, moving = wide.motionArtistWide16x9 ?? wide.motionArtistFullscreen16x9;
  const dates = sections.find((s) => s.itemKind === 'calendarEventLockup');
  let concerts: Concert[] | null = null, broken = false;
  // Whatever happens to the dates, the pictures and the lettering stay.
  try { concerts = dates ? concertsIn(dates.items ?? []) : null; } catch { broken = true; }
  return {
    page: pageOf(who.id),
    name: head.title,
    photo: picture(head.wideArtwork?.dictionary) ?? picture(moving?.previewFrame) ?? (head.artwork?.dictionary?.width >= 1400 ? picture(head.artwork.dictionary) : null),
    face: head.artwork?.dictionary?.width >= 400 ? address(head.artwork.dictionary) : null,
    logo: picture(logo),
    motion: /^https:\/\/mvod\.itunes\.apple\.com\/[\w./-]+\.m3u8$/.test(moving?.video ?? '') ? moving.video : null,
    concerts, ...(broken ? { broken } : {}),
  };
}

/** Dates that are still to come, in order. A concert stays until the day after. */
export const coming = (list: Concert[], now = Date.now()) => list.filter((c) => Date.parse(c.at) > now - 6 * 3_600_000).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
/** Day and time where the concert is, not where the listener is. */
export function when(c: Concert): { day: string; month: string; line: string; brief: string } {
  const part = (o: Intl.DateTimeFormatOptions) => { try { return new Intl.DateTimeFormat('en-GB', { ...o, timeZone: c.zone }).format(new Date(c.at)); } catch { return new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' }).format(new Date(c.at)); } };
  return { day: part({ day: 'numeric' }), month: part({ month: 'short' }), line: `${part({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}, ${part({ hour: '2-digit', minute: '2-digit' })}`, brief: `${part({ weekday: 'short' })} ${part({ hour: '2-digit', minute: '2-digit' })}` };
}

const beside = (list: string, name: string) => new URL(name, list).href;
/**
 * The one small file behind a moving picture. The list offers many sizes in two
 * codecs. H.264 plays in every web view, and 720 lines are enough behind words.
 */
export async function motionFile(list: string, load: Read, most = 1280): Promise<string | null> {
  const lines = (await load(list)).split('\n').map((l) => l.trim());
  const all = lines.flatMap((l, n) => {
    if (!l.startsWith('#EXT-X-STREAM-INF') || !/CODECS="avc1/.test(l)) return [];
    const wide = Number(/RESOLUTION=(\d+)x/.exec(l)?.[1]), rate = Number(/AVERAGE-BANDWIDTH=(\d+)/.exec(l)?.[1]);
    return wide && wide <= most && lines[n + 1] ? [{ wide, rate, at: beside(list, lines[n + 1]) }] : [];
  }).sort((a, b) => b.wide - a.wide || a.rate - b.rate);
  if (!all[0]?.at.startsWith('https://mvod.itunes.apple.com/')) return null;
  const parts = await load(all[0].at), file = /#EXT-X-MAP:URI="([^"]+\.mp4)"/.exec(parts)?.[1];
  // Only a plain file. Anything protected is left alone, and so is one in several pieces.
  if (!file || /#EXT-X-(KEY|SESSION-KEY)/.test(parts) || parts.split('\n').some((l) => /\.(mp4|m4s)\s*$/.test(l) && !l.startsWith('#') && l.trim() !== file)) return null;
  return beside(all[0].at, file);
}
