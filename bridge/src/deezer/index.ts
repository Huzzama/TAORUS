// Deezer adapter. The official page plays, keeps the queue and asks for all
// data. TAORUS uses the page's own player object, moves the hidden page to the
// place it wants to read, and reads the answer the page gets.
import type { Item, Page, Playback, Queue, Repeat, Reply } from '../../../shared';
import { type Adapter, BridgeError, DONE, guard, item, pathOf, sleep, start, until } from '../runtime';
import { Answers, type Kind } from './answers';
import * as mine from './library';
import { parseCredits, parseDiscography, parseEntity, parseFeed, parseLyrics, parseSearch, parseState, parseTop } from './parse';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any;
const dz = (): any => (window as any).dzPlayer;
const ready = () => until(() => (dz()?.playerLoaded ? dz() : null), 20_000, 'Deezer');
const answers = new Answers();

const rows = (): Json[] => dz()?.getTrackList?.() ?? [];
const idAt = (n: number): string => String(rows()[n]?.SNG_ID ?? '');
const place = (): number => dz()?.getTrackListIndex?.() ?? -1;
/** Deezer often plays another issue of the same song, under another number. It keeps the asked number beside it. */
const isSong = (row: Json, id: string) => !!row && (String(row.SNG_ID) === id || String(row.SNG_ID_ORIGIN ?? '') === id);

// Reading

/** `rows` holds an artist's top songs as the page got them, because it needs them back to play them. */
type Known = { page: Page; at: number; albums: Item[]; top: Item[]; rows: Json[] };
const FRESH_MS = 10 * 60_000;
const known = new Map<string, Known>();
const credits = new Map<string, Json>();
let turn: Promise<unknown> = Promise.resolve();

function keepCredits(songs: Json) {
  for (const s of songs?.data ?? []) if (s?.SNG_ID && s.SNG_CONTRIBUTORS) credits.set(String(s.SNG_ID), { SNG_CONTRIBUTORS: s.SNG_CONTRIBUTORS });
  while (credits.size > 2000) credits.delete(credits.keys().next().value!);
}

const kindOf = (path: string): Kind =>
  path.startsWith('/album/') ? 'album' : path.startsWith('/artist/') ? 'artist' : path.startsWith('/playlist/') ? 'playlist' : path.startsWith('/search/') ? 'search' : 'feed';

function read(kind: Kind, data: Json): Page | null {
  if (kind === 'search') return parseSearch({ data });
  if (kind === 'feed') return parseFeed(data);
  keepCredits(data.SONGS ?? data.TOP);
  return parseState(data);
}

/** An answer to an earlier question may still arrive, so the page has to be about the right thing. */
const fits = (path: string, page: Page | null) => !!page && (!page.header || path.split('/')[2] === page.header.id);

async function visit(path: string): Promise<Known> {
  const old = known.get(path);
  if (old && Date.now() - old.at < FRESH_MS) return old;
  const want = kindOf(path), found: Known = { page: null as unknown as Page, at: Date.now(), albums: [], top: [], rows: [] };
  const stop = answers.listen((kind, data) => {
    if (kind === 'discography' && String(data.artist?.id) === path.split('/')[2]) found.albums.push(...parseDiscography(data));
    if (kind !== want) return;
    const page = read(kind, data);
    if (!fits(path, page)) return;
    found.page = page!;
    found.top = parseTop(data);
    if (want === 'artist') found.rows = data.TOP?.data ?? [];
  });
  try {
    await ready();
    // Moving to where the page already is asks for nothing.
    if (location.pathname.replace(/^\/[a-z]{2}(?=\/)/, '') === path) go('/channels/explore');
    go(path);
    // The page keeps its own answers for a while and then does not ask again.
    await until(() => found.page, old ? 4000 : 15_000, 'Deezer').catch((e) => { if (!old) throw e; });
    if (!found.page) return old!;
    if (want === 'artist') await sleep(1200); // The complete discography arrives in several parts.
  } finally {
    stop();
  }
  known.delete(path);
  known.set(path, found);
  while (known.size > 40) known.delete(known.keys().next().value!);
  return found;
}

