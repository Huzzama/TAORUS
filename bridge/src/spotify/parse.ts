// Turns the data Spotify's own page loads into TAORUS types. No DOM access here.
// The same thing comes in two shapes: as the page receives it (__typename,
// sources) and as the page's own services hand it on (images, milliseconds).
import type { Item, Link, Lyrics, Page, Section } from '../../../shared';
import { album, dayOf, item } from '../runtime';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

export const URI = /^spotify:(track|album|artist|playlist):([0-9A-Za-z]{22})$/;
export const idOf = (uri: unknown): string | null => URI.exec(String(uri ?? ''))?.[2] ?? null;

/** Spotify's own picture servers and no others. */
const HOST = /^https:\/\/(?:[\w-]+\.)*(?:scdn\.co|spotifycdn\.com)\//;
type Source = { url?: string; width?: number | null; maxWidth?: number | null };
/** The smallest picture that is large enough for a cover, or the largest there is. */
export function picture(sources: unknown): string | null {
  const all = (Array.isArray(sources) ? sources as Source[] : []).filter((s) => HOST.test(s?.url ?? '')).map((s) => ({ url: s.url!, width: s.width ?? s.maxWidth ?? 0 })).sort((a, b) => a.width - b.width);
  return (all.find((s) => s.width >= 600) ?? all.at(-1))?.url ?? null;
}

const links = (l: Node): Link[] => (Array.isArray(l) ? l : l?.items ?? []).flatMap((a: Node) => {
  const name = a?.profile?.name ?? a?.name;
  return typeof name === 'string' && name ? [{ name, id: idOf(a.uri) }] : [];
});
const names = (l: Link[]) => l.map((a) => a.name).join(', ');
const year = (d: Node): string => String(d?.year ?? /^\d{4}/.exec(d?.isoString ?? '')?.[0] ?? '');
export const dotted = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' \u2022 ');
const number = (n: unknown) => Number(n).toLocaleString('en-US');
const count = (n: unknown, one: string, many: string) => (Number(n) > 0 ? `${number(n)} ${Number(n) === 1 ? one : many}` : '');
/** Titles come as the page shows them, or as { transformedLabel }. */
const label = (t: Node): string => (typeof t === 'string' ? t : t?.transformedLabel ?? '');
const saved = (v: unknown) => (typeof v === 'boolean' ? v : null);
const TYPE: Record<string, string> = { ALBUM: 'Album', SINGLE: 'Single', EP: 'EP', COMPILATION: 'Compilation' };

/** Playlist descriptions are HTML. Only the words are kept. */
export const words = (html: unknown): string => (typeof html === 'string' && html ? (new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '').trim() : '');

/** A song on its own. Lists give it a place with `inside`. */
export function parseEntity(raw: Node): Item | null {
  let n = raw;
  // Wrappers: { item }, { track }, { content }, { data }, in any order.
  for (let k = 0; k < 4 && n && typeof n === 'object' && !(URI.test(n.uri ?? '') && (n.name || n.profile)); k++) n = n.data ?? n.content ?? n.item ?? n.track ?? null;
  const [uri, kind, id] = URI.exec(n?.uri ?? '') ?? [];
  if (!uri) return null;
  const open = { path: `/${kind}/${id}` }, play = { context: uri }, save = { uri };
  if (kind === 'track') {
    // A music video is a separate entry. Without a player for it here, it is left out.
    if (!n.name || n.mediaType === 'VIDEO' || n.mediaType === 'video') return null;
    const artists = links(n.artists ?? n.firstArtist), album = n.albumOfTrack ?? n.album, ms = n.duration?.totalMilliseconds ?? n.trackDuration?.totalMilliseconds ?? n.duration?.milliseconds;
    const can = n.playability?.playable ?? n.isPlayable ?? true;
    return item({
      id: id!, kind: 'track', title: n.name, subtitle: names(artists), artists, album: album?.name ? { name: album.name, id: idOf(album.uri) } : null,
      artwork: picture(album?.coverArt?.sources ?? album?.images ?? n.images), duration: ms > 0 ? ms / 1000 : null,
      explicit: n.contentRating?.label === 'EXPLICIT' || n.isExplicit === true || n.metadata?.is_explicit === 'true', saved: saved(n.saved), plays: Number(n.playcount) || null, play: can ? { context: uri, uri } : null, save,
    });
  }
  if (kind === 'album') {
    if (!n.name) return null;
    const artists = links(n.artists);
    return item({ id: id!, kind: 'album', title: n.name, artists, subtitle: dotted(names(artists) || TYPE[n.type], year(n.date ?? n.release)), artwork: picture(n.coverArt?.sources ?? n.images), saved: saved(n.saved), open, save, play: n.playability?.playable === false ? null : play });
  }
  if (kind === 'artist') {
    const title = n.profile?.name ?? n.name;
    return title ? item({ id: id!, kind: 'artist', title, subtitle: 'Artist', artwork: picture(n.visuals?.avatarImage?.sources ?? n.images), saved: saved(n.saved), play, open, save }) : null;
  }
  if (!n.name) return null;
  const owner = n.ownerV2?.data?.name ?? n.owner?.displayName ?? n.owner?.name;
  const editable = n.currentUserCapabilities?.canEditItems ?? n.canAddTo ?? false;
  return item({ id: id!, kind: 'playlist', title: n.name, subtitle: owner ? `By ${owner}` : 'Playlist', artwork: picture(n.images?.items?.[0]?.sources ?? n.images), saved: saved(n.following), editable: editable === true, play, open, save });
}

