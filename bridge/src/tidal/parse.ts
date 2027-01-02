// Turns the data TIDAL's own page loads into TAORUS types. No DOM access here.
import type { Credit, Item, Link, Lyrics, Page, Section, Suggestions } from '../../../shared';
import { parseLrc } from '../../../shared/lrc';
import { album, dayOf, item } from '../runtime';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

export const image = (id: unknown, size = '640x640'): string | null =>
  typeof id === 'string' && /^[0-9a-f-]{36}$/i.test(id) ? `https://resources.tidal.com/images/${id.replace(/-/g, '/')}/${size}.jpg` : null;

/** A playlist's own picture, in the order TIDAL prefers them. None means TIDAL builds one from its tracks. */
export function playlistImage(n: Node): string | null {
  const custom: unknown = n.customImageUrl;
  if (typeof custom === 'string' && /^https:\/\/([\w-]+\.)*tidal\.com\//.test(custom)) return custom;
  // Playlists come in other sizes than albums, so their address must look different.
  return image(n.squareImage, '750x750') ?? image(n.image, '1080x720');
}

/** Videos carry `imageId` where tracks carry an album, and mostly say what they are. */
const isVideo = (raw: Node, n: Node) =>
  /^video$/i.test(raw?.type ?? '') || /^video$/i.test(n.contentType ?? '') || n.type === 'Music Video' || !!n.imageId || (n.album == null && !!n.image);

const artists = (n: Node): Link[] =>
  (n.artists ?? (n.artist ? [n.artist] : [])).filter((a: Node) => a?.name).map((a: Node) => ({ name: a.name, id: a.id ? String(a.id) : null }));
const names = (l: Link[]) => l.map((a) => a.name).join(', ');
const titled = (n: Node) => (n.version ? `${n.title} (${n.version})` : n.title);

const QUALITY: Record<string, string> = { HI_RES_LOSSLESS: 'Max', LOSSLESS: 'High', HIGH: 'Low', LOW: 'Low' };
const quality = (n: Node): string | null => {
  const tags: string[] = n.mediaMetadata?.tags ?? [];
  return QUALITY[tags.includes('HIRES_LOSSLESS') ? 'HI_RES_LOSSLESS' : n.audioQuality] ?? null;
};

/** Recognises an entity by its shape, because each TIDAL list labels them differently. */
export function parseEntity(raw: Node): Item | null {
  const n = raw?.item?.id || raw?.item?.uuid ? raw.item : raw?.data?.id || raw?.data?.uuid ? raw.data : raw;
  if (!n || typeof n !== 'object') return null;
  if (n.uuid && n.title) {
    const by = (n.promotedArtists ?? []).filter((a: Node) => a.name).map((a: Node) => a.name).join(', ');
    return item({
      id: n.uuid, kind: 'playlist', title: n.title, artwork: playlistImage(n), duration: n.duration ?? null,
      subtitle: by || (n.numberOfTracks ? `${n.numberOfTracks} tracks` : ''), play: { path: `/playlist/${n.uuid}` }, open: { path: `/playlist/${n.uuid}` }, save: { type: 'playlist' },
    });
  }
  if (n.id === undefined || n.id === null) return null;
  const id = String(n.id);
  if (n.mixImages || n.mixType || /MIX/.test(raw?.type ?? '')) {
    // The largest has 1500 points, five times what a tile needs, and its address cannot be changed.
    const sizes = Array.isArray(n.mixImages) ? n.mixImages : [];
    const pic = (sizes.find((x: Node) => x?.width >= 640) ?? sizes.at(-1))?.url ?? n.images?.MEDIUM?.url ?? n.images?.LARGE?.url ?? null;
    return item({
      id, kind: 'mix', title: n.title ?? n.titleTextInfo?.text ?? 'Mix', subtitle: n.subTitle ?? n.subtitleTextInfo?.text ?? '',
      artwork: typeof pic === 'string' && pic.startsWith('https://') ? pic : null, play: { path: `/mix/${id}` }, open: { path: `/mix/${id}` }, save: { type: 'mix' },
    });
  }
  if (n.title && (n.numberOfTracks !== undefined || n.cover) && !n.album && !isVideo(raw, n)) {
    const by = artists(n);
    return item({
      id, kind: 'album', title: titled(n), artists: by, subtitle: [names(by), (n.releaseDate ?? '').slice(0, 4)].filter(Boolean).join(' \u2022 '),
      artwork: image(n.cover), duration: n.duration ?? null, explicit: !!n.explicit, quality: quality(n),
      play: { path: `/album/${id}` }, open: { path: `/album/${id}` }, save: { type: 'album' },
    });
  }
  if (n.title && n.duration !== undefined) {
    const by = artists(n), video = isVideo(raw, n);
    const album = n.album?.id ? { id: String(n.album.id), name: n.album.title } : null;
    return item({
      id, kind: video ? 'video' : 'track', title: titled(n), artists: by, album, subtitle: names(by),
      artwork: video ? image(n.imageId ?? n.image, '1080x720') : image(n.album?.cover), duration: n.duration, explicit: !!n.explicit,
      quality: video ? null : quality(n),
      // TIDAL shows a track on its album page, so playback starts from there.
      play: { path: `/${video ? 'video' : 'track'}/${id}`, trackId: id }, save: { type: video ? 'video' : 'track' },
      entry: n.itemUuid ?? null,
    });
  }
  if (n.name) {
    return item({
      id, kind: 'artist', title: n.name, subtitle: 'Artist', artwork: image(n.picture, '480x480') ?? image(n.selectedAlbumCoverFallback), // A cover does not come in the size of a portrait.
      open: { path: `/artist/${id}` }, save: { type: 'artist' },
    });
  }
  return null;
}

function section(title: string, raw: Node[], all: Item | null = null): Section | null {
  const items = (raw ?? []).map(parseEntity).filter((i): i is Item => !!i);
  if (!items.length) return null;
  const rows = items.filter((i) => i.kind === 'track').length > items.length / 2;
  return { title, layout: rows ? 'list' : 'shelf', items, all };
}

/** TIDAL's own address for the full version of a list. */
const allOf = (title: string, path: unknown): Item | null =>
  typeof path === 'string' && /^[\w/-]+(\?[\w=&%.-]*)?$/.test(path) ? item({ id: path, kind: 'other', title, open: { path: `/view/${path}` } }) : null;

const blank = (): Page => ({ album: null, header: null, banner: null, description: '', facts: [], filters: [], sections: [], more: null, message: null });
const keep = (list: (Section | null)[]) => list.filter((s): s is Section => !!s);

export function parseSearch(raw: Node): Page {
  const top = section('Top results', (raw.topHits ?? []).slice(0, 20).map((h: Node) => h.value));
  if (top) top.layout = 'list';
  const group = (title: string, key: string, max: number) => section(title, (raw[key]?.items ?? []).slice(0, max));
  const sections = keep([
    top, group('Tracks', 'tracks', 20), group('Albums', 'albums', 20), group('Artists', 'artists', 20), group('Playlists', 'playlists', 20), group('Videos', 'videos', 20),
  ]);
  return { ...blank(), sections, message: sections.length ? null : 'No results found on TIDAL.' };
}

const FORMS: Record<string, string> = { ALBUM: 'Album', SINGLE: 'Single', EP: 'EP', COMPILATION: 'Compilation' };
const day = (d: unknown) => { const known = dayOf(d); return known?.length === 10 ? new Date(`${known}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : known ?? ''; };
const length = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  return h ? `${h} hr ${m} min` : `${m} min`;
};

/** Genres and moods: names that lead to pages, without artwork. */
function linkSection(m: Node): Section | null {
  const items = (m.pagedList?.items ?? []).flatMap((l: Node) => {
    const to = l.title && allOf(l.title, l.apiPath);
    return to ? [to] : [];
  });
  return items.length ? { title: m.title ?? '', layout: 'links', items, all: null } : null;
}

/** Album, mix and similar pages made of rows and modules. */
export function parseModules(raw: Node): Page {
  const page = blank();
  for (const row of raw.rows ?? []) {
    for (const m of row.modules ?? []) {
      if (m.album) {
        page.header = parseEntity(m.album);
        page.facts = [`${m.album.numberOfTracks} tracks, ${length(m.album.duration ?? 0)}`, day(m.album.releaseDate), m.album.copyright ?? ''].filter(Boolean);
        page.album = album({ form: FORMS[m.album.type] ?? null, released: dayOf(m.album.releaseDate), copyright: m.album.copyright || null, count: m.album.numberOfTracks || null, duration: m.album.duration || null });
        page.description = m.description ?? '';
      } else if (m.mix) {
        page.header = parseEntity({ ...m.mix, mixType: m.mix.mixType ?? 'MIX' });
      } else {
        const links = m.type === 'PAGE_LINKS_CLOUD' || m.type === 'PAGE_LINKS' ? linkSection(m) : null;
        const s = links ?? section(m.title ?? '', m.pagedList?.items ?? m.highlights ?? [], allOf(m.title ?? '', m.showMore?.apiPath));
        if (s) page.sections.push(s);
      }
    }
  }
  return page;
}

export function parseAlbumCredits(raw: Node): Credit[] {
  const list = (raw.rows ?? []).flatMap((r: Node) => r.modules ?? []).find((m: Node) => m.credits)?.credits?.items ?? [];
  return list.map((c: Node) => ({ role: c.type, names: (c.contributors ?? []).map((p: Node) => p.name).filter(Boolean) })).filter((c: Credit) => c.names.length);
}

const LAYOUTS: Record<string, Section['layout']> = { SHORTCUT_LIST: 'shortcuts', COMPACT_GRID_CARD: 'grid' };

/** Home feed and artist pages: a list of titled sections. */
export function parseFeed(raw: Node): Page {
  const page = blank();
  const data = raw.item?.data;
  if (raw.type === 'ARTIST' && data) {
    page.header = parseEntity(data);
    const count = raw.header?.followersAmount;
    if (count) page.facts = [`${Number(count).toLocaleString('en')} followers`];
    page.description = typeof raw.header?.biography?.text === 'string' ? raw.header.biography.text.replace(/\[\/?wimpLink[^\]]*\]/g, '') : '';
  }
  page.sections = keep((raw.items ?? raw.sections ?? []).map((i: Node) => {
    const s = section(i.title ?? i.titleTextInfo?.text ?? '', i.items ?? [], allOf(i.title ?? '', i.viewAll));
    if (s && LAYOUTS[i.type]) s.layout = LAYOUTS[i.type];
    return s;
  }));
  return page;
}

/** Library lists, whose exact shape has not been confirmed with an account yet. */
export function parseLibrary(raws: Node[]): Page {
  const seen = new Map<string, Item>();
  const visit = (n: Node, depth: number) => {
    if (!n || typeof n !== 'object' || depth > 8 || seen.size > 500) return;
    if (!Array.isArray(n)) {
      const hit = parseEntity(n);
      if (hit) return void seen.set(hit.kind + hit.id, hit);
    }
    Object.values(n).forEach((c) => visit(c, depth + 1));
  };
  raws.forEach((r) => visit(r, 0));
  const items = [...seen.values()];
  const of = (title: string, kind: Item['kind']) => section(title, items.filter((i) => i.kind === kind));
  const sections = keep([of('Playlists', 'playlist'), of('Albums', 'album'), of('Artists', 'artist'), of('Tracks', 'track'), of('Videos', 'video'), of('Mixes', 'mix')]);
  return { ...blank(), sections, message: sections.length ? null : 'TIDAL showed nothing here yet.' };
}

/** Every track and video in an answer, kept in TIDAL's own shape so its player can be handed them back. */
export function collectTracks(raw: Node, into: Map<string, Node>): void {
  const visit = (n: Node, depth: number) => {
    if (!n || typeof n !== 'object' || depth > 10) return;
    if (!Array.isArray(n) && n.id && n.title && n.duration !== undefined && (n.album?.id || isVideo(null, n))) {
      into.delete(String(n.id));
      into.set(String(n.id), n);
      return;
    }
    Object.values(n).forEach((c) => visit(c, depth + 1));
  };
  visit(raw, 0);
  while (into.size > 3000) into.delete(into.keys().next().value!);
}

export function parseLyrics(raw: Node): Lyrics | null {
  const n = raw?.data?.attributes ?? raw?.attributes ?? raw;
  const timed = parseLrc(n?.subtitles ?? n?.lrcText ?? '');
  const plain: string = n?.lyrics ?? n?.text ?? '';
  const by = n?.lyricsProvider ?? n?.provider?.name;
  const lines = timed.length ? timed : typeof plain === 'string' && plain ? plain.split(/\r?\n/).map((t) => ({ at: null, text: t })) : [];
  return lines.length ? { lines, source: by ? `Lyrics from ${String(by).toLowerCase() === 'musixmatch' ? 'Musixmatch' : by}` : null } : null;
}

/** Credits of one track. TIDAL lists them either by role or by person. */
export function parseTrackCredits(raw: Node): Credit[] {
  const list: Node[] = Array.isArray(raw) ? raw : (raw?.credits ?? raw?.items ?? []);
  const roles = new Map<string, string[]>();
  for (const c of list) {
    const role: string = c?.type ?? c?.role;
    const people: string[] = c?.contributors ? c.contributors.map((p: Node) => p.name) : [c?.name];
    if (role) roles.set(role, [...new Set([...(roles.get(role) ?? []), ...people.filter(Boolean)])]);
  }
  return [...roles].filter(([, names]) => names.length).map(([role, names]) => ({ role, names }));
}

/** TIDAL uses three page shapes. Each is known by what it holds. */
/** True for an artist's whole page. TIDAL also answers the same address with a short record of a name and links. */
export const isArtistPage = (raw: Node): boolean => {
  if (!raw || typeof raw !== 'object' || raw.data?.type === 'artists') return false;
  const page = parseAny(raw);
  return page.sections.length > 0 && (!!raw.rows || raw.type === 'ARTIST' || !!page.header);
};

export function parseAny(raw: Node): Page {
  if (raw?.rows) return parseModules(raw);
  const parts = raw?.items ?? raw?.sections ?? [];
  if (raw?.type === 'ARTIST' || parts.some((p: Node) => Array.isArray(p?.items))) return parseFeed(raw);
  return parseLibrary([raw]);
}

/** What TIDAL's own search menu shows: past searches, proposed ones and direct matches, in its order. */
export function parseSuggestions(raw: Node): Suggestions {
  const words = (list: Node, past: boolean) => (list ?? []).flatMap((s: Node) => (typeof s?.query === 'string' && s.query ? [{ text: s.query as string, past, forget: null }] : []));
  const items = (raw?.directHits ?? []).map((h: Node) => parseEntity(h?.value ?? h)).filter((i: Item | null): i is Item => !!i);
  return { searches: [...words(raw?.history, true), ...words(raw?.suggestions, false)], items };
}

/** How TIDAL's player wants an item handed back. */
export const typeOf = (raw: Node): 'video' | 'track' => (isVideo(null, raw) ? 'video' : 'track');

/** What a search found by exactly this artist, never by another of the same name. */
export function byArtist(found: Page, id: string): Page {
  const sections = found.sections.map((s) => ({ ...s, items: s.items.filter((i) => i.kind !== 'artist' && i.artists.some((a) => a.id === id)) })).filter((s) => s.items.length);
  const all = sections.filter((s) => s.title !== 'Top results');
  return { ...blank(), sections: all.length ? all : sections };
}