function go(path: string) {
  history.pushState({}, '', path);
  dispatchEvent(new PopStateEvent('popstate', { state: {} }));
}

/** One place at a time, because there is one page. */
function open(path: string): Promise<Known> {
  const mine = turn.then(() => visit(path));
  turn = mine.catch(() => {});
  return mine;
}

const PLACE = /^\/(?:(?:album|artist|playlist)\/-?\d{1,20}|channels\/[\w/-]{1,200})$/;
const MORE = /^(\/artist\/\d{1,20})\/(top_track|discography|related_artist)$/;
async function pageAt(path: string): Promise<Page> {
  const more = MORE.exec(path);
  if (more) {
    const { page, albums, top } = await open(more[1]);
    const title = { top_track: 'Top tracks', discography: 'Discography', related_artist: 'Similar artists' }[more[2]]!;
    const part = page.sections.find((s) => s.title === title);
    const items = more[2] === 'discography' && albums.length ? albums : more[2] === 'top_track' ? top : part?.items ?? [];
    return { album: null, header: null, banner: null, description: '', facts: [], filters: [], more: null, message: items.length ? null : 'Deezer shows nothing here.', sections: [{ title: `${page.header!.title}: ${title}`, layout: more[2] === 'top_track' ? 'list' : 'grid', items, all: null }] };
  }
  const list = /^\/playlist\/(\d{1,20})$/.exec(path);
  if (list) return mine.playlist(list[1]);
  if (path !== '/' && !PLACE.test(path)) throw new BridgeError('unsupported', 'TAORUS cannot show this Deezer page.');
  return (await open(path)).page;
}

const FILTERS: [string, string][] = [['', 'All'], ['track', 'Tracks'], ['album', 'Albums'], ['artist', 'Artists'], ['playlist', 'Playlists']];
async function search(query: string, filter: unknown): Promise<Page> {
  const asked = (filter as { tab?: string } | null)?.tab ?? '', tab = FILTERS.some(([t]) => t === asked) ? asked : '';
  const page = tab ? await mine.find(query.trim(), tab) : (await open(`/search/${encodeURIComponent(query.trim())}`)).page;
  return { ...page, filters: FILTERS.map(([t, label]) => ({ label, selected: t === tab, token: { tab: t } })) };
}

// Playing

/** Deezer's own numbers for repeat. */
const REPEAT: Repeat[] = ['off', 'all', 'one'];
const TYPES = ['track', 'album', 'artist', 'playlist'];
type Token = { type: string; id: string; index?: number; trackId?: string };
const tokenOf = (i: Item): Token => {
  const t = i.play as Token | null;
  if (!t || !TYPES.includes(t.type) || !/^-?\d{1,20}$/.test(t.id)) throw new BridgeError('unsupported', 'This cannot be played directly.');
  return t;
};
const context = (type: string, id: string) => ({ TYPE: `${type}_page`, ID: id });
/** Asked for an artist, the page loads one song only. Its own artist page hands over all the top songs, so TAORUS does too. */
async function given(type: string, id: string): Promise<{ data?: Json[] }> {
  if (type !== 'artist') return {};
  const { rows } = await open(`/artist/${id}`);
  return rows.length ? { data: rows } : {};
}
/** An advert or another device is in charge. The page refuses changes then. */
const free = () => {
  if (!['mod', 'radio'].includes(dz()?.getPlayerType?.())) throw new BridgeError('notReady', 'Deezer is playing an ad. Try again after it.');
};