const list = (l: Node): Item[] => (Array.isArray(l) ? l : l?.items ?? []).flatMap((n: Node) => parseEntity(n) ?? []);
const section = (title: string, layout: Section['layout'], items: Item[], all: string | null = null): Section[] =>
  (items.length ? [{ title, layout, items, all: all ? item({ id: all, kind: 'other', title, open: { path: all } }) : null }] : []);
export const page = (p: Partial<Page>): Page => ({ album: null, header: null, banner: null, description: '', facts: [], filters: [], sections: [], more: null, message: null, ...p });

/** Rows of a list know it, so that playing one song goes on with the others. */
export function inside(context: string, rows: Node[], own: Partial<Item> = {}): Item[] {
  return rows.flatMap((r) => {
    const i = parseEntity(r?.itemV2 ?? r);
    if (i?.kind !== 'track') return [];
    const uid = typeof r.uid === 'string' ? r.uid : null;
    return [{ ...i, ...(i.artwork ? {} : own), entry: uid, play: i.play && { context, uri: `spotify:track:${i.id}`, uid } }];
  });
}

const time = (ms: number) => {
  const m = Math.round(ms / 60_000), h = Math.floor(m / 60);
  return !(m > 0) ? '' : h ? `${h} hr ${m % 60} min` : `${m} min`;
};

/** How far a list has been read. `total` counts every row, also those TAORUS leaves out. */
export type Extent = { uri: string; read: number; total: number };

export function parseAlbum(d: Node): { page: Page; extent: Extent } | null {
  const a = d?.albumUnion, header = parseEntity(a);
  if (header?.kind !== 'album') return null;
  const rows: Node[] = a.tracksV2?.items ?? [], total = a.tracksV2?.totalCount ?? rows.length;
  const songs = inside(a.uri, rows, { artwork: header.artwork, album: { name: header.title, id: header.id } }).map((t) => ({ ...t, album: { name: header.title, id: header.id } }));
  const length = rows.length >= total ? time(rows.reduce((s, r) => s + (r.track?.duration?.totalMilliseconds ?? 0), 0)) : '';
  const rights = [...new Set<string>((a.copyright?.items ?? []).map((c: Node) => c.text).filter(Boolean))];
  const others = list(a.moreAlbumsByArtist?.items?.[0]?.discography?.popularReleasesAlbums).filter((x) => x.id !== header.id);
  return {
    extent: { uri: a.uri, read: rows.length, total },
    page: page({
      album: album({ form: TYPE[a.type] ?? null, released: dayOf(a.date?.isoString) ?? (a.date?.precision === 'YEAR' || a.date?.year ? dayOf(a.date?.year) : null), label: a.label || null, copyright: rights.join('\n') || null, count: total || null, duration: rows.length >= total ? rows.reduce((s, r) => s + (r.track?.duration?.totalMilliseconds ?? 0), 0) / 1000 || null : null }),
      header, facts: [TYPE[a.type], count(total, 'song', 'songs'), length, ...(rights.length ? rights : [a.label])].filter(Boolean),
      sections: [...section('', 'list', songs), ...section(`More by ${header.artists[0]?.name ?? 'this artist'}`, 'shelf', others)],
    }),
  };
}

export function parsePlaylist(d: Node): { page: Page; extent: Extent } | null {
  const p = d?.playlistV2, header = parseEntity(p);
  if (header?.kind !== 'playlist') return null;
  const rows: Node[] = p.content?.items ?? [], total = p.content?.totalCount ?? rows.length;
  return {
    extent: { uri: p.uri, read: rows.length, total },
    page: page({ header, description: words(p.description), facts: [count(p.followers, 'save', 'saves'), count(total, 'song', 'songs')].filter(Boolean), sections: section('', 'list', inside(p.uri, rows)), message: rows.length ? null : 'This playlist is empty.' }),
  };
}

