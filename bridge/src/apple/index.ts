// Apple Music adapter. The official page carries Apple's own MusicKit, set up
// with the page's own sign-in. TAORUS asks it for data and tells it what to
// play. It never reads the keys MusicKit holds.
import type { Item, LibrarySection, Page, Playback, PreferenceGroup, Queue, QualityOption, Repeat, Reply, Suggestions } from '../../../shared';
import { type Adapter, BridgeError, DONE, guard, item, start, until } from '../runtime';
import { type Kit, kit, type Media, type MusicQueue, SAMPLE, STATES } from './kit';
import { ARTIST_VIEWS, ID, inside, list, moving, type Next, own, page as blank, parse, parseArtist, parseCredits, parseGrouping, parseLyrics, parseRecommendations, parseSearch, parseSet, PLACE, section, speech, type Start, token, TYPES } from './parse';

/* eslint-disable @typescript-eslint/no-explicit-any */
const ready = (): Promise<Kit> => until(kit, 20_000, 'Apple Music');
const country = (k: Kit) => { const c = (k.storefrontCountryCode ?? k.storefrontId ?? '').toLowerCase(); return /^[a-z]{2}$/.test(c) ? c : 'us'; };
async function needAccount(what: string): Promise<Kit> {
  const k = await ready();
  if (!k.isAuthorized) throw new BridgeError('signInRequired', `Sign in to Apple Music to ${what}.`);
  return k;
}
/** MusicKit reports a refusal as an answer with `errors`, or by failing. */
function refused(e: any): BridgeError {
  const first = e?.errors?.[0] ?? e?.data?.errors?.[0], status = Number(first?.status ?? e?.status ?? e?.data?.status), code = String(e?.errorCode ?? e?.name ?? '');
  if (status === 401 || /AUTHORIZATION/.test(code)) return new BridgeError('signInRequired', 'Apple Music asks you to sign in again.');
  if (status === 403 && !kit()?.isAuthorized) return new BridgeError('signInRequired', 'Sign in to Apple Music for this.');
  if (status === 404) return new BridgeError('notFound', 'Apple Music does not have this.');
  if (status === 429) return new BridgeError('failed', 'Apple Music asks for a short break. Try again in a minute.');
  if (/SUBSCRIPTION|PREVIEW/.test(code)) return new BridgeError('unsupported', 'This needs an Apple Music subscription.');
  if (/CONTENT_(UNAVAILABLE|RESTRICTED)|MEDIA_PLAYBACK|UNSUPPORTED|KEY/.test(code)) return new BridgeError('unsupported', kit()?.isAuthorized ? 'Apple Music cannot play this here.' : 'Apple Music plays this only when you are signed in.');
  return new BridgeError('failed', 'Apple Music did not answer as expected. Try again.');
}
async function asked<T>(work: Promise<T>): Promise<T> {
  try { return await work; } catch (e) {
    if (e instanceof BridgeError) throw e;
    console.warn('[taorus]', (e as Error)?.name ?? 'refused');
    throw refused(e);
  }
}
type Query = Record<string, string | number>;
/** English as this country's Apple Music calls it, such as "en-GB" in Mexico. Empty: it is English already, or it has none. */
let tongue: { of: string; tag: Promise<string> } | null = null;
function english(k: Kit): Promise<string> {
  const of = country(k);
  if (tongue?.of !== of) tongue = { of, tag: k.api.music(`/v1/storefronts/${of}`).then(({ data }) => speech(data?.data?.[0]?.attributes), () => { tongue = null; return ''; }) };
  return tongue.tag;
}
async function get(path: string, query: Query = {}): Promise<any> {
  if (!PLACE.test(path)) throw new BridgeError('unsupported', 'TAORUS cannot show this page.');
  const k = await ready(), l = await english(k);
  const { data } = await asked(k.api.music(path, l ? { l, ...query } : query));
  if (data?.errors?.length && !data.data && !data.results) throw refused(data);
  return data;
}
async function change(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown, query: Query = {}): Promise<any> {
  const k = await ready();
  const { data } = await asked(k.api.music(path, query, { fetchOptions: { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) } }));
  if (data?.errors?.length) throw refused(data);
  return data;
}

// Reading

const SONGS: Query = { 'include[songs]': 'artists,albums', 'fields[artists]': 'name,url,artwork' };
const MINE: Query = { 'include[library-songs]': 'catalog', 'include[library-albums]': 'catalog', 'include[library-artists]': 'catalog', 'include[library-playlists]': 'catalog' };
const at = async (rest: string) => `/v1/catalog/${country(await ready())}/${rest}`;

