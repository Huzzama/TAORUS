// Spotify adapter. The official page plays, keeps the queue and asks for all
// data. TAORUS calls the page's own player and library, moves the hidden page
// to the place it wants to read, and reads the answer the page gets.
import type { Item, LibrarySection, Page, Playback, Queue, Repeat, Reply, Suggestions } from '../../../shared';
import { type Adapter, BridgeError, DONE, guard, item, pathOf, start, until } from '../runtime';
import { Answers, kindOf, type Answer, type Kind } from './answers';
import { type Extent, idOf, inside, page as blank, parseAlbum, parseArtist, parseBrowse, parseEntity, parseFeed, parseLyrics, parseOwn, parsePlaylist, parseSearch, parseTop, URI } from './parse';
import { kept, type PlayerState, type Row, service, type Song } from './platform';

const answers = new Answers();
/** Refusals of the page itself come without words for a listener. */
async function asked<T>(work: Promise<T>, refused: string): Promise<T> {
  try { return await work; } catch (e) {
    if (e instanceof BridgeError) throw e;
    console.warn('[taorus]', e instanceof Error ? e.message : 'refused');
    throw new BridgeError('failed', refused);
  }
}
const ready = () => until(() => service('PlayerAPI'), 20_000, 'Spotify');

let account: boolean | null = null;
/** The library answers this without naming anyone. */
function signedIn(): boolean | null {
  if (account !== null) return account;
  const library = service('LibraryAPI');
  if (!library) return null;
  try { library.checkIfLoggedIn(); account = true; } catch { account = false; }
  return account;
}
async function needAccount(what: string) {
  await ready();
  if (!signedIn()) throw new BridgeError('signInRequired', `Sign in to Spotify to ${what}.`);
}

// Reading

type Known = { page: Page; at: number; top: Item[] };
const FRESH_MS = 10 * 60_000;
const known = new Map<string, Known>();
let turn: Promise<unknown> = Promise.resolve();
/** One place at a time, because there is one page. */
function alone<T>(work: () => Promise<T>): Promise<T> {
  const mine = turn.then(work);
  turn = mine.catch(() => {});
  return mine;
}
const go = (path: string) => service('History')!.push(path);

const token = (e: Extent) => (e.read < e.total ? JSON.stringify({ uri: e.uri, from: e.read }) : null);
function read({ kind, data }: Answer): Page | null {
  if (kind === 'album' || kind === 'playlist') {
    const found = kind === 'album' ? parseAlbum(data) : parsePlaylist(data);
    // Only playlists have a service that hands out the rest. Longer albums say so.
    return found && { ...found.page, more: kind === 'playlist' ? token(found.extent) : null, facts: kind === 'album' && found.extent.read < found.extent.total ? [...found.page.facts, `The first ${found.extent.read} are shown`] : found.page.facts };
  }
  return kind === 'artist' ? parseArtist(data) : kind === 'search' ? parseSearch(data) : kind === 'browse' ? parseBrowse(data) : parseFeed(data);
}

/** What has to be asked to fill a place, so that a late answer to something else is not taken for it. */
function wanted(path: string): { kind: Kind; about: string } {
  const [, a, b] = path.split('/');
  switch (a) {
    case '': return { kind: 'home', about: '' };
    case 'search': return b ? { kind: 'search', about: decodeURIComponent(b) } : { kind: 'browse', about: '' };
    case 'genre': return { kind: 'genre', about: `spotify:page:${b}` };
    case 'section': return { kind: 'section', about: `spotify:section:${b}` };
    default: return { kind: a as Kind, about: `spotify:${a}:${b}` };
  }
}

/** What the page asked by itself, such as Home when it starts. It keeps those answers and would not ask again. */
const heard = new Map<string, Known>();
answers.listen((a) => {
  if (a.kind === 'search' || a.kind === 'lyrics' || a.kind === 'track') return;
  const page = read(a), key = `${a.kind} ${a.about}`;
  if (!page) return;
  heard.delete(key);
  heard.set(key, { page, at: Date.now(), top: [] });
  while (heard.size > 20) heard.delete(heard.keys().next().value!);
});

