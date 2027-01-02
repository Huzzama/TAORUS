// TIDAL adapter. It opens pages inside the official web player, reads the data
// that page loads for itself, and uses the page's own store for everything that
// plays or changes something. It sends no requests of its own and never reads
// the account token. Control selectors come from tidal-hifi (MIT).
import type { Item, LibrarySection, Page, Playback, PreferenceGroup, Queue, Reply, Section, Suggestions } from '../../../shared';
import { Adapter, BridgeError, DONE, guard, item, sleep, start, until } from '../runtime';
import {
  byArtist, collectTracks, isArtistPage, parseAlbumCredits, parseAny, parseEntity, parseFeed, parseLibrary, parseLyrics, parseSearch, parseSuggestions, parseTrackCredits, typeOf,
} from './parse';
import { change, findList, growList, loadList, readList, send, state, store, writes, type ListRef } from './store';

type Capture = { url: URL; at: number; json: unknown };
const captures: Capture[] = [];
/** Catalogue and collection data. Never streams, sign-in or account details. */
const CATALOGUE = /\/v\d\/(pages|search|client-search|suggestions|artists?|albums?|mix(es)?|home|explore|feed|genres|playlists?|tracks|videos|my-collection|favorites)(\/|$)|\/users\/\d+\/(favorites|playlists)|view-all|\/folders/;
const PRIVATE = /playbackinfo|manifest|stream|oauth|token|session|subscription|payment|device/i;
/** Addresses the page asked for that TAORUS did not read: path and result only, to find out what changed. */
const unread = new Map<string, number>();
/** Tracks as TIDAL describes them, by id. */
const known = new Map<string, unknown>();
const FRESH_MS = 5 * 60_000;

/** Keeps a copy of catalogue data and notes whether the page's own changes were accepted. */
function heard(address: string, method: string, status: number, json: () => Promise<unknown>) {
  const url = new URL(address, location.href), ok = status >= 200 && status < 300;
  if (!/(^|\.)tidal\.com$/.test(url.hostname)) return;
  if (method !== 'GET') {
    if (/playlists|favorites|collection|folders/i.test(url.pathname)) writes.push({ path: url.pathname, ok, at: Date.now() });
    if (writes.length > 100) writes.shift();
    return;
  }
  if (!ok || !CATALOGUE.test(url.pathname) || PRIVATE.test(url.pathname)) {
    if (unread.size < 60) unread.set(url.pathname, status);
    return;
  }
  json().then((data) => {
    captures.push({ url, at: Date.now(), json: data });
    collectTracks(data, known);
    if (captures.length > 60) captures.shift();
  }, () => { unread.set(url.pathname + ' (no data)', status); });
}

/** TIDAL names its shelves in the browser's language. TAORUS is in English, so it asks for that. The account keeps its language. */
function english() {
  try {
    Object.defineProperty(navigator, 'language', { configurable: true, get: () => 'en-US' });
    Object.defineProperty(navigator, 'languages', { configurable: true, get: () => ['en-US', 'en'] });
  } catch { /* then in the system's language */ }
}

/** Lets the page's own answers pass through unchanged, whichever way it asks. */
function listen() {
  const original = window.fetch;
  window.fetch = async function (this: unknown, ...args: Parameters<typeof fetch>) {
    const response = await original.apply(this as Window, args);
    try {
      const asked = args[0] instanceof Request ? args[0] : null;
      heard(response.url || asked?.url || String(args[0]), (args[1]?.method ?? asked?.method ?? 'GET').toUpperCase(), response.status, () => response.clone().json());
    } catch { /* never disturb the page */ }
    return response;
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...args: unknown[]) {
    this.addEventListener('load', () => {
      try {
        heard(this.responseURL || String(args[1]), String(args[0]).toUpperCase(), this.status, async () => (this.responseType === 'json' ? this.response : JSON.parse(this.responseText)));
      } catch { /* never disturb the page */ }
    });
    return (open as (...a: unknown[]) => void).apply(this, args);
  } as typeof open;
}

const q = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s);
const test = (name: string) => q(`[data-test="${name}"]`);
/**
 * The player that is heard. TIDAL has two and uses them in turn: while one song ends, the other already holds the
 * next one, which is the same song again when it repeats. The one that has finished keeps its source and stays at
 * its last second, so the first one on the page is not always the right one.
 */
let heardLast: HTMLMediaElement | null = null;
const plays = (m: HTMLMediaElement) => !m.paused && !m.ended;
function media(): HTMLMediaElement | null {
  const all = [...document.querySelectorAll<HTMLMediaElement>('video, audio')].filter((m) => (m.currentSrc || m.srcObject) && !(m.muted && m.loop));
  const now = all.filter(plays), last = heardLast && all.includes(heardLast) ? heardLast : null;
  // For a moment both may play. Then the one that started last counts.
  const one = now.length ? (last && plays(last) ? last : now[0]) : (last ?? all[0] ?? null);
  if (now.length) heardLast = one;
  return one;
}

/** TIDAL sometimes asks whether a person is there. Only the person may answer. */
/** While the page still loads, its guard's script says nothing yet. TIDAL's own page brings it along too. */
const robotCheck = () => !test('main') && !!q(`iframe[src*="captcha-delivery.com"]${document.readyState === 'complete' ? ', script[src*="captcha-delivery.com"]' : ''}`);

const signedIn = () => !!q('[data-test^="header-profile-menu-button"], [data-test^="profile-image-button"]');
const signedOut = () => !!test('login-button');

function go(path: string) {
  if (location.pathname + location.search === path) return;
  history.pushState({}, '', path);
  dispatchEvent(new PopStateEvent('popstate', { state: {} }));
}

async function started() {
  await until(() => test('main') || robotCheck(), 15_000, 'TIDAL');
  if (robotCheck()) throw new BridgeError('attention', 'TIDAL wants to check that you are a person.');
}

/**
 * Opens a page and returns what it loaded. If nothing arrives soon, `nudge`
 * asks the page's store for the same thing, and `other` may find it there.
 * TIDAL can answer one address in several ways, so `fits` says which answer counts.
 */
