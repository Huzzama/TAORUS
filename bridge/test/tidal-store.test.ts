// Runs the built adapter against a stand-in for TIDAL's page: a store that
// answers the actions the real page is known to use. It proves TAORUS's side of
// the conversation. Only a signed-in run on the real page proves TIDAL's side.
import { buildSync } from 'esbuild';
import { JSDOM } from 'jsdom';
import { beforeEach, describe, expect, it } from 'vitest';
import type { BridgeMessage, Item, Reply, Request } from '../../shared';

/* eslint-disable @typescript-eslint/no-explicit-any */
const code = buildSync({ entryPoints: ['bridge/src/tidal/index.ts'], bundle: true, format: 'iife', write: false, target: 'es2020' }).outputFiles[0].text;
const LIST = '11111111-2222-3333-4444-555555555555';
const song = (id: number) => ({ id, title: `Song ${id}`, duration: 100 + id, artists: [{ id: 9, name: 'Someone' }], album: { id: 50, title: 'Record', cover: null } });

let page: any, answers: Record<string, unknown>, sent: any[], messages: BridgeMessage[], state: any, ask: (r: Request) => Promise<Reply>;

function reduce(a: { type: string; payload?: any }) {
  sent.push(a);
  const p = a.payload, q = state.playQueue;
  const set = (change: object) => { state = { ...state, ...change }; };
  const queue = (change: object) => set({ playQueue: { ...q, ...change } });
  const add = (ids: number[]) => ids.map((mediaItemId, n) => ({ mediaItemId, uid: `u${sent.length}-${n}` }));
  const playing = (id: unknown) => ({ ...state.playbackControls, playbackState: 'PLAYING', mediaProduct: { productId: String(id) } });
  switch (a.type) {
    case 'playQueue/ADD_NOW':
      queue({ elements: add(p.mediaItemIds), currentIndex: p.fromIndex });
      set({ playbackControls: playing(p.mediaItemIds[p.fromIndex]) });
      break;
    case 'playQueue/ADD_NEXT': queue({ elements: [...q.elements.slice(0, q.currentIndex + 1), ...add(p.mediaItemIds), ...q.elements.slice(q.currentIndex + 1)] }); break;
    case 'playQueue/ADD_LAST': queue({ elements: [...q.elements, ...add(p.mediaItemIds)] }); break;
    case 'playQueue/REMOVE_ELEMENT': queue({ elements: q.elements.filter((e: any) => e.uid !== p.uid) }); break;
    case 'playQueue/MOVE_TRACK': { const e = [...q.elements]; e.splice(p.toIndex, 0, ...e.splice(p.fromIndex, 1)); queue({ elements: e }); break; }
    case 'playQueue/SET_REPEAT_MODE': queue({ repeatMode: p }); break;
    case 'content/LAZY_LOAD_MEDIA_ITEMS_SUCCESS': set({ content: { ...state.content, mediaItems: { ...state.content.mediaItems, ...p.items } } }); break;
    case 'content/TOGGLE_FAVORITE_ITEMS': {
      const id = p.items[0].itemId, had = state.favorites.tracks.includes(id);
      set({ favorites: { ...state.favorites, tracks: had ? state.favorites.tracks.filter((x: number) => x !== id) : [...state.favorites.tracks, id] } });
      break;
    }
    case 'folders/CREATE_PLAYLIST': set({ content: { ...state.content, playlists: { ...state.content.playlists, new: { uuid: 'new', title: p.title, creator: { id: 7 } } } } }); break;
    case 'content/LOAD_ITEM_LYRICS': set({ content: { ...state.content, lyrics: { [p.itemId]: { trackId: p.itemId, lyrics: 'a\nb', subtitles: '[00:01.50] a\n[00:03.00] b', lyricsProvider: 'MUSIXMATCH' } } } }); break;
    case 'content/LOAD_ITEM_CONTRIBUTORS': set({ content: { ...state.content, trackContributors: { [p.itemId]: [{ name: 'Ann', role: 'Producer' }, { name: 'Bo', role: 'Producer' }] } } }); break;
    case 'settings/SET_STREAMING_QUALITY': set({ settings: { ...state.settings, quality: { streaming: p?.to } } }); break;
    case 'settings/SET_AUTOPLAY': set({ settings: { ...state.settings, autoPlay: p } }); break;
    case 'settings/TOGGLE_NORMALIZATION': set({ settings: { ...state.settings, audioNormalization: state.settings.audioNormalization === 'NONE' ? 'ALBUM' : 'NONE' } }); break;
  }
}