let byWord = true;
const FRESH_MS = 10 * 60_000;
const known = new Map<string, { page: Page; at: number }>();
async function keep(key: string, make: () => Promise<Page>): Promise<Page> {
  const old = known.get(key);
  if (old && Date.now() - old.at < FRESH_MS) return old.page;
  const page = await make();
  known.delete(key);
  known.set(key, { page, at: Date.now() });
  while (known.size > 40) known.delete(known.keys().next().value!);
  return page;
}

/** The pages Apple's editors make: "music" is New, "radio" is Radio. */
const newMusic = async (name: 'music' | 'radio' = 'music') => {
  const d = await get(`/v1/editorial/${country(await ready())}/groupings`, { platform: 'web', name, ...SONGS, 'relate[songs]': 'albums' });
  return parseGrouping(d.data?.[0]);
};
async function home(): Promise<Page> {
  if (!(await ready()).isAuthorized) return newMusic();
  const [mine, recent] = await Promise.all([get('/v1/me/recommendations', { limit: 20, ...SONGS, ...MINE }), get('/v1/me/recent/played', { limit: 10 }).catch(() => null)]);
  const sections = [...parseRecommendations(mine)];
  sections.splice(1, 0, ...section('Recently Played', 'shelf', list(recent)));
  return sections.length ? blank({ sections }) : newMusic();
}
async function explore(): Promise<Page> {
  const cc = country(await ready());
  const [page, more] = await Promise.all([newMusic(), get(`/v1/recommendations/${cc}`, { name: 'search-landing', platform: 'web', extend: 'editorialArtwork' }).then(parseRecommendations).catch(() => [])]);
  // The categories come in two lists, of which only the first has a title.
  const cards = more.filter((s) => s.layout === 'links').flatMap((s) => s.items);
  return { ...page, filters: [{ label: 'Radio', selected: false, token: { grouping: 'radio' } }], sections: [...page.sections, ...section('Browse Categories', 'links', cards)] };
}

const LIBRARY: Partial<Record<LibrarySection, string>> = { playlists: 'playlists', tracks: 'songs', albums: 'albums', artists: 'artists', recent: 'recently-added', videos: 'music-videos' };
async function library(part: LibrarySection): Promise<Page> {
  await needAccount('see your library');
  const what = LIBRARY[part];
  if (!what) throw new BridgeError('unsupported', 'Apple Music has no such part of a library.');
  return listed({ next: `/v1/me/library/${what}?limit=${part === 'tracks' ? 100 : part === 'recent' ? 25 : 60}${part === 'tracks' ? '&sort=-dateAdded' : ''}` }, part === 'tracks' ? 'list' : 'grid');
}

/** A list Apple hands out in parts. Its own address for the next part leaves out what to include. */
async function listed(n: Next, layout: 'list' | 'grid' = 'grid'): Promise<Page> {
  const [path, query = ''] = n.next.split('?');
  // Left alone, Apple's further parts of a search or a shelf are five to ten things.
  const d = await get(path, { ...(/\/(?:search|view\/[\w-]+)$/.test(path) ? { limit: 25 } : {}), ...SONGS, ...MINE, ...Object.fromEntries(new URLSearchParams(query)) });
  const found = d.results ? Object.values<any>(d.results).find((r) => r?.data) : d, rows = found?.data ?? [];
  const items = n.set ? inside(n.set, rows, n.from) : list(rows), songs = items.length > 0 && items.every((i) => i.kind === 'track');
  const sections = n.set ? [{ title: '', layout: 'list' as const, items, all: null }] : section('', songs ? 'list' : layout, items);
  return blank({ sections, more: found?.next && rows.length ? token({ ...n, next: found.next, ...(n.set ? { from: (n.from ?? 0) + rows.length } : {}) }) : null, message: items.length ? null : 'There is nothing here yet.' });
}