export function parseArtist(d: Node): Page | null {
  const a = d?.artistUnion, header = parseEntity(a);
  if (header?.kind !== 'artist') return null;
  const c = a.discography ?? {}, r = a.relatedContent ?? {}, listeners = Number(a.stats?.monthlyListeners) || 0;
  const releases = (l: Node): Item[] => (l?.items ?? []).flatMap((x: Node) => parseEntity(x?.releases?.items?.[0]) ?? []);
  return page({
    header: { ...header, subtitle: listeners ? `${number(listeners)} monthly listeners` : 'Artist' },
    // The wide picture is the one Spotify itself puts behind the name.
    banner: picture(a.headerImage?.data?.sources),
    description: words(a.profile?.biography?.text),
    facts: [listeners && `${number(listeners)} monthly listeners`, count(a.stats?.followers, 'follower', 'followers'), a.stats?.worldRank > 0 && `#${a.stats.worldRank} in the world`].filter(Boolean) as string[],
    sections: [
      ...section('Popular', 'list', inside(a.uri, c.topTracks?.items ?? [])),
      ...section('Popular releases', 'shelf', list(c.popularReleasesAlbums)), ...section('Albums', 'shelf', releases(c.albums)), ...section('Singles and EPs', 'shelf', releases(c.singles)), ...section('Compilations', 'shelf', releases(c.compilations)),
      ...section(`Featuring ${header.title}`, 'shelf', list(r.featuringV2)), ...section('Fans also like', 'shelf', list(r.relatedArtists)), ...section('Appears on', 'shelf', releases(r.appearsOn)), ...section('Artist playlists', 'shelf', list(a.profile?.playlistsV2)),
    ],
  });
}

/** Home and "Show all". Rows of podcasts and other kinds stay empty and are left out. */
export function parseFeed(d: Node): Page {
  const all: Node[] = d?.home?.sectionContainer?.sections?.items ?? d?.homeSections?.sections ?? d?.browse?.sections?.items ?? [];
  const sections = all.flatMap((s) => {
    const items = list(s.sectionItems), id = /^spotify:section:(\w+)$/.exec(s.uri ?? '')?.[1];
    const short = s.data?.__typename === 'HomeShortsSectionData', part = d.home && id && s.sectionItems?.totalCount > s.sectionItems?.items?.length;
    return section(label(s.data?.title), short ? 'shortcuts' : d.homeSections ? 'grid' : d.browse && items.every((i) => i.kind === 'track') ? 'list' : 'shelf', items, part ? `/section/${id}` : null);
  });
  return page({ sections, message: sections.length ? null : 'Spotify shows nothing here yet.' });
}

/** The coloured tiles of "Browse all". */
export function parseBrowse(d: Node): Page {
  const tiles: Node[] = (d?.browseStart?.sections?.items ?? []).flatMap((s: Node) => s.sectionItems?.items ?? []);
  const items = tiles.flatMap((t) => {
    const id = /^spotify:page:(\w+)$/.exec(t.uri ?? '')?.[1], c = t.content?.data?.data?.cardRepresentation;
    return id && label(c?.title) ? [item({ id, kind: 'other', title: label(c.title), tint: /^#[0-9a-f]{6}$/i.test(c.backgroundColor?.hex ?? '') ? c.backgroundColor.hex : null, artwork: picture(c.artwork?.sources), open: { path: `/genre/${id}` } })] : [];
  });
  return page({ sections: section('Browse all', 'links', items), message: items.length ? null : 'Spotify shows nothing here yet.' });
}

const FOUND: [string, string, Section['layout']][] = [['tracksV2', 'Songs', 'list'], ['artists', 'Artists', 'shelf'], ['albumsV2', 'Albums', 'shelf'], ['playlists', 'Playlists', 'shelf']];
export function parseSearch(d: Node): Page {
  const s = d?.searchV2 ?? {}, top = list(s.topResultsV2?.itemsV2);
  const sections = [...section('Top result', 'shelf', top.slice(0, 1)), ...FOUND.flatMap(([key, title, layout]) => section(title, layout, list(s[key])))];
  return page({ sections, message: sections.length ? null : 'No results found on Spotify.' });
}
export const parseTop = (d: Node): Item[] => list(d?.searchV2?.topResultsV2?.itemsV2);

/** What the page's own library service hands out. Folders are opened, not shown. */
export const parseOwn = (l: Node): Item[] => list(l);

export function parseLyrics(l: Node): Lyrics | null {
  const rows: Node[] = Array.isArray(l?.lines) ? l.lines : [];
  const timed = l?.syncType === 'LINE_SYNCED' || l?.syncType === 'SYLLABLE_SYNCED';
  const lines = rows.filter((x) => typeof x?.words === 'string').map((x) => ({ at: timed ? Number(x.startTimeMs) / 1000 : null, text: x.words === '\u266a' ? '' : x.words }));
  if (!lines.some((x) => x.text)) return null;
  return { lines, source: l.providerDisplayName ? `Lyrics provided by ${l.providerDisplayName}` : 'Lyrics from Spotify' };
}
