// Turns the data Deezer's own page loads into TAORUS types. No DOM access here.
// Deezer answers in two shapes: an older one in capitals (SNG_ID, ALB_TITLE)
// and a newer one that names its types (__typename). Stream tokens and file
// details in the older one are never copied.
import type { Credit, Item, Link, LyricLine, Lyrics, Page, Section } from '../../../shared';
import { album, dayOf, item } from '../runtime';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

const ID = /^-?\d{1,20}$/;
const HOST = 'https://cdn-images.dzcdn.net/images';
export const image = (kind: string, id: unknown): string | null =>
  typeof id === 'string' && /^[0-9a-f]{32}(?:-[0-9a-f]{32}){0,3}$/.test(id) ? `${HOST}/${kind}/${id}/1000x1000-000000-80-0-0.jpg` : null;
/** The newer shape sends whole addresses, in several sizes. The biggest exists for all of them. */
const picture = (p: Node): string | null => {
  const m = /^https:\/\/cdn-images\.dzcdn\.net\/images\/(\w+)\/([0-9a-f-]{32,140})\//.exec((p?.large ?? p?.medium ?? p?.small)?.[0] ?? '');
  return m && image(m[1], m[2]);
};

/** Deezer writes biographies as HTML. Only the words are kept. */
export const words = (html: unknown): string => {
  if (typeof html !== 'string') return '';
  const box = new DOMParser().parseFromString(html.replace(/<\/p>|<br\s*\/?>/gi, '\n'), 'text/html');
  return (box.body.textContent ?? '').replace(/\n{2,}/g, '\n').trim();
};

const names = (l: Link[]) => l.map((a) => a.name).join(', ');
const link = (id: unknown, name: unknown): Link[] => (typeof name === 'string' && name ? [{ name, id: ID.test(String(id)) ? String(id) : null }] : []);
const people = (n: Node): Link[] => (n.contributors?.edges ?? []).filter((e: Node) => !e.roles || e.roles.some((r: string) => /MAIN|FEATURED/.test(r))).flatMap((e: Node) => link(e.node?.id, e.node?.name));
const year = (d: unknown) => (/^(?!0000)\d{4}/.exec(String(d ?? ''))?.[0] ?? '');
const dotted = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' \u2022 ');
const count = (n: unknown, one: string, many: string) => (Number(n) > 0 ? `${Number(n).toLocaleString('en-US')} ${Number(n) === 1 ? one : many}` : '');
const saved = (v: unknown) => (typeof v === 'boolean' ? v : null);
const place = (kind: string, id: string) => ({ play: { type: kind, id }, open: { path: `/${kind}/${id}` }, save: { type: kind } });