async function visit(path: string): Promise<Known> {
  const old = known.get(path);
  if (old && Date.now() - old.at < FRESH_MS) return old;
  const want = wanted(path), part = /^\/search\/[^/]+\/(\w+)$/.exec(path)?.[1];
  const before = heard.get(`${want.kind} ${want.about}`);
  if (before && before !== old && Date.now() - before.at < FRESH_MS) { known.set(path, before); return before; }
  let found: Known | null = null;
  const stop = answers.listen((a) => {
    if (a.kind !== want.kind || (want.about && a.about !== want.about)) return;
    // The results of one kind come with the general results, which are not the answer then.
    if (part && a.data?.searchV2?.topResultsV2) return;
    const page = read(a);
    if (page) found = { page, at: Date.now(), top: parseTop(a.data) };
  });
  const remembered = () => {
    const k = want.kind === 'search' ? null : kept((name, q) => kindOf(name) === want.kind && !(q?.offset > 0) && (!want.about || q?.uri === want.about));
    const page = k && read({ ...want, data: k.data });
    return page ? { page, at: Date.now(), top: [] } : null;
  };
  try {
    await ready();
    if (location.pathname.replace(/^\/intl-[a-z]{2}(?=\/)/, '') === path) go(path === '/search' ? '/' : '/search');
    go(path);
    // The page keeps its own answers for a while and then does not ask again.
    const since = Date.now();
    await until(() => (found ??= Date.now() - since > 600 ? remembered() : null), old ? 4000 : 15_000, 'Spotify').catch((e) => { if (!old) throw e; });
  } finally { stop(); }
  if (!found) return old!;
  known.delete(path);
  known.set(path, found);
  while (known.size > 60) known.delete(known.keys().next().value!);
  return found;
}
const open = (path: string) => alone(() => visit(path));

const PLACE = /^\/(?:(?:album|artist|playlist)\/[0-9A-Za-z]{22}|(?:genre|section)\/\w{1,60})$/;
const pageAt = async (path: string): Promise<Page> => {
  if (path !== '/' && path !== '/search' && !PLACE.test(path)) throw new BridgeError('unsupported', 'TAORUS cannot show this Spotify page.');
  return (await open(path)).page;
};

const STEP = 50;
async function more(raw: string): Promise<Page> {
  const t = JSON.parse(raw) as { uri?: string; from: number; library?: LibrarySection };
  if (t.library) return library(t.library, t.from);
  if (!t.uri || !URI.test(t.uri)) throw new BridgeError('unsupported', 'There is no more of this.');
  const got = await asked(service('PlaylistAPI')!.getContents(t.uri, { offset: t.from, limit: STEP }), 'Spotify did not send the rest of this list.');
  const items = inside(t.uri, got.items), read = t.from + got.items.length;
  return blank({ sections: [{ title: '', layout: 'list', items, all: null }], more: got.items.length ? token({ uri: t.uri, read, total: got.totalLength }) : null });
}

const FILTERS: [string, string][] = [['', 'All'], ['tracks', 'Songs'], ['artists', 'Artists'], ['albums', 'Albums'], ['playlists', 'Playlists']];
const searchPath = (query: string, tab = '') => `/search/${encodeURIComponent(query.trim())}${tab && '/' + tab}`;
async function search(query: string, filter: unknown): Promise<Page> {
  const wish = (filter as { tab?: string } | null)?.tab ?? '', tab = FILTERS.some(([t]) => t === wish) ? wish : '';
  const { page } = await open(searchPath(query, tab));
  return { ...page, filters: FILTERS.map(([t, label]) => ({ label, selected: t === tab, token: { tab: t } })) };
}

let typing = 0;
/** Spotify's page has no menu of proposals. It shows its best results while you type, so those are offered. */
async function suggest(query: string): Promise<Suggestions> {
  const mine = ++typing, none = { searches: [], items: [] };
  if (!query.trim()) return none;
  const found = await alone(async () => (mine === typing ? visit(searchPath(query)) : null));
  return { searches: [], items: found?.top.slice(0, 6) ?? [] };
}