beforeEach(async () => {
  sent = [];
  answers = {};
  messages = [];
  const items = Object.fromEntries([1, 2, 3, 4].map((id) => [id, { type: 'track', item: song(id) }]));
  state = {
    content: {
      mediaItems: items, playlists: { [LIST]: { uuid: LIST, title: 'Mine', numberOfTracks: 3, creator: { id: 7 } } },
      trackLists: { [`playlists/${LIST}`]: { totalNumberOfItems: 3, sorted: { defaultSort: { items: [1, 2, 3], isFullyLoaded: true } } } },
    },
    favorites: { tracks: [2], albums: [], artists: [], playlists: [] }, session: { userId: 7 }, settings: { quality: { streaming: 'LOSSLESS' }, autoPlay: true, audioNormalization: 'ALBUM' },
    playQueue: { elements: [], currentIndex: -1, repeatMode: 0, shuffleModeEnabled: false },
    playbackControls: { playbackState: 'IDLE', volume: 100, playbackContext: { actualAudioQuality: 'LOSSLESS', bitDepth: 16, sampleRate: 44100 } },
  };
  const dom = new JSDOM('<div id="wimp"><main data-test="main"></main><input type="search"></div>', { url: 'https://tidal.com/', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window as any;
  w.document.querySelector('main').__reactFiber$x = { memoizedProps: {}, return: { memoizedProps: { store: { dispatch: reduce, getState: () => state } } } };
  w.CSS = { escape: String };
  page = w;
  w.Request = class {};
  w.fetch = async (u: string) => { const url = new URL(u, 'https://tidal.com'); return { url: url.href, status: 200, clone: () => ({ json: async () => answers[url.pathname] ?? {} }) }; };
  const waiting = new Map<number, (m: BridgeMessage) => void>();
  w.__TAURI_INTERNALS__ = { invoke: async (_: string, { message }: { message: BridgeMessage }) => {
    messages.push(message);
    if (message.type === 'reply' || message.type === 'failure') waiting.get(message.id)?.(message);
  } };
  w.eval(code);
  let n = 0;
  ask = (r) => new Promise((ok, no) => {
    waiting.set(++n, (m) => (m.type === 'reply' ? ok(m.reply) : no((m as any).error)));
    w.__taorus(n, r);
  });
});

const track = (id: number, extra: Partial<Item> = {}): Item => ({
  id: String(id), kind: 'track', title: '', subtitle: '', artists: [], album: null, artwork: null, motion: null, duration: null, explicit: false, quality: null, plays: null, tint: null,
  play: { path: `/track/${id}`, trackId: String(id) }, open: null, saved: null, save: { type: 'track' }, entry: null, editable: false, ...extra,
});
const playlist = track(0, { id: LIST, kind: 'playlist', play: { path: `/playlist/${LIST}` }, open: { path: `/playlist/${LIST}` }, editable: true });
const queue = () => state.playQueue.elements.map((e: any) => e.mediaItemId);
const last = (type: string) => messages.filter((m) => m.type === type).at(-1) as any;

describe('TIDAL adapter on a stand-in page', () => {
  it('opens a playlist and plays a row with the rest of the list behind it', async () => {
    const r = await ask({ op: 'open', item: playlist });
    if (r.type !== 'page') throw new Error();
    expect(r.page.header).toMatchObject({ title: 'Mine', editable: true });
    expect(r.page.sections[0].items.map((i) => [i.title, i.saved])).toEqual([['Song 1', false], ['Song 2', true], ['Song 3', false]]);
    await ask({ op: 'playItem', item: r.page.sections[0].items[1], shuffle: false });
    expect(queue()).toEqual([1, 2, 3]);
    expect(last('playback').playback).toMatchObject({ item: { title: 'Song 2', saved: true }, quality: 'High, 16-bit 44.1 kHz', qualityChoice: 'LOSSLESS' });
    expect(last('queue').queue).toMatchObject({ index: 1, items: [{ title: 'Song 1' }, { title: 'Song 2' }, { title: 'Song 3' }] });
  });

  it('follows the player that is heard when a song repeats in the other one', async () => {
    await ask({ op: 'playItem', item: track(1), shuffle: false });
    const player = () => {
      const el = page.document.body.appendChild(page.document.createElement('video')), is: any = { currentSrc: '', paused: true, ended: false, currentTime: 0, duration: NaN, readyState: 4 };
      for (const k in is) Object.defineProperty(el, k, { get: () => is[k] });
      return { el, is };
    }, one = player(), two = player();
    const now = async (type: string, { el }: { el: any }) => { el.dispatchEvent(new page.Event(type)); await new Promise((r) => setTimeout(r, 5)); return last('playback').playback; };
    Object.assign(one.is, { currentSrc: 'blob:1', paused: false, currentTime: 179, duration: 180 });
    expect(await now('playing', one)).toMatchObject({ item: { title: 'Song 1' }, position: 179, duration: 180 });
    // The same song waits in the other player and does not count yet.
    Object.assign(two.is, { currentSrc: 'blob:2', duration: 180 });
    expect(await now('loadedmetadata', two)).toMatchObject({ position: 179 });
    // For a moment both play. Then the first stays at its end and keeps its source.
    Object.assign(two.is, { paused: false, currentTime: 0.2 });
    expect(await now('playing', two)).toMatchObject({ position: 0.2, duration: 180 });
    Object.assign(one.is, { paused: true, ended: true, currentTime: 180 }); two.is.currentTime = 1.4;
    expect(await now('ended', one)).toMatchObject({ item: { title: 'Song 1' }, position: 1.4 });
    // Paused, it is still the one that was heard. And back again at the next repeat.
    two.is.paused = true;
    expect(await now('pause', two)).toMatchObject({ position: 1.4 });
    Object.assign(two.is, { currentTime: 180, ended: true }); Object.assign(one.is, { paused: false, ended: false, currentTime: 0.1 });
    expect(await now('playing', one)).toMatchObject({ position: 0.1 });
  });

  it('edits the queue, and refuses when it changed in the meantime', async () => {
    await ask({ op: 'playItem', item: track(1), shuffle: false });
    await ask({ op: 'queueAdd', item: track(2), next: false });
    await ask({ op: 'queueAdd', item: track(3), next: true });
    expect(queue()).toEqual([1, 3, 2]);
    await ask({ op: 'queueMove', from: 1, to: 2, id: '3' });
    expect(queue()).toEqual([1, 2, 3]);
    await expect(ask({ op: 'queueRemove', index: 1, id: '3' })).rejects.toMatchObject({ message: expect.stringContaining('changed') });
    await ask({ op: 'queueRemove', index: 1, id: '2' });
    await ask({ op: 'queueAdd', item: track(4), next: false });
    await ask({ op: 'queueClear' });
    expect(queue()).toEqual([1]);
  });

  it('saves only when the state differs', async () => {
    await ask({ op: 'save', item: track(2), on: true });
    expect(sent.some((a) => a.type.includes('FAVORITE'))).toBe(false);
    await ask({ op: 'save', item: track(3), on: true });
    expect(state.favorites.tracks).toEqual([2, 3]);
    await ask({ op: 'save', item: track(3), on: false });
    expect(state.favorites.tracks).toEqual([2]);
  });

  it('creates a playlist and checks positions before changing one', async () => {
    expect(await ask({ op: 'createPlaylist', title: ' Night ', description: '', item: track(1) })).toMatchObject({ type: 'created', item: { title: 'Night', editable: true } });
    await expect(ask({ op: 'playlistRemove', playlist, item: track(3), index: 0 })).rejects.toMatchObject({ kind: 'failed' });
    expect(sent.some((a) => a.type.includes('REMOVE_MEDIA'))).toBe(false);
  });

  it('reads timed lyrics, credits, quality and repeat', async () => {
    expect(await ask({ op: 'lyrics', item: track(1) })).toEqual({ type: 'lyrics', lyrics: { lines: [{ at: 1.5, text: 'a' }, { at: 3, text: 'b' }], source: 'Lyrics from Musixmatch' } });
    expect(await ask({ op: 'credits', item: track(1) })).toEqual({ type: 'credits', credits: [{ role: 'Producer', names: ['Ann', 'Bo'] }] });
    await ask({ op: 'setQuality', value: 'HI_RES_LOSSLESS' });
    // Both the old and the new name, for TIDAL reads nothing else.
    expect(sent.find((a) => a.type === 'settings/SET_STREAMING_QUALITY')).toMatchObject({ payload: { to: 'HI_RES_LOSSLESS' } });
    await ask({ op: 'setRepeat', mode: 'one' });
    expect(last('playback').playback).toMatchObject({ qualityChoice: 'HI_RES_LOSSLESS', repeat: 'one' });
  });

  it('offers only the switches the page has, and changes them for real', async () => {
    const read = async () => { const r = await ask({ op: 'preferences' }); return r.type === 'preferences' ? r.groups.flatMap((g) => g.items.map((p) => [p.id, p.on])) : null; };
    expect(await read()).toEqual([['autoplay', true], ['normalize', true]]);
    await ask({ op: 'setPreference', id: 'normalize', on: false });
    await ask({ op: 'setPreference', id: 'normalize', on: false });
    await ask({ op: 'setPreference', id: 'autoplay', on: false });
    expect(await read()).toEqual([['autoplay', false], ['normalize', false]]);
    await expect(ask({ op: 'setPreference', id: 'explicit', on: false })).rejects.toMatchObject({ kind: 'unsupported' });
  });

  it('describes the page without personal data', async () => {
    const r = await ask({ op: 'inspect' });
    if (r.type !== 'report') throw new Error();
    expect(r.lines.join('\n')).toContain('store found: true');
    expect(r.lines.join('\n')).not.toContain(LIST);
  });
});

describe('TIDAL covers and videos', () => {
  const cover = (n: number) => `${n}aaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee`;
  const url = (n: number) => `https://resources.tidal.com/images/${n}aaaaaaa/bbbb/cccc/dddd/eeeeeeeeeeee/640x640.jpg`;
  const put = (ids: number[]) => {
    const l = state.content.trackLists[`playlists/${LIST}`];
    l.totalNumberOfItems = ids.length;
    l.sorted.defaultSort.items = ids;
  };
  const arts = (...n: (number | null)[]) => n.forEach((c, i) => { state.content.mediaItems[i + 1].item.album.cover = c === null ? null : cover(c); });
  const covers = async () => { const r = await ask({ op: 'covers', item: playlist }); return r.type === 'covers' ? r.images : null; };

  it('reads the covers of the first tracks in order, passing over missing ones', async () => {
    put([1, 2, 3, 4]);
    arts(1, 2, 3, 4);
    expect(await covers()).toEqual([1, 2, 3, 4].map(url));
    arts(1, null, 3, 4);
    expect(await covers()).toEqual([1, 3, 4].map(url));
    put([4, 1]);
    expect(await covers()).toEqual([4, 1].map(url));
  });
  it('answers an empty playlist without waiting or failing', async () => {
    put([]);
    const from = Date.now();
    expect(await covers()).toEqual([]);
    expect(Date.now() - from).toBeLessThan(3000);
  });

  const film = { id: 70, title: 'Film', type: 'Music Video', duration: 200, imageId: cover(5), artists: [{ id: 9, name: 'Someone' }], album: null };
  it('plays a video as a video, with its neighbours in the queue', async () => {
    Object.assign(state.content.mediaItems, { 70: { type: 'video', item: film }, 71: { type: 'video', item: { ...film, id: 71, title: 'Next film' } } });
    put([70, 71, 1]);
    const r = await ask({ op: 'open', item: playlist });
    if (r.type !== 'page') throw new Error();
    expect(r.page.sections[0].items.map((i) => i.kind)).toEqual(['video', 'video', 'track']);
    await ask({ op: 'playItem', item: r.page.sections[0].items[0], shuffle: false });
    expect(queue()).toEqual([70, 71, 1]);
    // No picture has arrived yet, so none is claimed.
    expect(last('playback').playback).toMatchObject({ item: { kind: 'video', title: 'Film' }, picture: false, modes: [] });
  });
  it('loads a video that the page does not know yet', async () => {
    const answer = setInterval(() => {
      if (sent.some((a) => a.type === 'content/LOAD_SINGLE_MEDIA_ITEM' && String(a.payload.id) === '70' && a.payload.itemType === 'video')) {
        state = { ...state, content: { ...state.content, mediaItems: { ...state.content.mediaItems, 70: { type: 'video', item: film } } } };
      }
    }, 50);
    try {
      await ask({ op: 'playItem', item: track(70, { kind: 'video', title: 'Film', play: { path: '/video/70', trackId: '70' }, save: { type: 'video' } }), shuffle: false });
    } finally { clearInterval(answer); }
    expect(queue()).toEqual([70]);
  });
});

describe('TIDAL answers that come late or elsewhere', () => {
  const put = (group: string, name: string, items: unknown[], extra: object = {}) => {
    state = { ...state, content: { ...state.content, [group]: { ...state.content[group], [name]: { totalNumberOfItems: items.length, sorted: { defaultSort: { items, isFullyLoaded: true, ...extra } } } } } };
  };
  it('waits for a library list that TIDAL creates empty', async () => {
    put('trackLists', 'favoriteTracks', [], { isFullyLoaded: false });
    state.content.trackLists.favoriteTracks.dataApiPath = 'users/7/favorites/tracks';
    setTimeout(() => { put('trackLists', 'favoriteTracks', [2, 1]); state.content.trackLists.favoriteTracks.dataApiPath = 'users/7/favorites/tracks'; }, 400);
    const r = await ask({ op: 'library', section: 'tracks' });
    expect(r.type === 'page' && r.page.sections[0].items.map((i) => i.id)).toEqual(['2', '1']);
  });
  it('builds search results from the page\'s own lists, with filters', async () => {
    const q = 'Song%20One';
    put('trackLists', `search/tracks/${q}`, [1, 2]);
    put('trackLists', `search/videos/${q}`, []);
    for (const g of ['album', 'artist', 'playlist']) put(`${g}Lists`, `search/${g}s/${q}`, []);
    const r = await ask({ op: 'search', query: 'Song One', filter: null });
    if (r.type !== 'page') throw new Error();
    expect(r.page.sections.map((s) => [s.title, s.items.length])).toEqual([['Tracks', 2]]);
    expect(r.page.filters.map((f) => [f.label, f.selected])).toEqual([['Top results', true], ['Tracks', false]]);
    const only = await ask({ op: 'search', query: 'Song One', filter: { only: 'tracks' } });
    expect(only.type === 'page' && only.page.sections[0].items.length).toBe(2);
  });
  it('types into the official search box and reads the menu it loads', async () => {
    answers['/v2/suggestions/'] = { history: [{ query: 'carin' }], suggestions: [{ query: 'carín león' }], directHits: [{ type: 'ARTISTS', value: { id: 5, name: 'Carín León' } }] };
    const box = page.document.querySelector('input');
    box.addEventListener('input', () => void page.fetch(`https://tidal.com/v2/suggestions/?query=${box.value}`));
    const r = await ask({ op: 'suggest', query: 'carin' });
    if (r.type !== 'suggestions') throw new Error();
    expect(r.suggestions.searches.map((s) => [s.text, s.past])).toEqual([['carin', true], ['carín león', false]]);
    expect(r.suggestions.items[0]).toMatchObject({ kind: 'artist', title: 'Carín León' });
  });
  it('never keeps playback or account answers', async () => {
    await page.fetch('https://tidal.com/v1/tracks/1/playbackinfopostpaywall');
    await page.fetch('https://tidal.com/v1/sessions');
    const r = await ask({ op: 'inspect' });
    if (r.type !== 'report') throw new Error();
    const read = r.lines.find((l) => l.startsWith('answers read'))!;
    expect(read).not.toMatch(/playbackinfo|sessions/);
  });
});