async function read(path: string, match: (u: URL) => boolean, nudge?: () => void, other?: () => unknown, fits: (json: unknown) => boolean = () => true, patience = 14_000): Promise<unknown> {
  const recent = () => captures.filter((c) => match(c.url) && fits(c.json)).at(-1);
  const had = recent();
  if (had && Date.now() - had.at < FRESH_MS) return had.json;
  await started();
  const from = Date.now();
  let nudged = !nudge;
  go(path);
  // TIDAL reuses pages it already has, so an older copy is better than none.
  try {
    return await until(() => {
      const c = recent();
      if (c && c !== had) return c.json;
      if (!nudged && Date.now() - from > 2500) {
        nudged = true;
        try { nudge!(); } catch { /* the page may still answer by itself */ }
      }
      return Date.now() - from > 1200 ? other?.() : null;
    }, had ? 4_000 : patience, 'TIDAL');
  } catch (e) {
    if (had) return had.json;
    throw e;
  }
}
const loadPage = (path: string) => () => { if (store()) send('content/LOAD_DYNAMIC_PAGE', { name: path.replace(/^pages\//, ''), path }); };

const PATH = /^\/[\w-]+(\/[\w-]+)+(\?[\w=&%.-]*)?$/;
const pathOf = (i: Item) => (i.open as { path?: string } | null)?.path ?? null;
const isTrack = (i: Item) => i.kind === 'track';
const isPlayable = (i: Item) => i.kind === 'track' || i.kind === 'video';
const asId = (id: string) => (/^\d+$/.test(id) ? Number(id) : id);

// What the listener has saved, and which playlists are theirs.

const SAVED_AS: Partial<Record<Item['kind'], string>> = { track: 'tracks', video: 'videos', album: 'albums', artist: 'artists', playlist: 'playlists', mix: 'mixes' };
const sets = new Map<string, { from: unknown; set: Set<string> }>();
function savedState(i: Item): boolean | null {
  const key = SAVED_AS[i.kind], list = key ? state()?.favorites?.[key] : undefined;
  if (!key || !Array.isArray(list)) return null;
  let known = sets.get(key);
  if (known?.from !== list) sets.set(key, (known = { from: list, set: new Set(list.map(String)) }));
  return known.set.has(i.id);
}
const isMine = (id: string) => {
  const me = state()?.session?.userId, by = state()?.content.playlists?.[id]?.creator?.id;
  return !!me && !!by && String(me) === String(by);
};
const mark = (i: Item): Item => ({ ...i, saved: savedState(i), editable: i.kind === 'playlist' && isMine(i.id) });
/** Playing one video of a row queues the others, as TIDAL does. */
function lineUp(p: Page): Page {
  for (const s of p.sections) {
    if (s.items.length < 2 || !s.items.every((i) => i.kind === 'video' && (i.play as { path?: string } | null)?.path === `/video/${i.id}`)) continue;
    const path = `/videos/${s.items[0].id}-${s.items.length}`;
    orders.delete(path);
    orders.set(path, s.items.map((i) => i.id));
    s.items = s.items.map((i) => ({ ...i, play: { path, trackId: i.id } }));
  }
  return p;
}
const marked = (page: Page, p = lineUp(page)): Page => ({ ...p, header: p.header && mark(p.header), sections: p.sections.map((s) => ({ ...s, items: s.items.map(mark) })) });

const blankTrack = (id: string) => item({ id, kind: 'track', title: 'Track without details' });
const trackById = (id: string): Item => parseEntity(state()?.content.mediaItems?.[id] ?? known.get(id)) ?? blankTrack(id);
const plain = (sections: Section[], more: string | null = null): Page =>
  ({ album: null, header: null, banner: null, description: '', facts: [], filters: [], sections, more, message: sections.length ? null : 'TIDAL shows nothing here yet.' });

// Lists the page loads in parts.

/** Track order of the lists shown last, so that playing one row can queue the rest. */
const orders = new Map<string, string[]>();

function listPage(ref: ListRef, path: string, from = 0): Page {
  const l = readList(ref)!;
  const tracks = ref.group === 'trackLists';
  if (tracks) {
    orders.delete(path);
    orders.set(path, l.ids);
    if (orders.size > 40) orders.delete(orders.keys().next().value!);
  }
  const items = l.ids.flatMap((id, n) => {
    const i = tracks ? trackById(id) : parseEntity(l.entities[n]);
    return i ? [tracks ? { ...i, play: { path, trackId: i.id } } : i] : [];
  }).slice(from);
  return plain(items.length ? [{ title: '', layout: tracks ? 'list' : 'shelf', items, all: null }] : [], l.complete ? null : JSON.stringify({ ...ref, path, from: l.count }));
}

/** Waits until a list has really loaded. TIDAL creates it empty first. */
async function loaded(find: () => ListRef | null, instead?: () => boolean): Promise<ListRef | 'captured'> {
  const from = Date.now(), full = (r: ListRef | null) => { const l = r && readList(r); return !!l && (l.count > 0 || l.complete); };
  let asked = false;
  return until(() => {
    const ref = find();
    if (full(ref)) return ref;
    const waited = Date.now() - from;
    if (ref && !asked && waited > 2000) {
      asked = true;
      loadList(ref);
    }
    return waited > 5000 && instead?.() ? 'captured' : null;
  }, 15_000, 'TIDAL');
}

// Covers. A playlist without a picture of its own is shown by TIDAL as the
// covers of its first four tracks, so TAORUS looks those up.

let working = 0;
/** More than four, so that the interface can pass over a cover that is gone. */
const FEW = 8;
function coversNow(id: string): string[] {
  const ids = (listOf(id)?.ids ?? []).slice(0, 40);
  const items = ids.length ? ids.map(trackById)
    : parseLibrary(captures.filter((c) => c.url.pathname.includes(id) && /items|tracks/.test(c.url.pathname)).slice(0, 1).map((c) => c.json)).sections.flatMap((s) => s.items);
  return items.flatMap((i) => (i.artwork ? [i.artwork] : [])).slice(0, FEW);
}
/** The collage as the official page draws it, when it happens to be on that page. */
function coversDrawn(id: string): string[] {
  const link = q(`a[href$="/playlist/${CSS.escape(id)}"]`);
  for (let e: HTMLElement | null = link, n = 0; e && n < 5; e = e.parentElement, n++) {
    if (e.querySelectorAll('a[href*="/playlist/"]').length > 1 && [...e.querySelectorAll('a[href*="/playlist/"]')].some((a) => !a.getAttribute('href')!.endsWith(id))) return [];
    const all = [...e.querySelectorAll<HTMLImageElement>('img')].map((i) => i.src).filter((s) => s.startsWith('https://resources.tidal.com/images/'));
    if (all.length > 1) return all.slice(0, 4).map((s) => s.replace(/\/\d+x\d+\.jpg$/, '/640x640.jpg'));
  }
  return [];
}
async function covers(i: Item): Promise<string[]> {
  if (i.kind !== 'playlist' || !/^[\w-]+$/.test(i.id)) return [];
  const have = () => { const l = coversNow(i.id); return l.length ? l : coversDrawn(i.id); };
  if (have().length) return have();
  await started();
  // Opening a page here must not get in the way of what the listener is doing.
  await until(() => working === 0, 10_000, 'TIDAL');
  go(`/playlist/${i.id}`);
  const done = () => { const l = listOf(i.id); return !!l && (l.count > 0 || l.complete); };
  await until(() => coversNow(i.id).length || done() || working > 0, 8000, 'TIDAL').catch(() => {});
  return have();
}

async function openPlaylist(id: string, i: Item): Promise<Page> {
  const path = `/playlist/${id}`, find = () => findList('trackLists', new RegExp(`playlists/${id}`));
  const isItems = (u: URL) => u.pathname.includes(id) && /items/.test(u.pathname);
  await started();
  go(path);
  const ref = await loaded(find, () => captures.some((c) => isItems(c.url)));
  const raw = state()?.content.playlists?.[id];
  const head = (raw && parseEntity(raw)) ?? i;
  const page = typeof ref === 'string' ? parseLibrary(captures.filter((c) => isItems(c.url)).map((c) => c.json)) : listPage(ref, path);
  page.sections.forEach((s) => { s.title = ''; });
  return {
    ...page, header: { ...head, artwork: head.artwork ?? i.artwork }, description: raw?.description ?? '',
    facts: raw?.numberOfTracks !== undefined ? [`${raw.numberOfTracks} tracks`] : [],
  };
}

/** An album put together from what the store holds, in the same shape as TIDAL's album page. */
function albumInStore(id: string): unknown {
  const album = state()?.content.albums?.[id];
  const items = Object.values(state()?.content.mediaItems ?? {}).filter((m) => m?.type === 'track' && String(m.item?.album?.id) === id)
    .sort((a, b) => a.item.volumeNumber - b.item.volumeNumber || a.item.trackNumber - b.item.trackNumber);
  if (!album?.numberOfTracks || items.length < album.numberOfTracks) return null;
  return { rows: [{ modules: [{ album }] }, { modules: [{ pagedList: { items } }] }] };
}

/** The artist's page. When TIDAL does not send it, the artist's music as TIDAL's own search has it. */
async function openArtist(path: string, id: string, i: Item): Promise<Page> {
  const match = (u: URL) => new RegExp(`/v\\d/artists?/${id}$`).test(u.pathname) || (u.pathname.endsWith('/pages/artist') && u.searchParams.get('artistId') === id);
  try {
    const page = parseAny(await read(path, match, undefined, undefined, isArtistPage, 10_000));
    return page.header ? page : { ...page, header: i };
  } catch (e) {
    if (!i.title) throw e;
    const page = byArtist(await search(i.title, null), id);
    if (!page.sections.length) throw e;
    return { ...page, header: i };
  }
}

async function openPage(i: Item): Promise<Page> {
  const path = pathOf(i) ?? (i.kind === 'album' || i.kind === 'artist' || i.kind === 'playlist' || i.kind === 'mix' ? `/${i.kind}/${i.id}` : null);
  if (!path || !PATH.test(path)) throw new BridgeError('unsupported', 'This has no page.');
  if (path.startsWith('/view/')) {
    const want = new URL('https://tidal.com' + path.slice('/view'.length));
    const module = /\/([A-Z][A-Z0-9_]+)\/view-all$/.exec(want.pathname)?.[1];
    const params = (u: URL) => [...want.searchParams].every(([k, v]) => u.searchParams.get(k) === v);
    const match = (u: URL) => params(u) && (u.pathname.endsWith(want.pathname) || (!!module && u.pathname.includes(module)));
    // Older lists live under /view, newer ones directly under their own address.
    return parseAny(await read(path, match, want.pathname.startsWith('/pages/') ? loadPage(want.pathname.slice(1) + want.search) : () => go(want.pathname + want.search)));
  }
  const id = path.split('/')[2];
  if (i.kind === 'artist') return openArtist(path, id, i);
  if (i.kind === 'playlist') return openPlaylist(id, i);
  const onStore = i.kind === 'album' ? () => albumInStore(id) : undefined;
  const nudge = () => {
    if (i.kind === 'mix') return send('content/LOAD_DYNAMIC_MIX_PAGE', { mixId: id });
    send('content/LOAD_ALBUM', { albumId: asId(id) });
    send('content/LOAD_ALL_ALBUM_MEDIA_ITEMS', { albumId: asId(id) });
  };
  const page = parseAny(await read(path, (u) => u.pathname.includes('/pages/') && u.search.includes(id), nudge, onStore));
  // Rows of an album or mix play inside it, so the rest follows.
  const rows = page.sections.find((s) => s.items.some(isTrack));
  if (rows) {
    orders.set(path, rows.items.filter(isPlayable).map((t) => t.id));
    rows.items = rows.items.map((t) => (isPlayable(t) ? { ...t, play: { path, trackId: t.id } } : t));
  }
  return page.header ? page : { ...page, header: i };
}

/** Every track of something that can be played, in order. */
async function tracksOf(i: Item): Promise<string[]> {
  if (isTrack(i) || i.kind === 'video') return [i.id];
  const page = await openPage(i), path = `/${i.kind}/${i.id}`;
  if (page.more) {
    const ref = JSON.parse(page.more) as ListRef;
    for (let l = readList(ref); l && !l.complete && l.count < 1000; l = readList(ref)) await growList(ref, l.count);
    return readList(ref)?.ids ?? [];
  }
  const ids = orders.get(path) ?? page.sections.flatMap((s) => s.items).filter(isPlayable).map((t) => t.id);
  if (!ids.length) throw new BridgeError('unsupported', 'There is nothing in here to play.');
  return ids;
}

/** TIDAL's player only queues tracks it has details for, so give it back the ones it loaded earlier. */
function remember(ids: string[]) {
  const have = state()?.content.mediaItems ?? {};
  const items = Object.fromEntries(ids.filter((id) => !have[id] && known.has(id)).map((id) => [id, { type: typeOf(known.get(id)), item: known.get(id) }]));
  if (Object.keys(items).length) send('content/LAZY_LOAD_MEDIA_ITEMS_SUCCESS', { items });
  return ids.filter((id) => have[id] || items[id]).map(asId);
}

// Playing

const nowId = () => String(state()?.playbackControls.mediaProduct?.productId ?? '');

async function playThroughStore(path: string, ids: string[], first: string, shuffle: boolean): Promise<boolean> {
  const kind = path.startsWith('/video') ? 'video' : 'track';
  if (!state()?.content.mediaItems?.[first] && !known.has(first)) {
    send('content/LOAD_SINGLE_MEDIA_ITEM', { id: asId(first), itemType: kind });
    await until(() => state()?.content.mediaItems?.[first], 4000, 'TIDAL').catch(() => {});
  }
  const usable = remember(ids), at = usable.findIndex((id) => String(id) === first);
  if (at < 0) return false;
  const [, type, id] = path.split('/');
  send('playQueue/ADD_NOW', {
    context: { type: ['album', 'playlist', 'mix', 'artist'].includes(type) ? type : 'UNKNOWN', id }, mediaItemIds: usable, fromIndex: at, overwritePlayQueue: true,
  });
  try {
    await until(() => nowId() === first, 5000, 'TIDAL');
  } catch {
    return false;
  }
  if (shuffle && !state()?.playQueue.shuffleModeEnabled) send('playQueue/ENABLE_SHUFFLE_MODE_AND_SHUFFLE_ITEMS', { shuffleSeed: Math.random() });
  if (state()?.playbackControls.playbackState !== 'PLAYING') send('playbackControls/PLAY');
  return true;
}

let lastPlay = 0;
async function play(i: Item, shuffle: boolean) {
  const token = i.play as { path: string; trackId?: string } | null;
  if (!token || !PATH.test(token.path)) throw new BridgeError('unsupported', 'This cannot be played directly.');
  const mine = ++lastPlay;
  await started();
  if (store()) {
    const ids = token.trackId ? (orders.get(token.path) ?? [token.trackId]) : await tracksOf(i);
    const first = token.trackId ?? ids[shuffle ? Math.floor(Math.random() * ids.length) : 0];
    if (mine !== lastPlay || await playThroughStore(token.path, ids, first, shuffle)) return;
  }
  // The page's own play button, as a second way.
  const find = () => token.trackId
    ? q(`[data-test="tracklist-row"][data-track-id="${CSS.escape(token.trackId)}"] [data-test="play-button"]`)
    : test(shuffle ? 'shuffle-all' : 'play-all');
  // Rows of videos have an address of our own making. TIDAL knows each video by its page.
  const path = i.kind === 'video' && token.trackId ? `/video/${token.trackId}` : token.path;
  const old = find(), here = location.pathname.endsWith(path);
  if (!here) go(path);
  const button = await until(() => {
    if (mine !== lastPlay) return document.body;
    const b = find();
    return b && (here || token.trackId || b !== old) ? b : null;
  }, 12_000, 'The TIDAL page');
  if (mine === lastPlay) button.click();
}

function press(name: string, action?: string) {
  const b = test(name);
  if (b) return b.click();
  if (!action || !store()) throw new BridgeError('notReady', 'Nothing is playing on TIDAL.');
  send(action);
}

async function seek(to: number) {
  const m = media(), end = m?.duration || to;
  if (!m) throw new BridgeError('notReady', 'Nothing is playing on TIDAL.');
  const near = () => { const now = media(); return !!now && Math.abs(now.currentTime - to) < 3; };
  if (store()) {
    send('playbackControls/SEEK', Math.min(to, end));
    for (let n = 0; n < 15 && !near(); n++) await sleep(100);
  }
  if (!near()) m.currentTime = Math.min(to, end);
}

const checked = (name: string) => { const b = test(name); return b ? b.getAttribute('aria-checked') === 'true' : null; };
const REPEAT = ['off', 'all', 'one'] as const;
function repeatMode(): Playback['repeat'] {
  const s = state();
  if (s) return REPEAT[s.playQueue.repeatMode] ?? 'off';
  const on = checked('repeat');
  if (on === null) return null;
  if (!on) return 'off';
  return test('repeat')?.querySelector('use')?.getAttribute('href') === '#player__repeat-once' ? 'one' : 'all';
}
const shuffled = () => state()?.playQueue.shuffleModeEnabled ?? checked('shuffle');

let volume: number | null = null;
function applyVolume() {
  if (volume === null) return;
  const s = state(), m = media();
  if (s) {
    if (Math.abs(s.playbackControls.volume - volume * 100) >= 1) send('playbackControls/SET_VOLUME', { volume: Math.round(volume * 100) });
  } else if (m && Math.abs(m.volume - volume) > 0.01) m.volume = volume;
}

// The queue

async function queueAdd(i: Item, next: boolean) {
  const ids = remember(await tracksOf(i));
  if (!ids.length) throw new BridgeError('failed', 'TIDAL has no details for this yet. Open its page, then try again.');
  if (!state()?.playQueue.elements.length) return play(i, false);
  const before = state()!.playQueue.elements.length;
  send(next ? 'playQueue/ADD_NEXT' : 'playQueue/ADD_LAST', { context: { type: 'UNKNOWN' }, mediaItemIds: ids });
  await until(() => state()!.playQueue.elements.length > before, 4000, 'TIDAL\'s queue');
}
const element = (index: number, id: string) => {
  guard(adapter.queue().items, index, id);
  return state()!.playQueue.elements[index];
};
const queueShows = (check: () => boolean) => until(check, 3000, 'TIDAL\'s queue');

let queueFrom: unknown[] = [], queueView: Queue = { items: [], index: null };

// The collection

const needAccount = (what: string) => {
  if (!signedIn() && !state()?.session?.userId) throw new BridgeError('signInRequired', `Sign in to TIDAL to ${what}.`);
};

async function save(i: Item, on: boolean) {
  needAccount('save this');
  const type = (i.save as { type?: string } | null)?.type;
  if (!type) throw new BridgeError('unsupported', 'TIDAL cannot save this.');
  if (savedState(i) === on) return;
  await change('content/TOGGLE_FAVORITE_ITEMS', { from: 'heart', items: [{ itemId: asId(i.id), itemType: type }] }, /favorites|collection|folders/i, () => savedState(i) === on);
}

async function myPlaylists(): Promise<Item[]> {
  const from = Date.now(), isFolders = (c: Capture) => /my-collection\/playlists|\/folders|users\/\d+\/playlists/.test(c.url.pathname);
  await started();
  if (store()) send('content/LOAD_CREATED_PLAYLISTS', { getAll: true, reset: true });
  // The page's own side menu loads these, so the page on screen can usually stay where it is.
  let moved = false;
  await until(() => {
    const waited = Date.now() - from, any = captures.some(isFolders);
    if (captures.some((c) => isFolders(c) && c.at >= from) || (any && waited > 1200)) return true;
    if (!moved && waited > 2000) { moved = true; go('/my-collection/playlists'); }
    return waited > 6000;
  }, 7000, 'TIDAL');
  await sleep(200);
  const all = new Map<string, Item>();
  const mine = Object.values(state()?.content.playlists ?? {}).map(parseEntity);
  const seen = parseLibrary(captures.filter(isFolders).map((c) => c.json)).sections.flatMap((s) => s.items);
  for (const i of [...mine, ...seen]) {
    if (i?.kind !== 'playlist' || all.has(i.id)) continue;
    const m = mark(i);
    if (m.editable || m.saved) all.set(i.id, m);
  }
  return [...all.values()];
}

async function library(section: LibrarySection): Promise<Page> {
  needAccount('see your collection');
  if (section === 'playlists') {
    const items = await myPlaylists();
    return plain(items.length ? [{ title: '', layout: 'shelf', items, all: null }] : []);
  }
  const path = `/my-collection/${section}`, group = { tracks: 'trackLists', videos: 'trackLists', albums: 'albumLists', artists: 'artistLists', mixes: 'mixLists' }[section as 'tracks'] ?? 'mixLists';
  const names = new RegExp(`favorites/${section}|my-?collection.*${section}`, 'i');
  const isCollection = (c: Capture) => names.test(c.url.pathname) && !/\/ids$/.test(c.url.pathname);
  await started();
  go(path);
  const ref = await loaded(() => findList(group, names), () => captures.some(isCollection));
  const page = ref === 'captured' ? parseLibrary(captures.filter(isCollection).map((c) => c.json)) : listPage(ref, path);
  page.sections.forEach((s) => { s.title = ''; });
  // TIDAL knows how much is saved. Showing nothing would be wrong then.
  if (!page.sections.length && (state()?.favorites?.[section]?.length ?? 0) > 0) throw new BridgeError('failed', `TIDAL did not send your ${section}. Try again in a moment.`);
  return page;
}

async function create(title: string, description: string, first: Item | null): Promise<Reply> {
  needAccount('create a playlist');
  const ids = first ? remember(await tracksOf(first)) : [];
  const before = new Set(Object.keys(state()?.content.playlists ?? {}));
  const fresh = () => Object.values(state()?.content.playlists ?? {}).find((p) => !before.has(p.uuid) && p.title === title && isMine(p.uuid));
  await change('folders/CREATE_PLAYLIST', { title, description, folderId: 'root', ids }, /playlists|folders/i, () => !!fresh());
  const made = await until(fresh, 6000, 'TIDAL');
  return { type: 'created', item: { ...mark(parseEntity(made)!), editable: true } };
}

const listOf = (id: string) => { const ref = findList('trackLists', new RegExp(`playlists/${id}`)); return ref ? readList(ref) : null; };
const rowsOf = (p: Item, index: number, id: string) => {
  const l = listOf(p.id);
  if (l && l.ids[index] !== id) throw new BridgeError('failed', 'The playlist changed in the meantime. Open it again.');
  return l;
};
const editPath = (p: Item) => new RegExp(`playlists/${p.id}`);

// Searching

const GROUPS = [
  ['tracks', 'Tracks', 'trackLists'], ['albums', 'Albums', 'albumLists'], ['artists', 'Artists', 'artistLists'], ['playlists', 'Playlists', 'playlistLists'], ['videos', 'Videos', 'trackLists'],
] as const;
const same = (a: string | null | undefined, b: string) => (a ?? '').trim().toLowerCase() === b.toLowerCase();
const asksFor = (u: URL, query: string) => same(u.searchParams.get('query') ?? u.searchParams.get('q'), query);

/** Search results: TIDAL's ranked answer when it can be read, and the lists its page keeps for each kind. */
async function search(query: string, only: string | null): Promise<Page> {
  const isIt = (c: Capture) => /search/.test(c.url.pathname) && !/suggest/.test(c.url.pathname) && asksFor(c.url, query);
  const list = (kind: string, group: string): ListRef | null => {
    const names = Object.keys(state()?.content[group] ?? {});
    const name = names.find((n) => { const [a, b, ...rest] = n.split('/'); return a === 'search' && b === kind && same(safeDecode(rest.join('/')), query); });
    return name ? { group, name } : null;
  };
  const lists = () => GROUPS.map(([kind, , group]) => list(kind, group));
  const settled = (r: ListRef | null) => { const l = r && readList(r); return !!l && (l.count > 0 || l.complete); };
  const path = `/search?q=${encodeURIComponent(query)}`;
  await started();
  const from = Date.now();
  let asked = false;
  if (!captures.some((c) => isIt(c) && Date.now() - c.at < FRESH_MS)) {
    go(path);
    await until(() => {
      if (captures.some((c) => isIt(c) && c.at >= from)) return true;
      const found = lists(), waited = Date.now() - from;
      // Lists are the fuller answer, but only once every kind has arrived.
      if (waited > 800 && found.every(settled)) return true;
      if (!asked && waited > 2500) {
        asked = true;
        found.filter((r) => r && !settled(r)).forEach((r) => loadList(r!));
      }
      return waited > 7000 && found.some(settled);
    }, 14_000, 'TIDAL');
  }
  const raw = captures.filter(isIt).at(-1)?.json;
  const found = raw ? parseSearch(raw) : { ...plain([]), message: 'No results found on TIDAL.' };
  const groups = GROUPS.flatMap(([kind, title, group], n) => {
    const ref = lists()[n], own = found.sections.find((s) => s.title === title);
    const rows = settled(ref) ? listPage(ref!, `/search/${kind}`) : null;
    const items = rows?.sections[0]?.items.length ? rows.sections[0].items : own?.items ?? [];
    return items.length ? [{ kind, more: rows?.more ?? null, section: { title, layout: group === 'trackLists' ? 'list' as const : 'shelf' as const, items, all: null } }] : [];
  });
  const filters = groups.length ? [{ label: 'Top results', selected: !only, token: null }, ...groups.map((g) => ({ label: g.section.title, selected: g.kind === only, token: { only: g.kind } }))] : [];
  const one = groups.find((g) => g.kind === only);
  if (only) return { ...plain(one ? [{ ...one.section, title: '' }] : [], one?.more), filters };
  const top = found.sections.find((s) => s.title === 'Top results');
  const sections = [...(top ? [top] : []), ...(top && top.items.length >= 8 ? [] : groups.map((g) => ({ ...g.section, items: g.section.items.slice(0, 12) })))];
  return { ...found, sections, filters, message: sections.length ? null : found.message };
}
const safeDecode = (t: string) => { try { return decodeURIComponent(t); } catch { return t; } };

const box = () => q<HTMLInputElement>('[data-test="search-input"], [class*="searchField"] input, input[type="search"], [data-test*="search"] input, header input');
let boxFailed = 0, typing = 0;

/**
 * Suggestions come from TIDAL itself: TAORUS types into the search box of the
 * official page, which then loads what its own menu would show.
 */
async function suggest(query: string): Promise<Suggestions> {
  const past = (state()?.search?.recentSearches ?? []).filter((s) => s.kind === 'search' && s.text).map((s) => ({ text: s.text, past: true, forget: null }));
  if (!query) return { searches: past.slice(0, 8), items: [] };
  await started();
  const mine = ++typing;
  const answer = () => captures.filter((c) => /suggest/.test(c.url.pathname) && asksFor(c.url, query)).at(-1);
  const field = box();
  if (!answer() && boxFailed < 3) {
    if (field) {
      field.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, query);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (store()) send('search/SET_SEARCH_PHRASE', { searchPhrase: query });
    await until(() => answer() || mine !== typing, 3000, 'TIDAL').catch(() => { boxFailed++; });
  }
  const found = answer();
  if (found) {
    boxFailed = 0;
    return parseSuggestions(found.json);
  }
  if (mine !== typing) return { searches: [], items: [] };
  // The menu's data did not come. The results themselves are the next best thing.
  const results = await search(query, null);
  return { searches: past.filter((s) => s.text.toLowerCase().startsWith(query.toLowerCase())).slice(0, 3), items: results.sections.flatMap((s) => s.items.slice(0, 4)).slice(0, 10) };
}

// Words and names

async function lyrics(i: Item): Promise<Reply> {
  if (i.kind === 'video') throw new BridgeError('notFound', 'TIDAL has no lyrics for videos.');
  const isIt = (c: Capture) => c.url.pathname.includes(`/${i.id}`) && /lyrics/.test(c.url.href);
  const inStore = () => { const all = state()?.content.lyrics; return all?.[i.id] ?? (all && Object.values(all).find((l) => String(l?.trackId) === i.id)) ?? null; };
  const have = () => inStore() ?? captures.filter(isIt).at(-1)?.json ?? null;
  if (!have()) {
    send('content/LOAD_ITEM_LYRICS', { itemId: asId(i.id), itemType: 'track' });
    await until(have, 7000, 'TIDAL').catch(() => null);
  }
  const found = parseLyrics(have());
  if (!found) throw new BridgeError('notFound', 'TIDAL has no lyrics for this track.');
  return { type: 'lyrics', lyrics: found };
}

async function credits(i: Item): Promise<Reply> {
  if (isTrack(i) && store()) {
    const isIt = (c: Capture) => new RegExp(`/tracks/${i.id}/(contributors|credits)`).test(c.url.pathname);
    const have = () => { const s = state()?.content.trackContributors?.[i.id]; return parseTrackCredits(s?.credits ?? s ?? captures.filter(isIt).at(-1)?.json); };
    if (!have().length) {
      send('content/LOAD_ITEM_CONTRIBUTORS', { itemId: asId(i.id), itemType: 'track' });
      await until(() => have().length, 6000, 'TIDAL').catch(() => null);
    }
    if (have().length) return { type: 'credits', credits: have() };
  }
  const album = i.kind === 'album' ? i.id : (i.album?.id ?? trackById(i.id).album?.id);
  if (!album) throw new BridgeError('notFound', 'TIDAL lists no credits here.');
  const raw = await read(`/album/${album}`, (u) => u.pathname === '/v1/pages/album' && u.searchParams.get('albumId') === album);
  return { type: 'credits', credits: parseAlbumCredits(raw) };
}

const QUALITIES = [
  { value: 'LOW', label: 'Low, 96 kbps' }, { value: 'HIGH', label: 'Low, 320 kbps' },
  { value: 'LOSSLESS', label: 'High, lossless' }, { value: 'HI_RES_LOSSLESS', label: 'Max, up to 24-bit 192 kHz' },
];
const NAMES: Record<string, string> = { LOW: 'Low', HIGH: 'Low', LOSSLESS: 'High', HI_RES: 'Max', HI_RES_LOSSLESS: 'Max' };
function qualityNow(): string | null {
  const c = state()?.playbackControls.playbackContext, name = NAMES[c?.actualAudioQuality ?? ''];
  if (!name) return /^quality-badge-(.+)$/.exec(q<HTMLElement>('#footerPlayer [data-test^="quality-badge-"]')?.dataset.test ?? '')?.[1] ?? null;
  return c?.bitDepth && c.sampleRate ? `${name}, ${c.bitDepth}-bit ${c.sampleRate / 1000} kHz` : name;
}

const safeHost = (u: string) => { try { return new URL(u).hostname; } catch { return 'unreadable'; } };
const isPreview = () => state()?.playbackControls.playbackContext?.actualAssetPresentation === 'PREVIEW';

const isVideoNow = () => parseEntity(state()?.content.mediaItems?.[nowId()])?.kind === 'video';

/** TIDAL's own switches that its page keeps in the open. A switch whose value is missing is not offered. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SWITCHES: { id: string; label: string; detail: string; read: (s: any) => boolean | null; write: (on: boolean) => [string, unknown] }[] = [
  { id: 'autoplay', label: 'Autoplay', detail: 'Keeps playing similar music when your queue ends.', read: (s) => s.autoPlay ?? null, write: (on) => ['settings/SET_AUTOPLAY', on] },
  { id: 'normalize', label: 'Normalize volume', detail: 'Sets the same volume level for all tracks.', read: (s) => (typeof s.audioNormalization === 'string' ? s.audioNormalization !== 'NONE' : null), write: () => ['settings/TOGGLE_NORMALIZATION', undefined] },
  { id: 'explicit', label: 'Allow explicit music', detail: 'When off, TIDAL does not play music marked E.', read: (s) => s.explicitContentEnabled ?? null, write: (on) => ['settings/SET_EXPLICIT_CONTENT_TOGGLE', { isEnabled: on }] },
];
function preferences(): PreferenceGroup[] {
  const s = state()?.settings;
  const items = s ? SWITCHES.flatMap((w) => { const on = w.read(s); return typeof on === 'boolean' ? [{ id: w.id, label: w.label, detail: w.detail, on }] : []; }) : [];
  return items.length ? [{ title: 'Playback', items }] : [];
}
async function setPreference(id: string, on: boolean) {
  const w = SWITCHES.find((x) => x.id === id), now = () => w?.read(state()?.settings ?? {});
  if (!w || typeof now() !== 'boolean') throw new BridgeError('unsupported', 'TIDAL does not offer this setting here.');
  if (now() === on) return;
  const [type, payload] = w.write(on);
  send(type, payload);
  await until(() => now() === on, 3000, 'TIDAL');
}

/** Names and sizes only. Long numbers and ids are masked, so nothing personal is written down. */
function inspect(): string[] {
  const mask = (t: string) => t.replace(/[\w-]{32,}/g, '#').replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, '#').replace(/\d{4,}/g, '#');
  const uniq = (l: string[]) => [...new Set(l.map(mask))].slice(0, 25).join(', ');
  const s = state(), c = s?.content ?? {};
  return [
    `store found: ${!!s}, sign-in button seen: ${signedOut()}, account known: ${!!s?.session?.userId}`,
    `page: ${mask(location.pathname)}, hidden: ${document.hidden}, search box: ${!!box()}, search box misses: ${boxFailed}`,
    `dynamic pages: ${uniq(Object.entries(c.dynamicPages ?? {}).map(([k, v]) => `${k} (${v?.rows?.length ?? 0} rows, ${Object.keys(v?.rows?.[0]?.modules?.[0] ?? {}).join('+')})`))}`,
    `content: ${Object.keys(c).map((k) => `${k} ${Object.keys(c[k] ?? {}).length}`).join(', ')}`,
    ...['trackLists', 'albumLists', 'artistLists', 'mixLists', 'playlistLists'].map((g) => `${g}: ${uniq(Object.entries(c[g] ?? {}).map(([k, v]) => `${k} (${v?.dataApiPath ?? 'no path'}, ${readList({ group: g, name: k })?.count ?? 'unread'} of ${v?.totalNumberOfItems ?? '?'})`))}`),
    `playlist pictures: ${(() => { const all = Object.values(c.playlists ?? {}), n = (f: (p: Record<string, unknown>) => unknown) => all.filter(f).length; return `custom ${n((p) => p?.customImageUrl)}, square ${n((p) => p?.squareImage)}, wide ${n((p) => p?.image)}, none ${n((p) => !p?.customImageUrl && !p?.squareImage && !p?.image)}`; })()}`,
    `custom picture hosts: ${uniq(Object.values(c.playlists ?? {}).flatMap((p) => (p?.customImageUrl ? [safeHost(p.customImageUrl)] : [])))}`,
    `videos known: ${Object.values(c.mediaItems ?? {}).filter((x) => parseEntity(x)?.kind === 'video').length}, playing a video: ${isVideoNow()}, players: ${[...document.querySelectorAll<HTMLMediaElement>('video, audio')].map((e) => `${e.tagName.toLowerCase()} ${e instanceof HTMLVideoElement ? `${e.videoWidth}x${e.videoHeight}` : ''} ready ${e.readyState} protected ${!!e.mediaKeys} source ${!!(e.currentSrc || e.srcObject)}`).join('; ')}`,
    `preview: ${isPreview()}, sound: ${s?.playbackControls.playbackContext?.actualAssetPresentation}`,
    `saved: ${Object.entries(s?.favorites ?? {}).map(([k, v]) => `${k} ${Array.isArray(v) ? v.length : typeof v}`).join(', ')}`,
    `queue: ${s?.playQueue.elements.length ?? 0}, playback: ${s?.playbackControls.playbackState}, quality: ${s?.settings.quality?.streaming}, playing: ${qualityNow()}`,
    `settings: ${uniq(Object.entries(s?.settings ?? {}).map(([k, v]) => (typeof v === 'boolean' ? `${k} ${v}` : k)))}`,
    `lyrics shape: ${uniq(Object.keys(Object.values(c.lyrics ?? {})[0] ?? {}))}`, `credits shape: ${uniq(Object.keys(Object.values(c.trackContributors ?? {})[0] ?? {}))}`,
    `answers read: ${uniq(captures.map((x) => x.url.pathname))}`, `answers not read: ${uniq([...unread].map(([k, v]) => `${k} ${v}`))}`, `changes sent by the page: ${writes.map((w) => `${mask(w.path)} ${w.ok ? 'ok' : 'refused'}`).join(', ')}`,
  ];
}

const page = (p: Page): Reply => ({ type: 'page', page: marked(p) });

/** Requests that move the official page around. Looking for covers waits for these. */
const MOVES = new Set(['playItem', 'queueAdd', 'home', 'explore', 'library', 'search', 'suggest', 'open', 'more', 'credits', 'radio', 'editablePlaylists', 'createPlaylist', 'playlistAdd']);

const adapter: Adapter & { answer: Adapter['handle'] } = {
  arrived: () => !!test('main'),

  async handle(r) {
    if (!MOVES.has(r.op)) return this.answer(r);
    working++;
    try { return await this.answer(r); } finally { working--; }
  },

  async answer(r) {
    switch (r.op) {
      case 'play': if (!test('pause')) press('play', 'playbackControls/PLAY'); return DONE;
      case 'pause': if (!test('play')) press('pause', 'playbackControls/PAUSE'); return DONE;
      case 'next': press('next', 'playbackControls/SKIP_NEXT'); return DONE;
      case 'previous': press('previous', 'playbackControls/SKIP_PREVIOUS'); return DONE;
      case 'seek': await seek(r.seconds); return DONE;
      case 'setVolume': volume = r.volume; applyVolume(); return DONE;
      case 'setShuffle':
        if (shuffled() !== r.on) press('shuffle', 'playQueue/TOGGLE_SHUFFLE');
        await until(() => shuffled() === r.on, 2000, 'Shuffle');
        return DONE;
      case 'setRepeat':
        if (store()) send('playQueue/SET_REPEAT_MODE', REPEAT.indexOf(r.mode));
        else for (let i = 0; i < 3 && repeatMode() !== r.mode; i++) { press('repeat'); await sleep(150); }
        await until(() => repeatMode() === r.mode, 2000, 'Repeat');
        return DONE;
      case 'playItem': await play(r.item, r.shuffle); return DONE;
      case 'radio': {
        const own = state()?.content.mediaItems?.[r.item.id]?.item ?? known.get(r.item.id);
        const mix = (own as { mixes?: Record<string, string> } | undefined)?.mixes?.TRACK_MIX;
        if (!mix) throw new BridgeError('notFound', 'TIDAL has no radio for this track.');
        await play(item({ id: mix, kind: 'mix', title: r.item.title, play: { path: `/mix/${mix}` }, open: { path: `/mix/${mix}` } }), false);
        return DONE;
      }
      case 'queueJump': send('playQueue/MOVE_TO', r.index); return DONE;
      case 'queueAdd': await queueAdd(r.item, r.next); return DONE;
      case 'queueRemove': {
        const e = element(r.index, r.id);
        if (state()!.playQueue.currentIndex === r.index) throw new BridgeError('unsupported', 'This track is playing. Skip it instead.');
        send('playQueue/REMOVE_ELEMENT', { uid: e.uid });
        await queueShows(() => !state()!.playQueue.elements.some((x) => x.uid === e.uid));
        return DONE;
      }
      case 'queueMove': {
        const e = element(r.from, r.id);
        send('playQueue/MOVE_TRACK', { fromIndex: r.from, toIndex: r.to });
        await queueShows(() => r.from === r.to || state()!.playQueue.elements[r.from]?.uid !== e.uid);
        return DONE;
      }
      case 'queueClear': {
        const { elements, currentIndex } = state()?.playQueue ?? { elements: [], currentIndex: 0 };
        for (const e of elements.slice(currentIndex + 1)) send('playQueue/REMOVE_ELEMENT', { uid: e.uid });
        return DONE;
      }
      case 'home': return page(parseFeed(await read('/', (u) => u.pathname.startsWith('/v2/home/feed'))));
      case 'explore': return page(parseAny(await read('/explore', (u) => /\/explore(\/|$)/.test(u.pathname), loadPage('pages/explore'))));
      case 'library': return page(await library(r.section));
      case 'search': return page(await search(r.query.trim(), (r.filter as { only?: string } | null)?.only ?? null));
      case 'suggest': { const found = await suggest(r.query.trim()); return { type: 'suggestions', suggestions: { ...found, items: found.items.map(mark) } }; }
      case 'compilation': throw new BridgeError('unsupported', 'TIDAL gives its videos no chapters.');
      case 'forgetSearch': throw new BridgeError('unsupported', 'TIDAL searches can only be removed on the TIDAL page.');
      case 'open': return page(await openPage(r.item));
      case 'more': {
        const t = JSON.parse(r.token) as ListRef & { path: string; from: number };
        await growList(t, t.from);
        return page(listPage(t, t.path, t.from));
      }
      case 'lyrics': return lyrics(r.item);
      case 'credits': return credits(r.item);
      case 'save': await save(r.item, r.on); return DONE;
      case 'editablePlaylists': {
        needAccount('see your playlists');
        const items = (await myPlaylists()).filter((i) => i.editable);
        return page(plain(items.length ? [{ title: '', layout: 'list', items, all: null }] : []));
      }
      case 'createPlaylist': return create(r.title.trim(), r.description, r.item);
      case 'editPlaylist': {
        const playlistMeta = { title: r.title.trim(), description: r.description };
        await change('content/UPDATE_PLAYLIST', { playlistUUID: r.playlist.id, playlistMeta }, editPath(r.playlist), () => false);
        return DONE;
      }
      case 'deletePlaylist':
        await change('content/DELETE_PLAYLIST', { playlistUUID: r.playlist.id }, /playlists|folders/i, () => !state()?.content.playlists?.[r.playlist.id]);
        return DONE;
      case 'playlistAdd': {
        const ids = remember(await tracksOf(r.item));
        if (!ids.length) throw new BridgeError('failed', 'TIDAL has no details for this yet. Open its page, then try again.');
        await change('content/ADD_MEDIA_ITEMS_TO_PLAYLIST', { playlistUUID: r.playlist.id, mediaItemIdsToAdd: ids, onDupes: 'SKIP', showNotification: false }, editPath(r.playlist), () => false);
        return DONE;
      }
      case 'playlistRemove': {
        rowsOf(r.playlist, r.index, r.item.id);
        await change('content/REMOVE_MEDIA_ITEMS_FROM_PLAYLIST', {
          playlistUUID: r.playlist.id, mediaItemId: asId(r.item.id), removeIndices: [r.index], currentOrder: 'INDEX', currentDirection: 'ASC',
        }, editPath(r.playlist), () => false);
        return DONE;
      }
      case 'playlistMove':
        rowsOf(r.playlist, r.from, r.item.id);
        await change('content/MOVE_PLAYLIST_MEDIA_ITEMS', { playlistUUID: r.playlist.id, indices: [r.from], moveToIndex: r.to > r.from ? r.to + 1 : r.to }, editPath(r.playlist), () => false);
        return DONE;
      case 'setQuality':
        if (!QUALITIES.some((o) => o.value === r.value)) throw new BridgeError('unsupported', 'TIDAL has no such quality.');
        // TIDAL reads `to`, and wants to know what was chosen before. A bare name leaves it without any quality.
        send('settings/SET_STREAMING_QUALITY', { from: state()?.settings.quality?.streaming ?? r.value, to: r.value });
        await until(() => state()?.settings.quality?.streaming === r.value, 3000, 'TIDAL').catch(() => {
          const now = QUALITIES.find((o) => o.value === state()?.settings.quality?.streaming);
          throw new BridgeError('failed', now ? `TIDAL kept ${now.label}. Your plan may not include the other one.` : 'TIDAL did not take this quality. Try another one.');
        });
        return DONE;
      case 'preferences': await started(); return { type: 'preferences', groups: preferences() };
      case 'setPreference': await setPreference(r.id, r.on); return DONE;
      case 'setMode': throw new BridgeError('unsupported', 'TIDAL keeps songs and videos apart.');
      case 'covers': return { type: 'covers', images: await covers(r.item) };
      case 'stage': return DONE; // Handled before it gets here.
      case 'inspect': return { type: 'report', lines: inspect() };
    }
  },

  picture() {
    const m = media();
    return m instanceof HTMLVideoElement && m.videoWidth > 0 && isVideoNow() ? { box: m, advert: false } : null;
  },

  status() {
    return {
      account: signedIn() || state()?.session?.userId ? 'signedIn' : signedOut() ? 'signedOut' : 'unknown',
      attention: robotCheck() ? 'TIDAL wants to check that you are a person. Open the TIDAL page to continue.' : null,
    };
  },

  playback(): Playback {
    const m = media(), s = state(), meta = navigator.mediaSession?.metadata;
    const link = q<HTMLAnchorElement>('[data-test="track-info"] a[href*="/track/"], [data-test^="footer-track-title"] a');
    const id = nowId() || (/\/track\/(\d+)/.exec(link?.href ?? '')?.[1] ?? '');
    const own = parseEntity(s?.content.mediaItems?.[id]);
    const playing = s ? s.playbackControls.playbackState === 'PLAYING' : !!test('pause');
    const waiting = s?.playbackControls.playbackState === 'STALLED' || (playing && !!m && m.readyState < 3);
    const art = [...(meta?.artwork ?? [])].at(-1)?.src;
    const fromPage = meta?.title ? item({
      id, kind: 'track', title: meta.title, subtitle: meta.artist, artists: meta.artist ? [{ name: meta.artist, id: null }] : [],
      album: meta.album ? { name: meta.album, id: null } : null, artwork: art?.startsWith('https://') ? art : null,
      duration: m && Number.isFinite(m.duration) ? m.duration : null,
    }) : null;
    const shown = own ?? fromPage, choice = s?.settings.quality?.streaming ?? null;
    return {
      status: !shown || (!m && !playing) ? 'idle' : waiting ? 'buffering' : playing ? 'playing' : 'paused',
      item: shown && mark(shown),
      position: m ? Math.round(m.currentTime * 10) / 10 : 0,
      duration: m && Number.isFinite(m.duration) ? Math.round(m.duration * 10) / 10 : (shown?.duration ?? 0),
      volume: volume ?? (s ? s.playbackControls.volume / 100 : m?.volume ?? 1),
      shuffle: shuffled(), repeat: repeatMode(), advert: false, preview: isPreview(), picture: !!this.picture(), modes: [], mode: null,
      quality: this.picture() ? `${(m as HTMLVideoElement).videoHeight}p` : own?.kind === 'video' ? null : qualityNow(),
      // A setting without a value can still be given one.
      qualities: s?.settings.quality ? QUALITIES : [], qualityChoice: choice,
      error: m?.error ? `TIDAL could not play this ${own?.kind === 'video' ? 'video' : 'track'}.` : null,
    };
  },

  queue(): Queue {
    const s = state();
    if (!s) return queueView;
    const { elements, currentIndex } = s.playQueue, from = [elements, currentIndex, s.content.mediaItems, s.favorites];
    if (from.every((v, n) => v === queueFrom[n])) return queueView;
    queueFrom = from;
    const items = elements.slice(0, 500).map((e) => mark(trackById(String(e.mediaItemId))));
    queueView = { items, index: currentIndex >= 0 && currentIndex < items.length ? currentIndex : null };
    return queueView;
  },
};

if (window.top === window && /^(listen\.)?tidal\.com$/.test(location.hostname)) {
  english();
  listen();
  addEventListener('playing', (e) => { const m = e.target; if (m instanceof HTMLMediaElement && !(m.muted && m.loop)) heardLast = m; }, true);
  addEventListener('playing', applyVolume, true);
  start(adapter);
}