// The collection

const KINDS: Partial<Record<LibrarySection, string>> = { playlists: 'Playlists', albums: 'Albums', artists: 'Artists' };
const LIKED = 'spotify:collection:tracks';
async function library(part: LibrarySection, from = 0): Promise<Page> {
  await needAccount('see your library');
  const lib = service('LibraryAPI')!, refused = 'Spotify did not send your library. Try again in a moment.';
  const next = (read: number, got: number, total: number) => (got && read < total ? JSON.stringify({ library: part, from: read }) : null);
  if (part === 'tracks') {
    const got = await asked(lib.getTracks({ offset: from, limit: STEP }), refused), read = from + got.items.length;
    const items = inside(LIKED, got.items).map((i) => ({ ...i, saved: true }));
    return blank({ sections: items.length ? [{ title: '', layout: 'list', items, all: null }] : [], more: next(read, got.items.length, got.totalLength), message: got.totalLength ? null : 'Songs you like on Spotify appear here.' });
  }
  const filter = KINDS[part];
  if (!filter) throw new BridgeError('unsupported', 'Spotify has no such part of the library.');
  const got = await asked(lib.getContents({ filters: [filter], offset: from, limit: STEP }), refused);
  const rows = [...got.items];
  // Playlists inside folders belong to the collection as well.
  for (const folder of got.items.filter((x) => x?.type === 'folder' && x.uri)) {
    rows.push(...(await asked(lib.getContents({ filters: [filter], folderUri: folder.uri, offset: 0, limit: STEP }), refused)).items);
  }
  const items = parseOwn(rows).map((i) => ({ ...i, saved: true })), read = from + got.items.length;
  return blank({ sections: items.length ? [{ title: '', layout: 'shelf', items, all: null }] : [], more: next(read, got.items.length, got.totalLength ?? 0), message: items.length ? null : 'Nothing here yet.' });
}

async function myPlaylists(): Promise<Item[]> {
  const all: Item[] = [];
  for (let token: string | null = null, n = 0; n < 10; n++) {
    const got: Page = token ? await more(token) : await library('playlists');
    all.push(...got.sections.flatMap((s) => s.items));
    token = got.more;
    if (!token) break;
  }
  return all.filter((i) => i.editable);
}

const uriOf = (i: Item): string => {
  const uri = (i.save as { uri?: string } | null)?.uri ?? '';
  if (!URI.test(uri)) throw new BridgeError('unsupported', 'Spotify cannot save this.');
  return uri;
};
async function save(i: Item, on: boolean) {
  await needAccount('save this');
  const uri = uriOf(i), lib = service('LibraryAPI')!;
  await asked(on ? lib.add({ uris: [uri] }) : lib.remove({ uris: [uri] }), 'Spotify refused this change.');
  const [now] = await asked(lib.contains(uri), 'Spotify did not confirm this change.');
  if (now !== on) throw new BridgeError('failed', 'Spotify did not keep this change.');
}
/** Says for each item whether it is in the collection. A page is still useful without it. */
async function marked(page: Page): Promise<Page> {
  if (!signedIn()) return page;
  const all = [...(page.header ? [page.header] : []), ...page.sections.flatMap((s) => s.items)].filter((i) => i.saved !== true && i.save);
  const uris = [...new Set(all.map(uriOf))].slice(0, 300);
  if (!uris.length) return page;
  const answer = await Promise.race([service('LibraryAPI')!.contains(...uris).catch(() => null), new Promise<null>((r) => setTimeout(r, 2500, null))]);
  if (!answer) return page;
  const has = new Map(uris.map((u, n) => [u, answer[n]]));
  const mark = (i: Item): Item => (i.save && has.has(uriOf(i)) ? { ...i, saved: has.get(uriOf(i))! } : i);
  return { ...page, header: page.header && mark(page.header), sections: page.sections.map((s) => ({ ...s, items: s.items.map(mark) })) };
}