export function parseEntity(n: Node): Item | null {
  if (!n || typeof n !== 'object') return null;
  if (n.node !== undefined) return parseEntity(n.node);
  switch (n.__TYPE__ ?? n.__typename) {
    case 'song': {
      const id = String(n.SNG_ID), by = n.ARTISTS?.length ? n.ARTISTS.flatMap((a: Node) => link(a.ART_ID, a.ART_NAME)) : link(n.ART_ID, n.ART_NAME);
      if (!ID.test(id) || !n.SNG_TITLE) return null;
      return item({
        id, kind: 'track', title: n.VERSION ? `${n.SNG_TITLE} ${n.VERSION}` : n.SNG_TITLE, subtitle: names(by), artists: by,
        album: link(n.ALB_ID, n.ALB_TITLE)[0] ?? null, artwork: image('cover', n.ALB_PICTURE), duration: Number(n.DURATION) || null,
        explicit: n.EXPLICIT_LYRICS === '1' || n.EXPLICIT_TRACK_CONTENT?.EXPLICIT_LYRICS_STATUS === 1, play: { type: 'track', id }, save: { type: 'track' },
      });
    }
    case 'Track': {
      const id = String(n.id), by = people(n);
      if (!ID.test(id) || !n.title) return null;
      return item({
        id, kind: 'track', title: n.title, subtitle: names(by), artists: by, album: link(n.album?.id, n.album?.displayTitle)[0] ?? null,
        artwork: picture(n.album?.cover), duration: Number(n.duration) || null, explicit: !!n.isExplicit, saved: saved(n.isFavorite), play: { type: 'track', id }, save: { type: 'track' },
      });
    }
    case 'album': {
      const id = String(n.ALB_ID), by = n.ARTISTS?.length ? n.ARTISTS.flatMap((a: Node) => link(a.ART_ID, a.ART_NAME)) : link(n.ART_ID, n.ART_NAME);
      if (!ID.test(id) || !n.ALB_TITLE) return null;
      return item({
        id, kind: 'album', title: n.VERSION ? `${n.ALB_TITLE} ${n.VERSION}` : n.ALB_TITLE, artists: by, artwork: image('cover', n.ALB_PICTURE), duration: Number(n.DURATION) || null,
        subtitle: dotted(names(by), year(n.ORIGINAL_RELEASE_DATE) || year(n.PHYSICAL_RELEASE_DATE) || year(n.DIGITAL_RELEASE_DATE)), explicit: n.EXPLICIT_ALBUM_CONTENT?.EXPLICIT_LYRICS_STATUS === 1, ...place('album', id),
      });
    }
    case 'Album': {
      const id = String(n.id), by = people(n);
      if (!ID.test(id) || !n.displayTitle) return null;
      return item({
        id, kind: 'album', title: n.displayTitle, artists: by, subtitle: dotted(names(by), year(n.releaseDate ?? n.releaseDateAlbum)), artwork: picture(n.cover),
        duration: n.duration ?? null, explicit: !!(n.isExplicit ?? n.isExplicitAlbum), saved: saved(n.isFavorite), ...place('album', id),
      });
    }
    case 'artist': case 'Artist': {
      const id = String(n.ART_ID ?? n.id), title = n.ART_NAME ?? n.name;
      if (!ID.test(id) || !title) return null;
      return item({ id, kind: 'artist', title, subtitle: count(n.NB_FAN ?? n.fansCount, 'fan', 'fans'), artwork: n.ART_ID ? image('artist', n.ART_PICTURE) : picture(n.picture), saved: saved(n.isFavorite), ...place('artist', id) });
    }
    case 'playlist': {
      const id = String(n.PLAYLIST_ID);
      if (!ID.test(id) || !n.TITLE) return null;
      return item({
        id, kind: 'playlist', title: n.TITLE, artwork: image(n.PICTURE_TYPE === 'cover' ? 'cover' : 'playlist', n.PLAYLIST_PICTURE), duration: Number(n.DURATION) || null,
        subtitle: dotted(n.PARENT_USERNAME, count(n.NB_SONG, 'track', 'tracks')), saved: saved(n.IS_FAVORITE), ...place('playlist', id),
      });
    }
    case 'Playlist': {
      const id = String(n.id);
      if (!ID.test(id) || !n.title) return null;
      return item({ id, kind: 'playlist', title: n.title, artwork: picture(n.picture), subtitle: dotted(n.owner?.name, count(n.estimatedTracksCount, 'track', 'tracks')), saved: saved(n.isFavorite), ...place('playlist', id) });
    }
  }
  return null;
}

const list = (l: Node): Item[] => (l?.data ?? l?.edges ?? (Array.isArray(l) ? l : [])).flatMap((n: Node) => parseEntity(n) ?? []);
const section = (title: string, layout: Section['layout'], items: Item[], all: string | null = null): Section[] =>
  (items.length ? [{ title, layout, items, all: all && all.length ? item({ id: all, kind: 'other', title, open: { path: all } }) : null }] : []);
/** Every row knows its list, so that playing one song queues the others. */
export const inside = (type: string, id: string, items: Item[], from = 0) => items.map((i, k) => ({ ...i, play: { type, id, index: from + k, trackId: i.id } }));
const page = (p: Partial<Page>): Page => ({ album: null, header: null, banner: null, description: '', facts: [], filters: [], sections: [], more: null, message: null, ...p });

const time = (s: unknown) => {
  const m = Math.round(Number(s) / 60), h = Math.floor(m / 60);
  return !(m > 0) ? '' : h ? `${h} hr ${m % 60} min` : `${m} min`;
};