interface Place { grouping?: string; type?: string; id?: string; room?: string; list?: string; title?: string }
function placeOf(i: Item): Place {
  const o = i.open as Place | null;
  if (o) return o;
  // A link on a name only knows the kind and the id.
  if (ID.test(i.id) && ['album', 'artist', 'playlist'].includes(i.kind)) return { type: `${own(i.id) ? 'library-' : ''}${i.kind}s`, id: i.id };
  throw new BridgeError('unsupported', 'This has no page.');
}
const TITLED = (page: Page, title = '') => ({ ...page, sections: page.sections.map((s, n) => (n ? s : { ...s, title: s.title || title })) });
async function open(i: Item): Promise<Page> {
  const p = placeOf(i), missing = new BridgeError('notFound', 'Apple Music does not have this.');
  if (p.room && /^\d+$/.test(p.room)) {
    const d = await get(`/v1/editorial/${country(await ready())}/rooms/${p.room}`, { platform: 'web', include: 'contents', ...SONGS });
    const items = list(d.data?.[0]?.relationships?.contents);
    return TITLED(blank({ sections: section(p.title ?? '', items.every((x) => x.kind === 'track') ? 'list' : 'grid', items) }));
  }
  if (p.grouping === 'radio') return keep('radio', () => newMusic('radio'));
  if (p.list) return TITLED(await listed({ next: `${p.list}?limit=50` }), p.title);
  const id = p.id ?? '';
  if (!ID.test(id)) throw missing;
  switch (p.type) {
    case 'albums': return parseSet((await get(await at(`albums/${id}`), { include: 'tracks,artists', views: 'related-videos,other-versions,more-by-artist,you-might-also-like,appears-on', extend: 'editorialNotes,editorialVideo', ...SONGS })).data?.[0]) ?? Promise.reject(missing);
    case 'playlists': return parseSet((await get(await at(`playlists/${id}`), { include: 'tracks,featured-artists', extend: 'editorialVideo', ...SONGS })).data?.[0]) ?? Promise.reject(missing);
    case 'artists': return parseArtist((await get(await at(`artists/${id}`), { views: ARTIST_VIEWS, extend: 'artistBio,bornOrFormed,origin,isGroup,editorialArtwork,hero', 'include[songs]': 'artists,albums', 'fields[artists]': 'name,url,artwork,artistBio,bornOrFormed,origin,isGroup,genreNames,editorialArtwork,hero' })).data?.[0]) ?? Promise.reject(missing);
    case 'library-albums': case 'library-playlists': {
      await needAccount('see your library');
      return parseSet((await get(`/v1/me/library/${p.type.slice(8)}/${id}`, { include: 'tracks,catalog', extend: 'editorialVideo', ...MINE, ...SONGS })).data?.[0]) ?? Promise.reject(missing);
    }
    case 'apple-curators': {
      const d = (await get(await at(`apple-curators/${id}`), { platform: 'web', include: 'grouping,playlists', ...SONGS })).data?.[0], g = d?.relationships?.grouping?.data?.[0];
      const page = g ? parseGrouping(g) : blank({});
      return page.sections.length ? page : blank({ sections: section(d?.attributes?.name ?? '', 'grid', list(d?.relationships?.playlists)) });
    }
    default: throw missing;
  }
}

async function search(query: string, filter: unknown): Promise<Page> {
  const wish = (filter as { type?: string } | null)?.type ?? '', only = TYPES.some((t) => t.type === wish) ? wish : '';
  const d = await get(await at('search'), { term: query.trim(), types: only || TYPES.map((t) => t.type).join(), limit: only ? 25 : 12, ...(only ? {} : { with: 'topResults' }), ...SONGS });
  return { ...parseSearch(d, only), filters: [{ label: 'Top Results', selected: !only, token: { type: '' } }, ...TYPES.map(({ type, label }) => ({ label, selected: type === only, token: { type } }))] };
}
async function suggest(query: string): Promise<Suggestions> {
  if (!query.trim()) return { searches: [], items: [] };
  const d = await get(await at('search/suggestions'), { term: query.trim(), kinds: 'terms,topResults', types: 'artists,songs,albums,playlists', limit: 10, ...SONGS }), all: any[] = d.results?.suggestions ?? [];
  return {
    searches: all.filter((s) => s.kind === 'terms' && s.searchTerm).slice(0, 6).map((s) => ({ text: s.displayTerm ?? s.searchTerm, past: false, forget: null })),
    items: all.flatMap((s) => (s.kind === 'topResults' ? parse(s.content) ?? [] : [])).slice(0, 5),
  };
}

// The collection