let plays = 0;
async function play(i: Item, shuffle: boolean) {
  const turn = ++plays;
  const t = tokenOf(i), p = await ready();
  free();
  let index = t.index ?? 0;
  if (shuffle) {
    // The page always starts with the row it is told, so TAORUS picks a random one.
    const page = t.type === 'track' ? null : t.type === 'playlist' ? { rows: [], page: await mine.playlist(t.id) } : await open(`/${t.type}/${t.id}`).catch(() => null);
    index = Math.floor(Math.random() * (page?.rows.length || page?.page.sections[0]?.items.length || 1));
    p.control.setShuffle(true);
  }
  const songs = await given(t.type, t.id), before = rows()[place()];
  p.play({ type: t.type, id: t.id, index, ...songs, context: context(t.type, t.id) });
  await until(() => turn !== plays || rows()[place()] && rows()[place()] !== before && (t.type !== 'track' || isSong(rows()[place()], t.id)), 15_000, 'Deezer');
  if (turn !== plays) return;
  // Songs that Deezer cannot play here are missing from its queue, which moves the others up.
  if (t.trackId && !isSong(rows()[place()], t.trackId)) {
    const n = rows().findIndex((s) => isSong(s, t.trackId!));
    if (n < 0) throw new BridgeError('failed', 'Deezer does not offer this song here.');
    await p.playTrackAtIndex(n);
  }
}

async function queueAdd(i: Item, next: boolean) {
  const t = tokenOf(i), p = await ready();
  free();
  const track = i.kind === 'track', type = track ? 'track' : t.type, id = track ? i.id : t.id;
  const before = rows().length;
  if (!before) return play(track ? { ...i, play: { type, id } } : i, false);
  p.play({ type, id, ...(await given(type, id)), addQueue: true, insertIndex: next ? place() + 1 : before, context: context(type, id) });
  await until(() => rows().length > before, 10_000, 'Deezer');
}

function queueMove(from: number, to: number) {
  const order = rows().map((s, n) => s.QUEUE_INDEX ?? n), known = rows().every((s) => s.QUEUE_INDEX !== undefined);
  if (to < 0 || to >= order.length) throw new BridgeError('failed', 'That place is not in the queue.');
  const ids = rows().map((s) => String(s.SNG_ID)), id = ids[from];
  const list = known ? order : ids;
  list.splice(to, 0, ...list.splice(from, 1));
  if (known) dz().orderTracksByQueueIndex(list);
  else dz().orderTracks(list);
  if (idAt(to) !== id) throw new BridgeError('failed', 'Deezer did not change its queue.');
}

async function lyrics(i: Item): Promise<Reply> {
  const words = await mine.lyricsOf(i.id).catch(() => null);
  if (words) return { type: 'lyrics', lyrics: words };
  return playersLyrics(i);
}
/** The way of the page's own player, should the short one fail. */
async function playersLyrics(i: Item): Promise<Reply> {
  const none = new BridgeError('notFound', 'Deezer has no lyrics for this song.');
  // The page only loads lyrics for the song that plays.
  if (!isSong(rows()[place()], i.id) || !dz().hasLyrics()) throw none;
  let raw: Json = null;
  const stop = answers.listen((kind, data) => { if (kind === 'lyrics') raw = data; });
  try {
    dz().control.loadLyrics();
    await until(() => raw || dz().hasLoadedLyrics(), 8000, 'Deezer');
  } finally {
    stop();
  }
  if (!isSong(rows()[place()], i.id)) throw none;
  const got = dz().getLyrics();
  const found = parseLyrics(raw ?? (dz().hasSyncLyrics() ? { LYRICS_SYNC_JSON: got } : { LYRICS_TEXT: Array.isArray(got) ? got.join('\n') : '' }));
  if (!found) throw none;
  return { type: 'lyrics', lyrics: found };
}

/** What this account may choose, as the page's own sound panel offers it. */
const QUALITIES = [{ value: 'standard', label: 'Standard' }, { value: 'high', label: 'High' }, { value: 'lossless', label: 'HiFi' }];
const qualities = () => {
  const may = dz()?.user_status?.sound_quality, list = QUALITIES.filter((q) => may?.[q.value] === true);
  return list.length > 1 ? list : [];
};

