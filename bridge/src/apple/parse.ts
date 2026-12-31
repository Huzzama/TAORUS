// Turns the answers of Apple's music service into TAORUS types. No DOM access here,
// apart from reading the lyrics file, which is XML.
import type { Credit, Item, ItemKind, Link, LyricLine, LyricWord, Lyrics, Page, Section } from '../../../shared';
import { album, dayOf, item } from '../runtime';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/** Catalogue numbers, playlists (pl.), stations (ra.) and the listener's own things (i. l. p. r.). */
export const ID = /^(?:\d{1,20}|(?:pl|ra|i|l|p|r)\.[\w.-]{1,80})$/;
export const own = (id: string) => /^[ilpr]\./.test(id);
/** The next part of a list, exactly as Apple names it, and nothing outside its catalogue and the listener's collection. */
export const PLACE = /^\/v1\/(?:catalog\/[a-z]{2}|me|editorial\/[a-z]{2}|recommendations\/[a-z]{2})(?:\/[\w.%-]+)*(?:\?[^#\s]*)?$/;

const HOST = /^https:\/\/is\d(?:-ssl)?\.mzstatic\.com\/image\/thumb\//;
/** Apple gives an address with places for the size. The interface asks for the size it needs, see `sized`. */
export function picture(art: Node, w = 600, h = w): string | null {
  const url = typeof art?.url === 'string' && HOST.test(art.url) ? (art.url as string) : null;
  if (!url) return null;
  // Never larger than the original.
  const scale = Math.min(1, (art.width || w) / w);
  return url.replace('{w}', String(Math.round(w * scale))).replace('{h}', String(Math.round(h * scale))).replace('{c}', 'bb').replace('{f}', 'webp').replace(/(\d+x\d+[a-z]{2}(?:\.[A-Z.\d]+)?)\.(?:jpg|png)$/, '$1.webp');
}
/** The moving cover that labels deliver with an album. Apple does not document it, so its absence is ordinary. */
export function moving(n: Node): string | null {
  const v = n?.attributes?.editorialVideo ?? rel(n, 'catalog')[0]?.attributes?.editorialVideo;
  const url = v?.motionDetailSquare?.video ?? v?.motionSquareVideo1x1?.video;
  return typeof url === 'string' && /^https:\/\/mvod\.itunes\.apple\.com\/[\w./%-]+\.m3u8$/.test(url) ? url : null;
}
const colour = (art: Node): string | null => (/^[0-9a-f]{6}$/i.test(art?.bgColor ?? '') ? `#${art.bgColor}` : null);

export const dotted = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' \u2022 ');
const year = (d: Node) => /^\d{4}/.exec(d ?? '')?.[0] ?? '';
const rel = (n: Node, name: string): Node[] => n?.relationships?.[name]?.data ?? [];

/** Apple writes artists as one text and lists them apart. The links are used when they make up that text. */
function artists(n: Node): Link[] {
  const text: string = n.attributes?.artistName ?? '';
  const all = rel(n, 'artists').flatMap((a: Node): Link[] => (a.attributes?.name && ID.test(a.id) ? [{ name: a.attributes.name, id: own(a.id) ? null : a.id }] : []));
  if (all.length && all.every((a) => text.toLowerCase().includes(a.name.toLowerCase()))) return all;
  return text ? [{ name: text, id: all.length === 1 ? all[0].id : null }] : [];
}

/** What an album or list of songs is played as, and from which song on. */
export interface Start { set: Record<string, string | string[]>; at?: number }
const KINDS: Record<string, [ItemKind, string]> = {
  songs: ['track', 'song'], 'library-songs': ['track', 'song'], song: ['track', 'song'], 'music-videos': ['video', 'musicVideo'], 'library-music-videos': ['video', 'musicVideo'], musicVideo: ['video', 'musicVideo'],
  albums: ['album', 'album'], 'library-albums': ['album', 'album'], playlists: ['playlist', 'playlist'], 'library-playlists': ['playlist', 'playlist'], stations: ['mix', 'station'],
};

export function parse(n: Node): Item | null {
  const a = n?.attributes;
  if (!a || !ID.test(n.id ?? '')) return null;
  if (n.type === 'artists' || n.type === 'library-artists') {
    const real = n.type === 'artists' ? n : rel(n, 'catalog')[0];
    if (!a.name || !real) return null;
    const c = real.attributes ?? a;
    return item({ id: real.id, kind: 'artist', title: c.name ?? a.name, subtitle: 'Artist', artwork: picture(c.artwork), saved: c.inFavorites ?? null, open: { type: 'artists', id: real.id }, save: { type: 'artists', id: real.id } });
  }
  if (n.type === 'apple-curators' || n.type === 'curators') {
    const art = a.editorialArtwork?.subscriptionCover ?? a.artwork;
    return a.name && n.type === 'apple-curators' ? item({ id: n.id, kind: 'other', title: a.name, artwork: picture(art), tint: colour(art), open: { type: 'apple-curators', id: n.id } }) : null;
  }
  const [kind, plays] = KINDS[n.type] ?? [];
  if (!kind || !a.name) return null;
  // Something of the listener's own also has a number in the catalogue, unless it was uploaded.
  const real = rel(n, 'catalog')[0], catalogue: string | null = own(n.id) ? (real?.id ?? a.playParams?.catalogId ?? a.playParams?.globalId ?? null) : n.id;
  const people = artists(real?.attributes ? real : n), names = a.artistName ?? '';
  const can = a.playParams && !(a.isPrerelease && !a.playParams), saved = own(n.id) ? true : (a.inLibrary ?? null);
  const base = { id: catalogue && (kind === 'track' || kind === 'album') ? catalogue : n.id, kind, title: a.name as string, artists: people, artwork: picture(a.artwork ?? real?.attributes?.artwork), explicit: a.contentRating === 'explicit', saved, play: can ? ({ set: { [plays!]: n.id } } satisfies Start) : null };
  const save = kind !== 'mix' ? { type: n.type, id: n.id } : null;
  if (kind === 'track' || kind === 'video') {
    const album = rel(real?.attributes ? real : n, 'albums')[0];
    return item({ ...base, subtitle: names, album: a.albumName ? { name: a.albumName, id: album && !own(album.id) ? album.id : null } : null, duration: a.durationInMillis > 0 ? a.durationInMillis / 1000 : null, save, entry: null });
  }
  const open = kind === 'mix' ? null : { type: n.type, id: n.id }, motion = moving(n);
  if (kind === 'album') return item({ ...base, motion, subtitle: dotted(names, year(a.releaseDate)), open, save });
  if (kind === 'mix') return item({ ...base, artists: [], subtitle: a.isLive ? 'Live radio' : 'Station' });
  return item({ ...base, motion, id: n.id, artists: [], subtitle: a.curatorName ?? (n.type === 'library-playlists' ? (a.canEdit ? 'Your playlist' : 'Playlist') : 'Playlist'), editable: n.type === 'library-playlists' && a.canEdit === true, open, save });
}
/** Which English a country's Apple Music speaks when its own language is another one. */
export const speech = (a: { defaultLanguageTag?: string; supportedLanguageTags?: string[] } | undefined): string => (/^en/.test(a?.defaultLanguageTag ?? 'en') ? '' : a?.supportedLanguageTags?.find((t) => /^en(-[A-Z]{2})?$/.test(t)) ?? '');
export const list = (l: Node): Item[] => (Array.isArray(l) ? l : l?.data ?? []).flatMap((n: Node) => parse(n) ?? []);

const GO_ON = 50;
/** Loose songs, such as search results, play on through the list they stand in. */
export function loose(items: Item[]): Item[] {
  const ids = items.flatMap((i) => (i.kind === 'track' ? [(i.play as Start | null)?.set.song as string | undefined] : [])).filter((x): x is string => !!x);
  return items.map((i) => {
    const id = i.kind === 'track' ? ((i.play as Start | null)?.set.song as string | undefined) : undefined, n = id ? ids.indexOf(id) : -1;
    return n < 0 ? i : { ...i, play: { set: { songs: ids.slice(n, n + GO_ON) } } satisfies Start };
  });
}
/** Songs of an album or playlist play inside it. `from` is where this part of the list begins. */
export const inside = (what: Record<string, string>, rows: Node[], from = 0): Item[] => rows.flatMap((n: Node, k: number) => {
  const i = parse(n);
  return i ? [{ ...i, play: i.play ? ({ set: what, at: from + k } satisfies Start) : null, entry: own(n.id) ? n.id : null }] : [];
});

export const page = (p: Partial<Page>): Page => ({ album: null, header: null, banner: null, description: '', facts: [], filters: [], sections: [], more: null, message: null, ...p });
export interface Next { next: string; set?: Record<string, string>; from?: number; title?: string }
export const token = (n: Next): string => JSON.stringify(n);
export const whole = (title: string, open: Record<string, unknown>): Item => item({ id: '', kind: 'other', title, open: { ...open, title } });
export function section(title: string, layout: Section['layout'], items: Item[], all: Item | null = null): Section[] {
  return items.length ? [{ title, layout, items: layout === 'links' ? items : loose(items), all }] : [];
}
const shelf = (items: Item[]): Section['layout'] => (items.every((i) => i.kind === 'track') ? 'list' : items.every((i) => i.kind === 'other') ? 'links' : 'shelf');

const lengthOf = (rows: Item[]) => {
  const m = Math.round(rows.reduce((s, i) => s + (i.duration ?? 0), 0) / 60);
  return m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m} min`;
};
const text = (html: unknown) => (typeof html === 'string' ? html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim() : '');
const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

/** An album or playlist, from the catalogue or from the listener's own collection. */
export function parseSet(n: Node): Page | null {
  const header = parse(n), a = n?.attributes;
  if (!header) return null;
  const real = rel(n, 'catalog')[0], c = real?.attributes ?? a, what = (header.play as Start | null)?.set as Record<string, string> | undefined ?? { [header.kind]: n.id };
  const tracks = n.relationships?.tracks, raw: Node[] = tracks?.data ?? [], rows = inside(what, raw), isAlbum = header.kind === 'album';
  const total = a.trackCount ?? raw.length, views = n.views ?? real?.views ?? {};
  const first = tracks?.next ? token({ next: tracks.next, set: what, from: raw.length }) : null;
  return page({
    album: !isAlbum ? null : album({
      form: c.isSingle ? 'Single' : / - EP$/.test(c.name ?? '') ? 'EP' : c.isCompilation ? 'Compilation' : 'Album', released: dayOf(c.releaseDate), genre: c.genreNames?.[0] ?? null, label: c.recordLabel || null, copyright: c.copyright || null,
      count: total || null, duration: first ? null : rows.reduce((s, i) => s + (i.duration ?? 0), 0) || null,
    }),
    header, description: text(c.editorialNotes?.standard ?? c.editorialNotes?.short ?? a.description?.standard ?? a.description?.short),
    facts: isAlbum
      ? [dotted(c.genreNames?.[0], year(c.releaseDate)), `${total} ${total === 1 ? 'song' : 'songs'}, ${lengthOf(rows)}`, c.releaseDate?.length === 10 ? day(c.releaseDate) : '', c.copyright ?? ''].filter(Boolean)
      : [first ? '' : `${raw.length} ${raw.length === 1 ? 'song' : 'songs'}, ${lengthOf(rows)}`, a.lastModifiedDate ? `Updated ${day(a.lastModifiedDate.slice(0, 10))}` : ''].filter(Boolean),
    sections: [
      ...(rows.length ? [{ title: '', layout: 'list' as const, items: rows, all: null }] : []),
      ...['related-videos', 'other-versions', 'more-by-artist', 'you-might-also-like', 'appears-on'].flatMap((k) => section(views[k]?.attributes?.title ?? '', 'shelf', list(views[k]))),
      ...(isAlbum ? [] : section('Featured artists', 'shelf', list(n.relationships?.['featured-artists']))),
    ],
    more: first, message: rows.length ? null : isAlbum ? null : 'This playlist is empty.',
  });
}

const VIEWS: [string, Section['layout']][] = [
  ['latest-release', 'shelf'], ['top-songs', 'list'], ['full-albums', 'shelf'], ['singles', 'shelf'], ['top-music-videos', 'shelf'], ['featured-playlists', 'shelf'], ['live-albums', 'shelf'], ['compilation-albums', 'shelf'], ['appears-on-albums', 'shelf'], ['similar-artists', 'shelf'],
];
export const ARTIST_VIEWS = VIEWS.map(([v]) => v).join();
export function parseArtist(n: Node): Page | null {
  const header = parse(n), a = n?.attributes;
  if (!header) return null;
  const songs = loose(list(n.views?.['top-songs'])), wide = a.editorialArtwork?.bannerUber ?? a.editorialArtwork?.superHeroWide ?? a.hero?.[0]?.content?.[0]?.artwork;
  return page({
    header: { ...header, play: (songs[0]?.play as Item['play']) ?? null },
    banner: picture(wide, 1600, Math.round(1600 * Math.min(1, (wide?.height || 1) / (wide?.width || 1)))), description: text(a.artistBio),
    facts: [a.origin ? `From ${a.origin}` : '', a.bornOrFormed ? `${a.isGroup === false ? 'Born' : 'Born or formed'} ${/^\d{4}-\d\d-\d\d$/.test(a.bornOrFormed) ? day(a.bornOrFormed) : a.bornOrFormed}` : '', a.genreNames?.[0] ?? ''].filter(Boolean),
    sections: VIEWS.flatMap(([k, layout]) => { const v = n.views?.[k], title = v?.attributes?.title ?? ''; return section(title, layout, list(v), v?.next ? whole(title, { list: v.href ?? v.next.split('?')[0] }) : null); }),
  });
}

/** Pages made by Apple's editors: New, Radio, a genre. Banners and links to elsewhere are left out. */
export function parseGrouping(n: Node): Page {
  const parts: Node[] = rel(n, 'tabs').flatMap((t: Node) => rel(t, 'children'));
  const sections = parts.flatMap((p) => {
    const inner = rel(p, 'contents').length ? list(rel(p, 'contents')) : rel(p, 'children').flatMap((c: Node) => list(rel(c, 'contents')).slice(0, 1).map((i) => ({ ...i, artwork: i.artwork ?? picture(c.attributes?.artwork) })));
    const seen = new Set<string>(), items = inner.filter((i) => !seen.has(i.kind + i.id) && !!seen.add(i.kind + i.id)), title: string = p.attributes?.name ?? '', room = rel(p, 'room')[0]?.id;
    return title || !rel(p, 'contents').length ? section(title || 'Highlights', shelf(items), items, room && /^\d+$/.test(room) && title ? whole(title, { room }) : null) : [];
  });
  // Radio names its stations twice: as banners, and as what is on air.
  const shown = sections.filter((x, n) => x.title !== 'Highlights' || !sections.slice(0, n).some((y) => y.title === 'Highlights' && y.items[0].id === x.items[0].id));
  return page({ sections: shown, message: shown.length ? null : 'Apple Music shows nothing here yet.' });
}
/** "Home" of a listener, and the categories below the search field. */
export function parseRecommendations(d: Node): Section[] {
  return (d?.data ?? []).flatMap((r: Node) => {
    const items = list(rel(r, 'contents')), title = r.attributes?.title?.stringForDisplay ?? r.attributes?.reason?.stringForDisplay ?? '';
    return section(title, shelf(items), items);
  });
}

const FOUND: [string, string, Section['layout']][] = [['artists', 'Artists', 'shelf'], ['albums', 'Albums', 'shelf'], ['songs', 'Songs', 'list'], ['playlists', 'Playlists', 'shelf'], ['music-videos', 'Music Videos', 'shelf'], ['stations', 'Radio Stations', 'shelf']];
export const TYPES = FOUND.map(([k, label]) => ({ type: k, label }));
export function parseSearch(d: Node, only: string): Page {
  const r = d?.results ?? {};
  if (only) {
    const [, , layout] = FOUND.find(([k]) => k === only)!, items = list(r[only]);
    return page({ sections: section('', layout === 'list' ? 'list' : 'grid', items), more: r[only]?.next ? token({ next: r[only].next }) : null, message: items.length ? null : 'No results found on Apple Music.' });
  }
  const sections = [...section('Top Results', 'list', list(r.topResults ?? r.top)), ...FOUND.flatMap(([k, title, layout]) => section(title, layout, list(r[k])))];
  return page({ sections, message: sections.length ? null : 'No results found on Apple Music.' });
}

export function parseCredits(d: Node): Credit[] {
  return (d?.data ?? []).flatMap((g: Node) => rel(g, 'credit-artists')).reduce((all: Credit[], p: Node) => {
    for (const role of p.attributes?.roleNames ?? []) {
      const had = all.find((c) => c.role === role);
      if (!had) all.push({ role, names: [p.attributes.name] });
      else if (!had.names.includes(p.attributes.name)) had.names.push(p.attributes.name);
    }
    return all;
  }, []);
}

/** "1:02.345", "62.3s" or "62.3" to seconds. */
export function clock(t: string | null): number | null {
  const m = /^(?:(?:(\d+):)?(\d+):)?(\d+(?:\.\d+)?)s?$/.exec(t ?? '');
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3]) : null;
}
/** The words of a line with their times, or nothing when Apple times only the line. */
function wordsOf(p: Element, text: string): LyricWord[] | undefined {
  const words: LyricWord[] = [], tidy = (t: string | null) => (t ?? '').replace(/\s+/g, ' ');
  const visit = (n: Node) => {
    for (const c of n.childNodes) {
      const at = c.nodeType === 1 ? clock(c.getAttribute('begin')) : null, end = c.nodeType === 1 ? clock(c.getAttribute('end')) : null;
      if (c.nodeType === 1 && ![...c.childNodes].some((x: Node) => x.nodeType === 1)) { if (at !== null && end !== null) words.push({ at, end: Math.max(at, end), text: tidy(c.textContent) }); }
      else if (c.nodeType === 1) visit(c);
      else if (words.length && tidy(c.textContent) === ' ') words[words.length - 1].text += ' ';
    }
  };
  visit(p);
  // Never a guess: without a time for every word there are none.
  return words.length > 1 && words.map((w) => w.text).join('').replace(/\s+/g, ' ').trim() === text ? words : undefined;
}
/** Apple sends lyrics as TTML: one <p> for a line, sometimes one <span> for a word. Background voices stand in a span of their own. */
export function parseLyrics(ttml: unknown): Lyrics | null {
  if (typeof ttml !== 'string' || !ttml) return null;
  const doc = new DOMParser().parseFromString(ttml, 'text/xml'), timed = !/timing="none"/i.test(ttml.slice(0, 600));
  const lines = [...doc.getElementsByTagName('p')].map((p): LyricLine => {
    const text = (p.textContent ?? '').replace(/\s+/g, ' ').trim(), at = timed ? clock(p.getAttribute('begin')) : null, words = at === null ? undefined : wordsOf(p, text);
    return words ? { at, text, words } : { at, text };
  }).filter((l) => l.text);
  if (!lines.length) return null;
  return { lines: lines.every((l) => l.at !== null) ? lines : lines.map((l) => ({ at: null, text: l.text })), source: 'Apple Music' };
}