type Saved = { type?: string; id?: string };
const savedAs = (i: Item): { type: string; id: string } => {
  const s = i.save as Saved | null;
  if (!s?.id || !ID.test(s.id) || !/^(?:library-)?(?:songs|albums|playlists|music-videos|artists)$/.test(s.type ?? '')) throw new BridgeError('unsupported', 'Apple Music cannot save this.');
  return { type: s.type!, id: s.id };
};
/** Asks which of these are in the collection, and under which number of their own. */
async function relations(things: { type: string; id: string }[]): Promise<Map<string, { saved: boolean; own: string | null }>> {
  const groups: Record<string, string[]> = {};
  for (const { type, id } of things) (groups[type] ??= []).push(id);
  const query: Query = { relate: 'library', 'omit[resource]': 'autos', platform: 'web' };
  for (const [type, ids] of Object.entries(groups)) {
    query[`ids[${type}]`] = [...new Set(ids)].slice(0, 100).join();
    query[`fields[${type}]`] = type === 'artists' ? 'inFavorites' : 'inLibrary';
  }
  const d = await get(`/v1/catalog/${country(await ready())}`, query);
  return new Map((d.data ?? []).map((n: any) => [`${n.type}/${n.id}`, { saved: (n.type === 'artists' ? n.attributes?.inFavorites : n.attributes?.inLibrary) === true, own: n.relationships?.library?.data?.[0]?.id ?? null }]));
}
async function save(i: Item, on: boolean) {
  await needAccount('save this');
  const { type, id } = savedAs(i);
  if (type === 'artists') await change(on ? 'POST' : 'DELETE', '/v1/me/favorites', undefined, { 'ids[artists]': id });
  else if (on) { if (!own(id)) await change('POST', '/v1/me/library', undefined, { [`ids[${type}]`]: id }); } else {
    const plain = type.replace('library-', ''), mine = own(id) ? id : (await relations([{ type, id }])).get(`${type}/${id}`)?.own;
    if (!mine) throw new BridgeError('failed', 'Apple Music did not say where this is in your library.');
    await change('DELETE', `/v1/me/library/${plain}/${mine}`);
  }
  known.clear();
}
/** A page is still useful without the marks. */
async function marked(page: Page): Promise<Page> {
  if (!kit()?.isAuthorized) return page;
  const all = [...(page.header ? [page.header] : []), ...page.sections.flatMap((s) => s.items)].filter((i) => i.saved === null && i.save && !own((i.save as Saved).id ?? ''));
  const things = [...new Map(all.map((i) => savedAs(i)).map((s) => [`${s.type}/${s.id}`, s])).values()].slice(0, 200);
  if (!things.length) return page;
  const has = await Promise.race([relations(things).catch(() => null), new Promise<null>((r) => setTimeout(r, 2500, null))]);
  if (!has) return page;
  const mark = (i: Item): Item => { const s = i.save as Saved | null, r = s && has.get(`${s.type}/${s.id}`); return r ? { ...i, saved: r.saved } : i; };
  return { ...page, header: page.header && mark(page.header), sections: page.sections.map((s) => ({ ...s, items: s.items.map(mark) })) };
}

async function rowsOf(i: Item): Promise<Item[]> {
  if (i.kind === 'track' || i.kind === 'video') return [i];
  const first = await open(i), rows = [...(first.sections[0]?.layout === 'list' ? first.sections[0].items : [])];
  for (let t = first.more; t && rows.length < 500;) { const n = await listed(JSON.parse(t) as Next); rows.push(...(n.sections[0]?.items ?? [])); t = n.more; }
  if (!rows.length) throw new BridgeError('notFound', 'This holds no songs.');
  return rows;
}
const songData = (rows: Item[]) => rows.flatMap((r) => { const s = r.save as Saved | null; return s?.id && ID.test(s.id) ? [{ id: s.id, type: s.type }] : []; });
const listId = (p: Item) => { const id = (p.save as Saved | null)?.id ?? p.id; if (!/^p\.[\w.-]+$/.test(id)) throw new BridgeError('unsupported', 'This playlist is not yours to change.'); return id; };
async function myPlaylists(): Promise<Item[]> {
  const all: Item[] = [];
  await needAccount('see your playlists');
  for (let next: string | undefined = '/v1/me/library/playlists?limit=100', n = 0; next && n < 10; n++) {
    const [path, q = ''] = next.split('?'), d: any = await get(path, Object.fromEntries(new URLSearchParams(q)));
    all.push(...list(d));
    next = d.next;
  }
  return all.filter((i) => i.editable);
}
async function create(title: string, description: string, first: Item | null): Promise<Reply> {
  await needAccount('create a playlist');
  const tracks = first ? songData(await rowsOf(first)) : [];
  const d = await change('POST', '/v1/me/library/playlists', { attributes: { name: title, ...(description ? { description } : {}) }, ...(tracks.length ? { relationships: { tracks: { data: tracks } } } : {}) });
  const made = parse(d?.data?.[0]);
  known.clear();
  if (!made) throw new BridgeError('failed', 'Apple Music did not confirm the new playlist.');
  return { type: 'created', item: { ...made, title: made.title || title, editable: true } };
}
/** The whole order is sent at once, so it is read in full right before. */
async function reorder(playlist: Item, edit: (rows: { id: string; type: string }[]) => void) {
  await needAccount('change a playlist');
  const id = listId(playlist), rows: { id: string; type: string }[] = [];
  for (let next: string | undefined = `/v1/me/library/playlists/${id}/tracks?limit=100`; next;) {
    const [path, q = ''] = next.split('?'), d: any = await get(path, { 'omit[resource]': 'autos', ...Object.fromEntries(new URLSearchParams(q)) });
    rows.push(...(d.data ?? []).map((n: any) => ({ id: n.id, type: n.type })));
    next = d.next;
    if (rows.length > 5000) throw new BridgeError('unsupported', 'This playlist is too long to change here.');
  }
  edit(rows);
  await change('PUT', `/v1/me/library/playlists/${id}/tracks`, { data: rows });
  known.clear();
}