/** The songs of whatever is dropped on a queue or a playlist. */
async function songsOf(i: Item): Promise<string[]> {
  if (i.kind === 'track') return [`spotify:track:${i.id}`];
  const path = pathOf(i);
  if (!PLACE.test(path)) throw new BridgeError('unsupported', 'This holds no songs.');
  const first = await pageAt(path), rows = first.sections[0]?.layout === 'list' ? [...first.sections[0].items] : [];
  for (let token = first.more; token && rows.length < 500;) {
    const got = await more(token);
    rows.push(...(got.sections[0]?.items ?? []));
    token = got.more;
  }
  if (!rows.length) throw new BridgeError('notFound', 'This holds no songs.');
  return rows.map((t) => `spotify:track:${t.id}`);
}

const uriOfList = (p: Item) => `spotify:playlist:${idOf(`spotify:playlist:${p.id}`) ?? ''}`;
const rowOf = (i: Item): Row => {
  if (!i.entry) throw new BridgeError('failed', 'Open the playlist again, then try once more.');
  return { uri: `spotify:track:${i.id}`, uid: i.entry };
};
const forget = (p: Item) => known.delete(`/playlist/${p.id}`);
async function create(title: string, description: string, first: Item | null): Promise<Reply> {
  await needAccount('create a playlist');
  const songs = first ? await songsOf(first) : [];
  const uri = await asked(service('RootlistAPI')!.createPlaylist(title, { before: 'start' }), 'Spotify did not create the playlist.');
  const id = idOf(uri);
  if (!uri || !id) throw new BridgeError('failed', 'Spotify did not create the playlist.');
  const lists = service('PlaylistAPI')!;
  if (description) await asked(lists.updateDetails(uri, { name: title, description }, { rejectOnError: true }), 'The playlist was created, but Spotify refused its description.');
  if (songs.length) await asked(lists.add(uri, songs, { after: 'end' }), 'The playlist was created, but Spotify did not add the songs.');
  return { type: 'created', item: item({ id, kind: 'playlist', title, subtitle: 'Playlist', editable: true, saved: true, play: { context: uri }, open: { path: `/playlist/${id}` }, save: { uri } }) };
}

// Playing

const REPEAT: Repeat[] = ['off', 'all', 'one'];
const state = (): PlayerState | null => service('PlayerAPI')?.getState() ?? null;
/** Spotify says itself what this account may do right now, for example how often a free one may skip. */
const may = (what: string) => state()?.restrictions?.[what] !== false;
const allowed = (what: string, words: string) => { if (!may(what)) throw new BridgeError('unsupported', words); };
const isAdvert = () => state()?.item?.type === 'ad';

type Token = { context: string; uri?: string; uid?: string | null };
async function play(i: Item, shuffle: boolean) {
  const t = i.play as Token | null;
  if (!t || !(URI.test(t.context) || t.context === LIKED) || (t.uri && !URI.test(t.uri))) throw new BridgeError('unsupported', 'This cannot be played directly.');
  await needAccount('play music');
  const p = service('PlayerAPI')!, before = state()?.item;
  if (shuffle) await p.setShuffle(true).catch(() => {});
  const song = t.uri && t.uri !== t.context ? { skipTo: { uri: t.uri, ...(t.uid ? { uid: t.uid } : {}) } } : {};
  await asked(p.play({ uri: t.context }, {}, { ...song, ...(shuffle ? { shuffle: true } : {}) }), 'Spotify did not start this.');
  // An advert may come first. The music follows by itself.
  await until(() => {
    const s = state();
    return s?.item && (isAdvert() || (t.uri ? s.item.uri === t.uri && !s.isPaused : s.context?.uri === t.context && (s.item !== before || !s.isPaused)));
  }, 15_000, 'Spotify');
}