/** What the page holds for an album, artist or playlist when it is opened by its address. */
export function parseState(s: Node): Page | null {
  const d = s?.DATA, header = parseEntity(d);
  if (!header) return null;
  if (header.kind === 'album') {
    const by = String(d.PRODUCER_LINE || d.COPYRIGHT || '');
    return page({
      album: album({ released: dayOf(d.ORIGINAL_RELEASE_DATE) ?? dayOf(d.PHYSICAL_RELEASE_DATE) ?? dayOf(d.DIGITAL_RELEASE_DATE), label: d.LABEL_NAME || null, copyright: by || null, count: Number(d.NUMBER_TRACK) || null, duration: Number(d.DURATION) || null }),
      header, facts: [count(d.NUMBER_TRACK, 'track', 'tracks'), time(d.DURATION), d.LABEL_NAME, d.PRODUCER_LINE || d.COPYRIGHT].filter(Boolean),
      sections: [...section('', 'list', inside('album', header.id, list(s.SONGS))), ...section('Discography', 'shelf', list(s.ALBUMS).filter((a) => a.id !== header.id), header.artists[0]?.id ? `/artist/${header.artists[0].id}/discography` : null), ...section('Similar artists', 'shelf', list(s.RELATED_ARTISTS))],
    });
  }
  if (header.kind === 'playlist') {
    return page({ header, description: words(d.DESCRIPTION), facts: [time(d.DURATION), count(d.NB_FAN, 'fan', 'fans'), list(s.SONGS).length < Number(s.SONGS?.total ?? 0) ? `The first ${list(s.SONGS).length} are shown` : ''].filter(Boolean), sections: section('', 'list', inside('playlist', header.id, list(s.SONGS))) });
  }
  if (header.kind !== 'artist') return null;
  const at = `/artist/${header.id}`;
  return page({
    header, description: words(s.BIO?.BIO), facts: [header.subtitle].filter(Boolean),
    sections: [
      ...section('Top tracks', 'list', inside('artist', header.id, list(s.TOP)).slice(0, 10), `${at}/top_track`),
      ...section(s.HIGHLIGHT?.TITLE ?? '', 'shelf', [parseEntity(s.HIGHLIGHT?.ITEM)].filter((i): i is Item => !!i)),
      ...section('Discography', 'shelf', list(s.ALBUMS), `${at}/discography`),
      ...section('Playlists', 'shelf', [...list(s.SELECTED_PLAYLIST), ...list(s.RELATED_PLAYLIST)]),
      ...section('Similar artists', 'shelf', list(s.RELATED_ARTISTS), `${at}/related_artist`),
    ],
  });
}

/** All of an artist's top tracks. The artist page itself shows ten. */
export const parseTop = (s: Node): Item[] => (parseEntity(s?.DATA)?.kind === 'artist' ? inside('artist', String(s.DATA.ART_ID), list(s.TOP)) : []);
/** One part of a discography: albums, singles, live and so on arrive separately. */
export const parseDiscography = (d: Node): Item[] => list(d?.artist?.albums);

/** Search, in the order Deezer wants its kinds shown. Users, radio stations and podcasts are not music TAORUS can play. */
export function parseSearch(json: Node): Page {
  const s = json?.data?.instantSearch, r = s?.results ?? {}, best = s?.bestResult;
  const top = best && Object.values(best).map(parseEntity).find(Boolean);
  const kinds: [string, string, Section['layout']][] = [['artists', 'Artists', 'shelf'], ['tracks', 'Tracks', 'list'], ['albums', 'Albums', 'shelf'], ['playlists', 'Playlists', 'shelf']];
  const sections = kinds.filter(([k]) => r[k]).sort((a, b) => (r[b[0]].priority ?? 0) - (r[a[0]].priority ?? 0)).flatMap(([k, title, layout]) => section(title, layout, list(r[k])));
  if (top) sections.unshift(...section('Best result', 'shelf', [top]), ...section('', 'list', (best.relatedContent?.tracks ?? []).flatMap((t: Node) => parseEntity(t) ?? [])));
  return page({ sections, message: sections.length ? null : 'No results found on Deezer.' });
}