// Playing

let volume: number | null = null;
const REPEAT: Repeat[] = ['off', 'one', 'all'];
/** The moving picture gets a place of its own, because the page keeps it out of reach. */
let screen: HTMLElement | null = null;
function setScreen(k: Kit) {
  if (!screen?.isConnected) {
    screen = document.createElement('div');
    screen.id = 'taorus-screen';
    screen.style.cssText = 'position:fixed;left:-9999px;top:0;width:640px;height:360px';
    document.body.append(screen);
  }
  // The page names a place of its own too, so this is repeated before playing.
  if (k.videoContainerElement !== screen) k.videoContainerElement = screen;
}
const film = () => screen?.querySelector('video') ?? null;

const SETS = ['song', 'songs', 'album', 'playlist', 'station', 'musicVideo'];
function setOf(i: Item): Start {
  const p = i.play as Start | null, [kind, id] = Object.entries(p?.set ?? {})[0] ?? [];
  if (!p || !SETS.includes(kind) || ![id].flat().every((x) => typeof x === 'string' && ID.test(x))) throw new BridgeError('unsupported', 'This cannot be played directly.');
  return p;
}
let failure: string | null = null;
async function play(i: Item, shuffle: boolean) {
  const k = await ready(), { set, at: from = 0 } = setOf(i);
  failure = null;
  setScreen(k);
  await asked((async () => {
    if (shuffle !== (k.shuffleMode === 1) && (shuffle || from > 0)) k.shuffleMode = shuffle ? 1 : 0;
    await k.setQueue({ ...set, ...(from ? { startWith: from } : {}), startPlaying: false });
    await k.play();
    // A station of an account that may not hear it stays silent without a word.
    if (set.station) await until(() => k.nowPlayingItem, 6000, 'Apple Music').catch(() => { throw k.isAuthorized ? new BridgeError('unsupported', 'Apple Music cannot play this station here.') : new BridgeError('signInRequired', 'Sign in to Apple Music to hear stations.'); });
  })());
}
const queue = (): MusicQueue | null => { const q = kit()?.queue; return q && q.length ? q : null; };
/** Apple does not describe these two. When they are gone, the queue can still be seen and played. */
function editing(index: number, id: string): Required<Pick<MusicQueue, 'spliceQueueItems'>> & MusicQueue {
  guard(adapter.queue().items, index, id);
  const q = queue();
  if (typeof q?.spliceQueueItems !== 'function') throw new BridgeError('unsupported', 'Apple changed its queue, so songs in it cannot be moved right now.');
  if (index <= q.position) throw new BridgeError('unsupported', 'Only songs that are still to come can be changed.');
  return q as ReturnType<typeof editing>;
}

const QUALITIES: QualityOption[] = [{ value: '64', label: 'High Efficiency, 64 kbps' }, { value: '256', label: 'High Quality, 256 kbps' }];
/** For example "30:ctrp256": what is being sent, not what was asked for. */
const stream = (m: Media | null) => { const n = /ctrp(\d+)/.exec(m?.flavor ?? '')?.[1]; return n ? `AAC ${n} kbps` : null; };