const songsAhead = (): Song[] => { const q = service('PlayerAPI')?.getQueue(); return q ? [...q.queued, ...q.nextUp] : []; };
const row = ({ uri, uid }: Song): Row => ({ uri, uid });
/** The queue without the song that plays, whose place is 0. */
function ahead(index: number, id: string): Song {
  guard(adapter.queue().items, index, id);
  const song = songsAhead()[index - 1];
  if (!song) throw new BridgeError('unsupported', 'This song is playing. Skip it instead.');
  return song;
}
async function queueAdd(i: Item, next: boolean) {
  const songs = (await songsOf(i)).map((uri) => ({ uri }));
  if (!state()?.item) return play(i, false);
  allowed('canAddToQueue', 'Spotify does not allow adding to the queue right now.');
  const p = service('PlayerAPI')!, before = songsAhead().filter((s) => s.provider === 'queue').length;
  await asked(next ? p.playAsNextInQueue(songs) : p.addToQueue(songs), 'Spotify does not allow adding to the queue with this account.');
  await until(() => songsAhead().filter((s) => s.provider === 'queue').length > before || songsAhead()[0]?.uri === songs[0].uri, 8000, 'Spotify');
}

/** Words the page has loaded, by song. */
const texts = new Map<string, unknown>();
async function lyrics(i: Item): Promise<Reply> {
  const none = new BridgeError('notFound', 'Spotify has no lyrics for this song.');
  // The page only loads lyrics for the song that plays.
  if (!texts.has(i.id) && idOf(state()?.item?.uri) === i.id) {
    await alone(async () => {
      if (texts.has(i.id)) return;
      if (location.pathname === '/lyrics') go('/search');
      go('/lyrics');
      await until(() => texts.has(i.id), 6000, 'Spotify').catch(() => {});
    });
  }
  const found = parseLyrics(texts.get(i.id));
  if (!found) throw none;
  return { type: 'lyrics', lyrics: found };
}

const QUALITY = ['', 'Low', 'Normal', 'High', 'Very high', 'Lossless', 'Lossless, 24-bit'];
const page = async (p: Promise<Page>): Promise<Reply> => ({ type: 'page', page: await marked(await p) });
let volume: number | null = null, loudness = 1;
function applyVolume() {
  const p = service('PlaybackAPI');
  if (!p) return;
  void Promise.resolve(p.getVolume()).then((now) => {
    if (typeof now === 'number') loudness = now;
    if (volume !== null && typeof now === 'number' && Math.abs(now - volume) > 0.005) return p.setVolume(volume);
  }).catch(() => {});
}

let view: Queue = { items: [], index: null }, viewKey = '';
const songItem = (s: Song): Item => {
  const i = parseEntity(s);
  // A row TAORUS cannot read still takes its place, or every later row would be named wrongly.
  return i ? { ...i, entry: s.uid ?? null } : item({ id: idOf(s.uri) ?? s.uri, kind: 'other', title: s.name || (s.type === 'ad' ? 'Ad' : 'Unknown') });
};