const page = async (p: Promise<Page>): Promise<Reply> => ({ type: 'page', page: await mine.marked(await p) });
/** The songs of anything that can go into a playlist. */
async function songsOf(i: Item): Promise<string[]> {
  if (i.kind === 'track') return [i.id];
  const first = await pageAt(pathOf(i)), rows = [...(first.sections[0]?.layout === 'list' ? first.sections[0].items : [])];
  for (let t = first.more; t && rows.length < 1000;) { const n = await mine.more(t); rows.push(...(n.sections[0]?.items ?? [])); t = n.more; }
  if (!rows.length) throw new BridgeError('notFound', 'This holds no songs.');
  return rows.map((x) => x.id);
}
const LATER = new BridgeError('unsupported', 'Not built for Deezer yet.');
let volume: number | null = null;
function applyVolume() {
  if (volume !== null && dz()?.playerLoaded && Math.abs(dz().getVolume() - volume) > 0.005) dz().control.setVolume(volume);
}

let view: Queue = { items: [], index: null }, viewKey = '';

const adapter: Adapter = {
  async handle(r) {
    const p = r.op === 'inspect' ? dz() : await ready();
    switch (r.op) {
      case 'play':
        if (!rows().length) throw new BridgeError('notReady', 'Choose something to play first.');
        await p.control.play();
        return DONE;
      case 'pause': p.control.pause(); return DONE;
      case 'next': free(); void p.control.nextSong(); return DONE;
      case 'previous': free(); void p.control.prevSong(); return DONE;
      case 'seek': {
        const length = p.getDuration();
        if (!(length > 0)) throw new BridgeError('notReady', 'Nothing is playing.');
        if (!p.control.canSeek()) throw new BridgeError('unsupported', 'Deezer does not allow jumping in a mix with this account.');
        p.control.seek(Math.min(1, r.seconds / length));
        return DONE;
      }
      case 'setVolume': volume = r.volume; applyVolume(); return DONE;
      case 'setShuffle':
        p.control.setShuffle(r.on);
        if (p.isShuffle() !== r.on) throw new BridgeError('failed', 'Deezer does not allow this here.');
        return DONE;
      case 'setRepeat':
        if (!p.control.setRepeat(REPEAT.indexOf(r.mode))) throw new BridgeError('failed', 'Deezer does not allow this here.');
        return DONE;
      case 'playItem': await play(r.item, r.shuffle); return DONE;
      case 'queueJump': free(); if (!rows()[r.index]) throw new BridgeError('notFound', 'This song is no longer in the queue.'); await p.playTrackAtIndex(r.index); return DONE;
      case 'queueAdd': await queueAdd(r.item, r.next); return DONE;
      case 'queueRemove':
        guard(this.queue().items, r.index, r.id);
        if (place() === r.index) throw new BridgeError('unsupported', 'This song is playing. Skip it instead.');
        p.removeTracks(r.index);
        return DONE;
      case 'queueMove': guard(this.queue().items, r.from, r.id); queueMove(r.from, r.to); return DONE;
      case 'queueClear': {
        const after = rows().length - place() - 1;
        if (after > 0) p.removeTracks(place() + 1, after);
        return DONE;
      }
      case 'radio': {
        if (r.item.kind !== 'track') throw new BridgeError('unsupported', 'A mix starts from a song.');
        free();
        const before = rows()[place()];
        p.play({ type: 'track_mix', id: r.item.id, forceAsFirstTrack: true, context: context('track', r.item.id) });
        await until(() => rows()[place()] && rows()[place()] !== before, 15_000, 'Deezer');
        return DONE;
      }
      case 'setQuality':
        if (!qualities().some((q) => q.value === r.value)) throw new BridgeError('unsupported', 'Your Deezer account does not offer this quality.');
        p.control.setAudioQuality(r.value);
        if (p.control.getAudioQuality() !== r.value) throw new BridgeError('failed', 'Deezer did not keep this quality.');
        return DONE;
      case 'home': return page(pageAt('/'));
      case 'explore': return page(pageAt('/channels/explore'));
      case 'search': return page(search(r.query, r.filter));
      case 'open': return page(pageAt(pathOf(r.item)));
      case 'more': return page(mine.more(r.token));
      case 'library': return page(mine.library(r.section));
      case 'suggest': return { type: 'suggestions', suggestions: await mine.suggest(r.query) };
      case 'save': await mine.save(r.item, r.on); return DONE;
      case 'editablePlaylists': return { type: 'page', page: await mine.ownPlaylists() };
      case 'createPlaylist': return { type: 'created', item: await mine.create(r.title, r.description, r.item ? await songsOf(r.item) : []) };
      case 'editPlaylist': await mine.edit(r.playlist, r.title, r.description); return DONE;
      case 'deletePlaylist': await mine.remove(r.playlist); return DONE;
      case 'playlistAdd': await mine.add(r.playlist, await songsOf(r.item)); return DONE;
      case 'playlistRemove': await mine.drop(r.playlist, r.item); return DONE;
      case 'playlistMove': await mine.move(r.playlist, r.item, r.from, r.to); return DONE;
      case 'credits': {
        const song = rows().find((s) => String(s.SNG_ID) === r.item.id) ?? credits.get(r.item.id);
        let found = parseCredits(song);
        if (!found.length && r.item.kind === 'track') found = parseCredits(await mine.songData(r.item.id));
        if (!found.length) throw new BridgeError('notFound', 'Deezer lists no credits for this song.');
        return { type: 'credits', credits: found };
      }
      case 'lyrics': return lyrics(r.item);
      case 'covers': return { type: 'covers', images: [] }; // Deezer draws these itself.
      case 'stage': return DONE; // Handled before it gets here.
      case 'inspect': return {
        type: 'report',
        lines: [
          `player: ${!!p}, loaded: ${!!p?.playerLoaded}, kind: ${p?.getPlayerType?.()}, list: ${p?.getTrackListType?.()}`,
          `signed in: ${answers.signedIn}, samples only: ${sample()}, rows: ${rows().length}, pages kept: ${known.size}`,
          `quality asked for: ${p?.control?.getAudioQuality?.()}`,
        ],
      };
      default: throw LATER;
    }
  },

  unseen: true,
  picture: () => null,

  status: () => ({ account: answers.signedIn === null ? 'unknown' : answers.signedIn ? 'signedIn' : 'signedOut', attention: null }),

  playback(): Playback {
    const p = dz(), queue = this.queue(), row = queue.index === null ? null : queue.items[queue.index];
    applyVolume();
    const started = !!p && !!row && (p.isPlaying() || p.isPaused() || p.isLoading());
    const mode = p?.getRepeat?.();
    return {
      status: !started ? 'idle' : p.isLoading() ? 'buffering' : p.isPlaying() ? 'playing' : 'paused',
      item: started ? mine.markNow(row!, answers.signedIn === true) : null,
      position: started ? Math.round(p.getPosition() * 10) / 10 || 0 : 0,
      duration: started ? Math.round(p.getDuration() * 10) / 10 || row!.duration || 0 : 0,
      volume: volume ?? p?.getVolume?.() ?? 1, shuffle: p ? !!p.isShuffle() : null, repeat: REPEAT[mode] ?? null,
      advert: !!p?.getPlayerType && !['mod', 'radio'].includes(p.getPlayerType()), preview: started && sample(), picture: false, modes: [], mode: null,
      quality: null, qualities: qualities(), qualityChoice: qualities().length ? (p.control.getAudioQuality() ?? null) : null, error: null,
    };
  },

  queue(): Queue {
    const all = rows().slice(0, 500), at = place(), key = `${at}:${all.map((s) => s.SNG_ID).join()}`;
    if (key === viewKey) return view;
    viewKey = key;
    // A row TAORUS cannot read still takes its place, or every later row would be named wrongly.
    const items = all.map((s) => parseEntity(s) ?? item({ id: String(s.SNG_ID ?? s.EPISODE_ID ?? ''), kind: 'other', title: String(s.SNG_TITLE ?? s.EPISODE_TITLE ?? 'Unknown') }));
    view = { items, index: at >= 0 && at < items.length ? at : null };
    return view;
  },
};

/** Without a full account Deezer sends the first half minute. Measured, not guessed from the plan. */
function sample(): boolean {
  const length = dz()?.getDuration?.() ?? 0, whole = Number(rows()[place()]?.DURATION) || 0;
  return length > 0 && length < 31 && whole > 40;
}

if (window.top === window && location.hostname === 'www.deezer.com') {
  answers.attach(window);
  start(adapter);
}