/** A song in the queue has names but no links, so those come from the catalogue, once for each song. */
const linked = new Map<string, Pick<Item, 'artists' | 'album'>>();
/** The moving cover of an album, or null when it has none. It is asked for once, when a song of it plays. */
const films = new Map<string, string | null>();
let asking = '';
function withLinks(i: Item): Item {
  const had = linked.get(i.id);
  return had ? { ...i, artists: had.artists.length ? had.artists : i.artists, album: had.album ?? i.album, motion: films.get(had.album?.id ?? '') ?? null } : i;
}
function lookUp(i: Item) {
  if (i.kind !== 'track' || !/^\d+$/.test(i.id) || linked.has(i.id) || asking === i.id) return;
  asking = i.id;
  void at('songs').then((p) => get(p, { ids: i.id, include: 'artists,albums' })).then((d) => {
    const s = parse(d.data?.[0]);
    if (s) linked.set(i.id, { artists: s.artists, album: s.album });
    while (linked.size > 300) linked.delete(linked.keys().next().value!);
    return s?.album?.id ? filmOf(s.album.id) : undefined;
  }).catch(() => {});
}
async function filmOf(id: string) {
  if (films.has(id) || !/^\d+$/.test(id)) return;
  films.set(id, moving((await get(await at(`albums/${id}`), { extend: 'editorialVideo' })).data?.[0]));
  while (films.size > 200) films.delete(films.keys().next().value!);
}
const media = (m: Media): Item => {
  const i = parse(m);
  // A row TAORUS cannot read still takes its place, or every later row would be named wrongly.
  return i ? withLinks(i) : item({ id: String(m.id), kind: 'other', title: m.attributes?.name ?? 'Unknown' });
};
let view: Queue = { items: [], index: null }, viewKey = '';

const reply = async (p: Promise<Page>): Promise<Reply> => ({ type: 'page', page: await marked(await p) });
const AUTOPLAY = 'autoplay';