const adapter: Adapter = {
  async handle(r) {
    const p = r.op === 'inspect' ? service('PlayerAPI') : await ready();
    switch (r.op) {
      case 'play':
        if (!state()?.item) throw new BridgeError(signedIn() ? 'notReady' : 'signInRequired', signedIn() ? 'Choose something to play first.' : 'Sign in to Spotify to play music.');
        await p!.resume();
        return DONE;
      case 'pause': await p!.pause(); return DONE;
      case 'next': allowed('canSkipNext', isAdvert() ? 'Spotify is playing an ad.' : 'Your Spotify account has no skips left right now.'); await p!.skipToNext(); return DONE;
      case 'previous': allowed('canSkipPrevious', 'Spotify does not allow going back right now.'); await p!.skipToPrevious(); return DONE;
      case 'seek':
        if (!state()?.item) throw new BridgeError('notReady', 'Nothing is playing.');
        allowed('canSeek', 'Spotify does not allow jumping in this right now.');
        await p!.seekTo(Math.round(r.seconds * 1000));
        return DONE;
      case 'setVolume': volume = r.volume; applyVolume(); return DONE;
      case 'setShuffle':
        allowed('canToggleShuffle', 'Spotify does not allow changing shuffle here.');
        await asked(p!.setShuffle(r.on), 'Spotify does not allow this here.');
        await until(() => state()?.shuffle === r.on, 4000, 'Spotify');
        return DONE;
      case 'setRepeat': {
        const mode = REPEAT.indexOf(r.mode) as 0 | 1 | 2;
        allowed(mode === 2 ? 'canToggleRepeatTrack' : 'canToggleRepeatContext', 'Spotify does not allow this with your account right now.');
        await asked(p!.setRepeat(mode), 'Spotify does not allow this here.');
        await until(() => state()?.repeat === mode, 4000, 'Spotify');
        return DONE;
      }
      case 'playItem': await play(r.item, r.shuffle); return DONE;
      case 'queueJump': {
        if (r.index === 0) return DONE;
        const song = songsAhead()[r.index - 1];
        if (!song) throw new BridgeError('notFound', 'This song is no longer in the queue.');
        allowed('canSkipNext', 'Your Spotify account has no skips left right now.');
        await asked(p!.skipToNext(row(song)), 'Spotify did not play this song.');
        await until(() => state()?.item?.uri === song.uri || isAdvert(), 8000, 'Spotify');
        return DONE;
      }
      case 'queueAdd': await needAccount('use the queue'); await queueAdd(r.item, r.next); return DONE;
      case 'queueRemove': {
        const song = ahead(r.index, r.id), before = songsAhead().length;
        await asked(p!.removeFromQueue([row(song)]), 'Spotify did not change its queue.');
        await until(() => songsAhead().length < before || songsAhead()[r.index - 1]?.uid !== song.uid, 5000, 'Spotify');
        return DONE;
      }
      case 'queueMove': {
        const song = ahead(r.from, r.id), all = songsAhead(), to = all[r.to - 1];
        if (!to) throw new BridgeError('unsupported', 'Songs can only be moved after the one that plays.');
        if (r.from === r.to) return DONE;
        await asked(p!.reorderQueue([row(song)], r.to < r.from ? { before: row(to) } : { after: row(to) }), 'Spotify did not change its queue.');
        await until(() => songsAhead()[r.from - 1]?.uid !== song.uid, 5000, 'Spotify');
        return DONE;
      }
      case 'queueClear': { const all = songsAhead().map(row); if (all.length) await asked(p!.removeFromQueue(all), 'Spotify did not change its queue.'); return DONE; }
      case 'home': return page(pageAt('/'));
      case 'explore': return page(pageAt('/search'));
      case 'library': return page(library(r.section));
      case 'search': return page(search(r.query, r.filter));
      case 'suggest': return { type: 'suggestions', suggestions: await suggest(r.query) };
      case 'open': return page(pageAt(pathOf(r.item)));
      case 'more': return page(more(r.token));
      case 'save': await save(r.item, r.on); return DONE;
      case 'editablePlaylists': {
        const items = await myPlaylists();
        return { type: 'page', page: blank({ sections: items.length ? [{ title: '', layout: 'list', items, all: null }] : [] }) };
      }
      case 'createPlaylist': return create(r.title.trim(), r.description, r.item);
      case 'editPlaylist':
        await needAccount('change a playlist');
        await asked(service('PlaylistAPI')!.updateDetails(uriOfList(r.playlist), { name: r.title.trim(), description: r.description }, { rejectOnError: true }), 'Spotify refused this change.');
        forget(r.playlist);
        return DONE;
      case 'deletePlaylist':
        await needAccount('delete a playlist');
        await asked(service('RootlistAPI')!.remove([{ uri: uriOfList(r.playlist) }]), 'Spotify refused this change.');
        forget(r.playlist);
        return DONE;
      case 'playlistAdd':
        await needAccount('change a playlist');
        await asked(service('PlaylistAPI')!.add(uriOfList(r.playlist), await songsOf(r.item), { after: 'end' }), 'Spotify refused this change.');
        forget(r.playlist);
        return DONE;
      case 'playlistRemove':
        await needAccount('change a playlist');
        await asked(service('PlaylistAPI')!.remove(uriOfList(r.playlist), [rowOf(r.item)]), 'Spotify refused this change.');
        forget(r.playlist);
        return DONE;
      case 'playlistMove':
        await needAccount('change a playlist');
        await asked(service('PlaylistAPI')!.move(uriOfList(r.playlist), [rowOf(r.item)], r.before ? { before: rowOf(r.before) } : { after: 'end' }), 'Spotify refused this change.');
        forget(r.playlist);
        return DONE;
      case 'lyrics': return lyrics(r.item);
      case 'covers': return { type: 'covers', images: [] }; // Spotify draws these itself.
      case 'stage': return DONE; // Handled before it gets here.
      case 'inspect': {
        const s = state(), rights = Object.entries(s?.restrictions ?? {}).filter(([k, v]) => k.startsWith('can') && v === false).map(([k]) => k);
        return { type: 'report', lines: [
          `player: ${!!p}, rows ahead: ${p?.getCapabilities().maxNextTracks}, signed in: ${signedIn()}, pages kept: ${known.size}`,
          `playing: ${s?.item?.type ?? 'nothing'}, paused: ${s?.isPaused}, waiting: ${s?.isBuffering}, quality: ${s?.playbackQuality?.bitrateLevel}, not allowed: ${rights.join(', ') || 'nothing'}`,
          `queue: ${p && signedIn() ? songsAhead().length : 'none'}, lyrics kept: ${texts.size}`,
        ] };
      }
      default: throw new BridgeError('unsupported', 'Not built for Spotify yet.');
    }
  },

  unseen: true,
  picture: () => null,

  status() {
    const s = signedIn();
    return { account: s === null ? 'unknown' : s ? 'signedIn' : 'signedOut', attention: null };
  },

  playback(): Playback {
    applyVolume();
    const s = state(), song = s?.item ? songItem(s.item) : null, advert = s?.item?.type === 'ad';
    const passed = s && !s.isPaused && !s.isBuffering ? (Date.now() - s.timestamp) * (s.speed || 1) : 0;
    const length = Math.max(0, s?.duration ?? 0) / 1000, along = s ? Math.max(0, (s.positionAsOfTimestamp + passed) / 1000) : 0;
    // Still playing after its end while it repeats: it has begun again, and the player has not said so yet.
    const at = s?.repeat === 2 && passed && length && along > length ? along % length : along;
    return {
      status: !song ? 'idle' : s!.isPaused ? 'paused' : s!.isBuffering ? 'buffering' : 'playing',
      item: song, position: song ? Math.round(Math.min(at, length || at) * 10) / 10 : 0, duration: song ? Math.round(length * 10) / 10 || song.duration || 0 : 0,
      volume: volume ?? loudness, shuffle: s?.shuffle ?? null, repeat: s ? REPEAT[s.repeat] ?? null : null, advert, preview: false, picture: false, modes: [], mode: null,
      quality: song && !advert ? QUALITY[s!.playbackQuality?.bitrateLevel ?? 0] || null : null, qualities: [], qualityChoice: null, error: null,
    };
  },

  queue(): Queue {
    if (!signedIn()) return view;
    const q = service('PlayerAPI')?.getQueue(), current = q?.current ?? state()?.item ?? null;
    const all = [...(current ? [current] : []), ...(q ? [...q.queued, ...q.nextUp] : [])].slice(0, 500), key = all.map((s) => s.uid ?? s.uri).join();
    if (key === viewKey) return view;
    viewKey = key;
    view = { items: all.map(songItem), index: current ? 0 : null };
    return view;
  },
};

if (window.top === window && location.hostname === 'open.spotify.com') {
  answers.attach(window);
  answers.listen((a) => {
    if (a.kind !== 'lyrics') return;
    texts.set(a.about, a.data);
    while (texts.size > 50) texts.delete(texts.keys().next().value!);
  });
  start(adapter);
}