const LAYOUT: Record<string, Section['layout']> = { grid: 'grid', 'horizontal-list': 'list', 'horizontal-grid': 'shelf', 'filterable-grid': 'grid' };
/** Home, Explore and the genre pages: rows chosen by Deezer. A kind TAORUS does not know is left out. */
export function parseFeed(s: Node): Page {
  const sections = (s?.sections ?? []).flatMap((x: Node) => {
    const items = (x.items ?? []).flatMap((n: Node): Item[] => {
      const known = parseEntity(n.data);
      if (known) return [known];
      if (n.type !== 'channel' || typeof n.target !== 'string' || !/^\/channels\/[\w/-]+$/.test(n.target)) return [];
      const p = n.pictures?.[0] ?? n.data?.pictures?.[0] ?? n.image_linked_item;
      return [item({ id: n.target, kind: 'other', title: n.title || n.data?.title || n.data?.name || '', artwork: image(p?.type ?? 'misc', p?.md5), open: { path: n.target } })].filter((i) => i.title);
    });
    return section(x.title ?? '', items.length && items.every((i: Item) => i.kind === 'other') ? 'links' : (LAYOUT[x.layout] ?? 'shelf'), items, typeof x.target === 'string' && x.target.startsWith('/') ? x.target : null);
  });
  return page({ sections, message: sections.length ? null : 'Deezer shows nothing here yet.' });
}

const ROLES: Record<string, string> = {
  main_artist: 'Main artist', featuring: 'Featuring', author: 'Written by', composer: 'Composed by', composerlyricist: 'Written by', music_publisher: 'Published by', masteringengineer: 'Mastered by', mixingengineer: 'Mixed by',
  mixer: 'Mixed by', recordingengineer: 'Recorded by', mixingsecondengineer: 'Assistant mixing engineer', sounddesigner: 'Sound design', associatedperformer: 'Performed by', producer: 'Produced by', artist: 'Artist',
};
export function parseCredits(n: Node): Credit[] {
  const c = n?.SNG_CONTRIBUTORS;
  if (!c || Array.isArray(c)) return [];
  const all = new Map<string, Set<string>>();
  for (const [role, who] of Object.entries(c)) {
    const name = ROLES[role] ?? role.replace(/[_-]+/g, ' ').replace(/^\w/, (l) => l.toUpperCase());
    for (const w of Array.isArray(who) ? who : []) if (typeof w === 'string' && w) (all.get(name) ?? all.set(name, new Set()).get(name)!).add(w);
  }
  return [...all].map(([role, who]) => ({ role, names: [...who] }));
}

/** Lines with times when Deezer has them. An empty line between verses has text but no time, so it is left out there. */
export function parseLyrics(l: Node): Lyrics | null {
  const by = typeof l?.LYRICS_COPYRIGHTS === 'string' && l.LYRICS_COPYRIGHTS ? l.LYRICS_COPYRIGHTS : 'Lyrics from Deezer';
  const timed = (Array.isArray(l?.LYRICS_SYNC_JSON) ? l.LYRICS_SYNC_JSON : []).filter((x: Node) => /^\d+$/.test(String(x?.milliseconds ?? ''))).map((x: Node) => ({ at: Number(x.milliseconds) / 1000, text: String(x.line ?? '') }));
  // The same lines word by word, in milliseconds, as Deezer's own player shows them. Not every song has them.
  const spelt = (Array.isArray(l?.WORDS) ? l.WORDS : []).flatMap((x: Node): LyricLine[] => {
    const said: Node[] = Array.isArray(x?.words) ? x.words : [], good = said.length > 0 && said.every((w) => typeof w?.word === 'string' && w.start >= 0 && w.end >= w.start);
    return good && x.start >= 0 ? [{ at: x.start / 1000, text: said.map((w) => w.word.trim()).join(' '), words: said.map((w, n) => ({ at: w.start / 1000, end: w.end / 1000, text: w.word.trim() + (n < said.length - 1 ? ' ' : '') })) }] : [];
  });
  if (spelt.length && spelt.length >= timed.filter((x: LyricLine) => x.text.trim()).length * 0.8) return { lines: spelt, source: by };
  if (timed.length) return { lines: timed, source: by };
  const text = typeof l?.LYRICS_TEXT === 'string' ? l.LYRICS_TEXT.trim() : '';
  return text ? { lines: text.split(/\r?\n/).map((t: string) => ({ at: null, text: t })), source: by } : null;
}