const adapter: Adapter = {
  async handle(r) {
    if (r.op === 'inspect') return { type: 'report', lines: report() };
    const k = await ready();
    switch (r.op) {
      case 'play': if (!k.nowPlayingItem) throw new BridgeError('notReady', 'Choose something to play first.'); await asked(k.play()); return DONE;
      case 'pause': await k.pause(); return DONE;
      case 'next': await asked(k.skipToNextItem()); return DONE;
      case 'previous':
        // As everywhere, the first press goes back to the start of the song.
        if (k.currentPlaybackTime > 3 || k.queue?.position === 0) await asked(k.seekToTime(0)); else await asked(k.skipToPreviousItem());
        return DONE;
      case 'seek': if (!k.nowPlayingItem) throw new BridgeError('notReady', 'Nothing is playing.'); await asked(k.seekToTime(r.seconds)); return DONE;
      case 'setVolume': volume = r.volume; k.volume = r.volume; return DONE;
      case 'setShuffle': k.shuffleMode = r.on ? 1 : 0; await until(() => (k.shuffleMode === 1) === r.on, 3000, 'Apple Music'); return DONE;
      case 'setRepeat': k.repeatMode = REPEAT.indexOf(r.mode) as 0 | 1 | 2; return DONE;
      case 'playItem': await play(r.item, r.shuffle); return DONE;
      case 'queueJump': {
        if (!adapter.queue().items[r.index]) throw new BridgeError('notFound', 'This song is no longer in the queue.');
        await asked(k.changeToMediaAtIndex(r.index));
        return DONE;
      }
      case 'queueAdd': {
        const { set } = setOf(r.item), one = set.songs ? { song: set.songs[0] } : set, before = queue()?.length ?? 0;
        // A song that stands in an album or playlist is added alone.
        const what = r.item.kind === 'track' && (set.album || set.playlist) ? { song: r.item.entry ?? (r.item.save as Saved).id! } : one;
        if (!before) { await play({ ...r.item, play: { set: what } as Item['play'] }, false); return DONE; }
        await asked(r.next ? k.playNext(what) : k.playLater(what));
        await until(() => (queue()?.length ?? 0) > before, 8000, 'Apple Music');
        return DONE;
      }
      case 'queueRemove': editing(r.index, r.id).spliceQueueItems(r.index, 1); return DONE;
      case 'queueMove': {
        const q = editing(r.from, r.id);
        if (r.to <= q.position || r.to >= q.length) throw new BridgeError('unsupported', 'Songs can only be moved after the one that plays.');
        q.spliceQueueItems(r.to, 0, q.spliceQueueItems(r.from, 1));
        return DONE;
      }
      case 'queueClear': queue()?.clearAfterCurrent?.(); return DONE;
      case 'radio': {
        await needAccount('start a station');
        const kind = { track: 'songs', artist: 'artists' }[r.item.kind as 'track' | 'artist'];
        if (!kind || !/^\d+$/.test(r.item.id)) throw new BridgeError('unsupported', 'Apple Music makes stations only from songs and artists.');
        const s = list(await get(await at(`${kind}/${r.item.id}/station`)))[0];
        if (!s) throw new BridgeError('notFound', 'Apple Music has no station for this.');
        await play(s, false);
        return DONE;
      }
      case 'home': return reply(keep(`home ${k.isAuthorized}`, home));
      case 'explore': return reply(keep('new', explore));
      case 'library': return reply(library(r.section));
      case 'search': return reply(search(r.query, r.filter));
      case 'suggest': return { type: 'suggestions', suggestions: await suggest(r.query) };
      case 'open': return reply(keep(JSON.stringify(placeOf(r.item)), () => open(r.item)));
      case 'more': { const n = JSON.parse(r.token) as Next; return reply(listed(n, 'grid')); }
      case 'credits': {
        if (!/^\d+$/.test(r.item.id)) throw new BridgeError('notFound', 'Apple Music has no credits for this song.');
        const credits = parseCredits(await get(await at(`songs/${r.item.id}/credits`)));
        if (!credits.length) throw new BridgeError('notFound', 'Apple Music has no credits for this song.');
        return { type: 'credits', credits };
      }
      case 'lyrics': {
        const none = new BridgeError('notFound', 'Apple Music has no lyrics for this song.');
        if (!/^\d+$/.test(r.item.id) || !k.isAuthorized) throw none;
        // Timed by word where Apple has that, or else by line. A refusal is remembered, so it costs one question and not one for each song.
        const ask = async (kind: string) => parseLyrics((await get(await at(`songs/${r.item.id}/${kind}`))).data?.[0]?.attributes?.ttml);
        let lyrics = byWord ? await ask('syllable-lyrics').catch((e) => { if (e instanceof BridgeError && e.kind !== 'notFound') byWord = false; return null; }) : null;
        lyrics ??= await ask('lyrics').catch(() => { throw none; });
        if (!lyrics) throw none;
        return { type: 'lyrics', lyrics };
      }
      case 'save': await save(r.item, r.on); return DONE;
      case 'editablePlaylists': { const items = await myPlaylists(); return { type: 'page', page: blank({ sections: items.length ? [{ title: '', layout: 'list', items, all: null }] : [] }) }; }
      case 'createPlaylist': return create(r.title.trim(), r.description, r.item);
      case 'editPlaylist': await needAccount('change a playlist'); await change('PATCH', `/v1/me/library/playlists/${listId(r.playlist)}`, { attributes: { name: r.title.trim(), description: r.description } }); known.clear(); return DONE;
      case 'deletePlaylist': await needAccount('delete a playlist'); await change('DELETE', `/v1/me/library/playlists/${listId(r.playlist)}`); known.clear(); return DONE;
      case 'playlistAdd': await needAccount('change a playlist'); await change('POST', `/v1/me/library/playlists/${listId(r.playlist)}/tracks`, { data: songData(await rowsOf(r.item)) }); known.clear(); return DONE;
      case 'playlistRemove':
        await reorder(r.playlist, (rows) => { if (rows[r.index]?.id !== r.item.entry) throw new BridgeError('failed', 'The playlist changed in the meantime. Open it again.'); rows.splice(r.index, 1); });
        return DONE;
      case 'playlistMove':
        await reorder(r.playlist, (rows) => { if (rows[r.from]?.id !== r.item.entry) throw new BridgeError('failed', 'The playlist changed in the meantime. Open it again.'); rows.splice(r.to, 0, ...rows.splice(r.from, 1)); });
        return DONE;
      case 'setQuality': if (!QUALITIES.some((q) => q.value === r.value)) throw new BridgeError('unsupported', 'Apple Music does not offer this quality here.'); k.bitrate = Number(r.value); return DONE;
      case 'preferences': return { type: 'preferences', groups: preferences(k) };
      case 'setPreference': if (r.id !== AUTOPLAY) throw new BridgeError('unsupported', 'TAORUS does not know this switch.'); k.autoplayEnabled = r.on; await until(() => k.autoplayEnabled === r.on, 3000, 'Apple Music'); return DONE;
      case 'covers': return { type: 'covers', images: [] };
      case 'stage': return DONE; // Handled before it gets here.
      default: throw new BridgeError('unsupported', 'Not built for Apple Music yet.');
    }
  },

  unseen: true,
  picture() {
    const v = film();
    return v && v.videoWidth > 0 && kit()?.nowPlayingItem?.type === 'musicVideo' ? { box: screen!, keep: 'video', advert: false } : null;
  },

  status() {
    const k = kit();
    return { account: k ? (k.isAuthorized ? 'signedIn' : 'signedOut') : 'unknown', attention: null };
  },

  playback(): Playback {
    const k = kit(), now = k?.nowPlayingItem ?? null, song = now ? media(now) : null, state = STATES[k?.playbackState ?? 0];
    if (k && volume !== null && Math.abs(k.volume - volume) > 0.005) k.volume = volume;
    if (song) lookUp(song);
    // MusicKit counts whole seconds. The player element itself knows better, which timed lyrics need.
    const el = now?.type === 'musicVideo' ? film() : document.getElementById('apple-music-player') as HTMLAudioElement | null;
    const whole = k?.currentPlaybackTime ?? 0, at = el && Math.abs(el.currentTime - whole) < 2 ? el.currentTime : whole;
    const sample = !!song && now!.playbackType === SAMPLE, said = k?.currentPlaybackDuration || song?.duration || 0;
    // On Linux the web view reads the length of the whole song from a sample's header. A song's sample is 90 seconds long.
    const length = sample && now!.type !== 'musicVideo' && at <= 90 ? Math.min(said, 90) : said;
    const signedIn = !!k?.isAuthorized;
    return {
      status: !song ? 'idle' : state === 'playing' ? 'playing' : ['loading', 'seeking', 'waiting', 'stalled'].includes(state) ? 'buffering' : ['ended', 'completed'].includes(state) ? 'ended' : 'paused',
      item: song, position: song ? Math.round(at * 10) / 10 : 0, duration: song ? length : 0, volume: volume ?? k?.volume ?? 1,
      shuffle: k ? k.shuffleMode === 1 : null, repeat: k ? REPEAT[k.repeatMode] ?? null : null, advert: false,
      preview: sample, picture: !!this.picture(), modes: [], mode: null,
      quality: this.picture() ? `${film()!.videoHeight}p` : stream(now), qualities: signedIn ? QUALITIES : [], qualityChoice: signedIn ? String(k!.bitrate) : null, error: failure,
    };
  },

  queue(): Queue {
    const q = queue();
    if (!q) return view.items.length ? (view = { items: [], index: null }, viewKey = '', view) : view;
    const items = q.items.slice(0, 1000), key = `${q.position} ${linked.size} ${films.size} ${items.map((m) => m.id).join()}`;
    if (key === viewKey) return view;
    viewKey = key;
    view = { items: items.map(media), index: q.position >= 0 && q.position < items.length ? q.position : null };
    return view;
  },
};

function preferences(k: Kit): PreferenceGroup[] {
  return k.isAuthorized ? [{ title: 'Playing', items: [{ id: AUTOPLAY, label: 'Autoplay', detail: 'Similar songs go on when your music ends', on: k.autoplayEnabled }] }] : [];
}
function report(): string[] {
  const k = kit(), q = k?.queue;
  return [
    `Player: ${k ? 'found' : 'missing'}`, `Data: ${typeof k?.api?.music === 'function' ? 'found' : 'missing'}`, `Signed in: ${k ? k.isAuthorized : 'unknown'}`,
    `Queue: ${q ? `${q.length} songs` : 'none'}, changing it ${!q || typeof q.spliceQueueItems === 'function' ? 'possible' : 'not possible'}`,
    `Copy protection for whole songs: ${typeof navigator.requestMediaKeySystemAccess === 'function' ? 'the web view offers it' : 'missing, so only samples play'}`,
  ];
}

if (window.top === window && location.hostname === 'music.apple.com') {
  void ready().then((k) => {
    k.addEventListener('mediaPlaybackError', (e) => { failure = refused(e).message; });
    k.addEventListener('nowPlayingItemDidChange', () => { failure = null; });
  }).catch(() => {});
  start(adapter);
}
