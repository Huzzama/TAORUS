// Runs the built adapter against a stand-in for Spotify's page: the services
// the real page registers, behaving as its own code does. It proves TAORUS's
// side of the conversation. Only a signed-in run on the real page proves Spotify's.
import { readFileSync } from 'node:fs';
import { buildSync } from 'esbuild';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { BridgeMessage, Item, Reply, Request } from '../../shared';

/* eslint-disable @typescript-eslint/no-explicit-any */
const code = buildSync({ entryPoints: ['bridge/src/spotify/index.ts'], bundle: true, format: 'iife', write: false, target: 'es2020' }).outputFiles[0].text;
const id = (n: number) => String(n).padStart(22, '0'), uri = (n: number) => `spotify:track:${id(n)}`, ALBUM = `spotify:album:${id(900)}`, LIST = `spotify:playlist:${id(800)}`;
const song = (n: number, provider = 'context') => ({ type: 'track', uri: uri(n), uid: `u${n}${provider[0]}`, name: `Song ${n}`, provider, duration: { milliseconds: 200_000 }, album: { uri: ALBUM, name: 'Record', images: [] }, artists: [{ uri: `spotify:artist:${id(700)}`, name: 'Someone' }] });
const row = (n: number, part: Partial<Item> = {}): Item => ({ id: id(n), kind: 'track', title: `Song ${n}`, subtitle: '', artists: [], album: null, artwork: null, motion: null, duration: 200, explicit: false, quality: null, plays: null, tint: null, play: { context: ALBUM, uri: uri(n), uid: `u${n}c` }, open: null, saved: null, save: { uri: uri(n) }, entry: `e${n}`, editable: false, ...part });

let dom: JSDOM, messages: BridgeMessage[], calls: any[], state: any, next: any[], likes: Set<string>, ask: (r: Request) => Promise<Reply>, resolved: Set<string>;
const last = (type: string): any => messages.filter((m) => m.type === type).at(-1);
const fail = (r: Request) => ask(r).then(() => { throw new Error('should fail'); }, (e) => e);

function start(signedIn = true, cache: any[] | null = null) {
  messages = []; calls = []; likes = new Set([uri(2)]); resolved = new Set(); next = []; state = null;
  const log = <T extends (...a: any[]) => any>(name: string, run: T) => async (...a: any[]) => { calls.push([name, ...a]); return run(...a); };
  const playing = (item: any, context: string) => { state = { timestamp: Date.now(), positionAsOfTimestamp: 0, duration: 200_000, isPaused: false, isBuffering: false, item, context: { uri: context }, shuffle: false, repeat: 0, playbackQuality: { bitrateLevel: 3 }, restrictions: {}, ...(state && { shuffle: state.shuffle, repeat: state.repeat, restrictions: state.restrictions }) }; };
  const same = (a: any, b: any) => (a.uid && b.uid ? a.uid === b.uid : a.uri === b.uri);
  const anon = () => { if (!signedIn) throw Error('LibraryAPI is not available for anonymous users!'); };
  const queued = () => { const n = next.findIndex((s) => s.provider !== 'queue'); return n < 0 ? next.length : n; };
  const services: Record<string, any> = {
    PlayerAPI: {
      getCapabilities: () => ({ maxNextTracks: 2 }), getState: () => state, getQueue: () => ({ current: state?.item ?? null, queued: next.slice(0, queued()), nextUp: next.slice(queued()) }),
      play: log('play', (c, _o, how) => { const n = Number((how.skipTo?.uri ?? uri(1)).slice(-22)); playing(song(n), c.uri); next = [1, 2, 3, 4].map((k) => song(n + k)); }),
      pause: log('pause', () => { state = { ...state, isPaused: true, positionAsOfTimestamp: 5000 }; }), resume: log('resume', () => { state = { ...state, isPaused: false, timestamp: Date.now() }; }),
      seekTo: log('seekTo', (ms) => { state = { ...state, positionAsOfTimestamp: ms, timestamp: Date.now() }; }),
      skipToNext: log('skipToNext', (to) => { const at = to ? next.findIndex((s) => same(s, to)) : 0; playing(next[at], ALBUM); next = next.slice(at + 1); }), skipToPrevious: log('skipToPrevious', () => {}),
      setShuffle: log('setShuffle', (shuffle) => { if (state) state = { ...state, shuffle }; }), setRepeat: log('setRepeat', (repeat) => { state = { ...state, repeat }; }),
      addToQueue: log('addToQueue', (l: any[]) => { next.splice(queued(), 0, ...l.map((x) => ({ ...song(Number(x.uri.slice(-22)), 'queue') }))); }),
      playAsNextInQueue: log('playAsNextInQueue', (l: any[]) => { next.unshift(...l.map((x) => song(Number(x.uri.slice(-22)), 'queue'))); }),
      removeFromQueue: log('removeFromQueue', (l: any[]) => { next = next.filter((s) => !l.some((x) => same(s, x))); }),
      reorderQueue: log('reorderQueue', (l: any[], to: any) => { const rest = next.filter((s) => !l.some((x) => same(s, x))), at = rest.findIndex((s) => same(s, to.before ?? to.after)); rest.splice(at + (to.after ? 1 : 0), 0, ...next.filter((s) => l.some((x) => same(s, x))).map((s) => (rest[at].provider === 'queue' ? { ...s, provider: 'queue' } : s))); next = rest; }),
    },
    PlaybackAPI: { v: 1, getVolume() { return this.v; }, async setVolume(v: number) { this.v = v; } },
    LibraryAPI: {
      checkIfLoggedIn: anon, contains: async (...u: string[]) => u.map((x) => likes.has(x)),
      add: log('like', ({ uris }) => uris.forEach((u: string) => likes.add(u))), remove: log('unlike', ({ uris }) => uris.forEach((u: string) => likes.delete(u))),
      getTracks: async ({ offset }: any) => ({ items: offset ? [song(60)] : Array.from({ length: 50 }, (_, n) => song(n + 1)), offset, totalLength: 51 }),
      getContents: async ({ folderUri }: any) => (folderUri ? { items: [{ type: 'playlist', uri: LIST, name: 'In a folder', images: [], canAddTo: true }] } : { items: [{ type: 'folder', uri: 'spotify:user:x:folder:1', name: 'Folder' }, { type: 'playlist', uri: `spotify:playlist:${id(801)}`, name: 'Followed', images: [], canAddTo: false }], totalLength: 2 }),
    },
    PlaylistAPI: { add: log('listAdd', () => {}), remove: log('listRemove', () => {}), move: log('listMove', () => {}), updateDetails: log('listEdit', () => {}) },
    RootlistAPI: { createPlaylist: log('create', () => LIST), remove: log('listDelete', () => {}) },
    History: { push: (p: string) => { calls.push(['push', p]); dom.window.history.pushState({}, '', p); if (p === '/lyrics' && state) void (dom.window as any).fetch(`https://spclient.wg.spotify.com/color-lyrics/v2/track/${state.item.uri.slice(-22)}`).catch(() => {}); } },
    TokenProvider: {}, AuthorizationAPI: {},
  };
  const keys = Object.fromEntries(Object.keys(services).map((n) => [n, Symbol(n)]));
  const register = { _map: new Map(Object.values(keys).map((k) => [k, null])), resolve: (k: symbol) => { resolved.add(k.description!); return services[k.description!]; } };
  dom = new JSDOM('<body><div id="main"></div></body>', { url: 'https://open.spotify.com/', runScripts: 'outside-only' });
  const w = dom.window as any;
  w.document.getElementById('main').__reactContainer$x = { memoizedProps: {}, child: { memoizedProps: { value: { other: 1 }, client: cache && { getQueryCache: () => ({ getAll: () => cache }) } }, sibling: null, child: { memoizedProps: { value: register }, child: null, sibling: null } }, sibling: null };
  w.Request = class {};
  w.fetch = async () => ({ ok: true, clone: () => ({ json: async () => ({ lyrics: { syncType: 'LINE_SYNCED', lines: [{ startTimeMs: '1000', words: 'Hello' }] } }) }) });
  w.__TAURI_INTERNALS__ = { invoke: async (_c: string, a: any) => { messages.push(JSON.parse(JSON.stringify(a.message))); } };
  w.eval(code);
  let n = 0;
  ask = async (r) => {
    const k = ++n;
    await w.__taorus(k, r);
    const m: any = messages.find((x: any) => x.id === k && (x.type === 'reply' || x.type === 'failure'));
    if (m.type === 'failure') throw m.error;
    return m.reply;
  };
}
afterEach(() => dom.window.close());

describe('the Spotify player, signed in', () => {
  beforeEach(() => start());
  it('plays a row inside its album and reports it', async () => {
    await ask({ op: 'playItem', item: row(3), shuffle: false });
    expect(calls.find((c) => c[0] === 'play').slice(1)).toEqual([{ uri: ALBUM }, {}, { skipTo: { uri: uri(3), uid: 'u3c' } }]);
    expect(last('status')).toMatchObject({ account: 'signedIn' });
    expect(last('playback').playback).toMatchObject({ status: 'playing', duration: 200, quality: 'High', advert: false, item: { id: id(3), title: 'Song 3' } });
    expect(last('queue').queue).toMatchObject({ index: 0, items: [{ id: id(3) }, { id: id(4) }, { id: id(5) }, { id: id(6) }, { id: id(7) }] });
  });
  it('pauses, resumes, jumps, repeats and shuffles', async () => {
    await ask({ op: 'playItem', item: row(1), shuffle: false });
    await ask({ op: 'pause' });
    expect(last('playback').playback).toMatchObject({ status: 'paused', position: 5 });
    await ask({ op: 'play' });
    await ask({ op: 'seek', seconds: 42.5 });
    expect(last('playback').playback.position).toBeCloseTo(42.5, 0);
    await ask({ op: 'setRepeat', mode: 'one' });
    await ask({ op: 'setShuffle', on: true });
    expect(last('playback').playback).toMatchObject({ repeat: 'one', shuffle: true });
  });
  it('changes its queue without touching the song that plays', async () => {
    await ask({ op: 'playItem', item: row(1), shuffle: false });
    await ask({ op: 'queueAdd', item: row(50), next: false });
    await ask({ op: 'queueAdd', item: row(51), next: true });
    const ids = () => last('queue').queue.items.map((i: Item) => Number(i.id));
    expect(ids()).toEqual([1, 51, 50, 2, 3, 4, 5]);
    await ask({ op: 'queueMove', from: 3, to: 1, id: id(2) });
    expect(ids()).toEqual([1, 2, 51, 50, 3, 4, 5]);
    await ask({ op: 'queueMove', from: 1, to: 6, id: id(2) });
    expect(ids()).toEqual([1, 51, 50, 3, 4, 5, 2]);
    await ask({ op: 'queueRemove', index: 2, id: id(50) });
    expect(ids()).toEqual([1, 51, 3, 4, 5, 2]);
    expect(await fail({ op: 'queueRemove', index: 0, id: id(1) })).toMatchObject({ kind: 'unsupported' });
    expect(await fail({ op: 'queueRemove', index: 2, id: id(9) })).toMatchObject({ kind: 'failed' });
    await ask({ op: 'queueJump', index: 3 });
    expect(ids()).toEqual([4, 5, 2]);
    await ask({ op: 'queueClear' });
    expect(ids()).toEqual([4]);
  });
  it('respects what Spotify allows this account', async () => {
    await ask({ op: 'playItem', item: row(1), shuffle: false });
    state = { ...state, restrictions: { canSkipNext: false, canSeek: false } };
    expect(await fail({ op: 'next' })).toMatchObject({ kind: 'unsupported', message: expect.stringContaining('skips') });
    expect(await fail({ op: 'seek', seconds: 9 })).toMatchObject({ kind: 'unsupported' });
    expect(calls.some((c) => c[0] === 'skipToNext' || c[0] === 'seekTo')).toBe(false);
    state = { ...state, item: { type: 'ad', uri: 'spotify:ad:1', uid: null } };
    await ask({ op: 'setVolume', volume: 0.4 });
    expect(last('playback').playback).toMatchObject({ advert: true, volume: 0.4, quality: null });
  });
  it('reads liked songs in parts and playlists out of folders', async () => {
    const first: any = await ask({ op: 'library', section: 'tracks' });
    expect(first.page.sections[0].items).toHaveLength(50);
    expect(first.page.sections[0].items[0]).toMatchObject({ saved: true, play: { context: 'spotify:collection:tracks' } });
    const rest: any = await ask({ op: 'more', token: first.page.more });
    expect(rest.page).toMatchObject({ more: null, sections: [{ items: [{ id: id(60) }] }] });
    expect(((await ask({ op: 'library', section: 'playlists' })) as any).page.sections[0].items.map((i: Item) => i.title)).toEqual(['Followed', 'In a folder']);
    expect(((await ask({ op: 'editablePlaylists' })) as any).page.sections[0].items.map((i: Item) => i.title)).toEqual(['In a folder']);
  });
  it('saves, and changes playlists by the ids of their rows', async () => {
    await ask({ op: 'save', item: row(5), on: true });
    expect(likes.has(uri(5))).toBe(true);
    await ask({ op: 'save', item: row(2), on: false });
    expect(likes.has(uri(2))).toBe(false);
    const list = row(800, { kind: 'playlist', editable: true, save: { uri: LIST } });
    expect(await ask({ op: 'createPlaylist', title: ' Mine ', description: 'About', item: row(4) })).toMatchObject({ item: { id: id(800), editable: true } });
    await ask({ op: 'playlistRemove', playlist: list, item: row(7), index: 0 });
    await ask({ op: 'playlistMove', playlist: list, item: row(7), from: 0, to: 2, before: row(9) });
    expect(calls.filter((c) => /^(create|list)/.test(c[0]))).toEqual([
      ['create', 'Mine', { before: 'start' }], ['listEdit', LIST, { name: 'Mine', description: 'About' }, { rejectOnError: true }], ['listAdd', LIST, [uri(4)], { after: 'end' }],
      ['listRemove', LIST, [{ uri: uri(7), uid: 'e7' }]], ['listMove', LIST, [{ uri: uri(7), uid: 'e7' }], { before: { uri: uri(9), uid: 'e9' } }],
    ]);
  });
  it('asks for lyrics only of the song that plays', async () => {
    await ask({ op: 'playItem', item: row(1), shuffle: false });
    expect(await ask({ op: 'lyrics', item: row(1) })).toMatchObject({ lyrics: { lines: [{ at: 1, text: 'Hello' }] } });
    const pages = calls.filter((c) => c[0] === 'push').length;
    expect(await fail({ op: 'lyrics', item: row(2) })).toMatchObject({ kind: 'notFound' });
    expect(calls.filter((c) => c[0] === 'push')).toHaveLength(pages);
  });
  it('never opens a service that holds a session', async () => {
    await ask({ op: 'playItem', item: row(1), shuffle: false });
    await ask({ op: 'inspect' });
    expect([...resolved].filter((n) => /Token|Auth|Session|User/.test(n))).toEqual([]);
  });
});

describe('the Spotify player, signed out', () => {
  it('asks to sign in instead of failing', async () => {
    start(false);
    for (const r of [{ op: 'playItem', item: row(1), shuffle: false }, { op: 'library', section: 'tracks' }, { op: 'save', item: row(1), on: true }, { op: 'play' }] as Request[]) expect(await fail(r)).toMatchObject({ kind: 'signInRequired' });
    expect(calls).toEqual([]);
  });
});

describe('a second start', () => {
  it('reads Home from what the page kept, because it does not ask again', async () => {
    const real = JSON.parse(readFileSync('bridge/test/fixtures/spotify.json', 'utf8'));
    const query = (name: string, asked: any, data: any) => ({ queryKey: [name, asked], state: { status: 'success', fetchStatus: 'idle', dataUpdatedAt: 1, data } });
    start(false, [query('useProductStateValue', 'x', { data: 1 }), query('homeSection', { uri: 'spotify:section:other' }, { data: {} }), query('home', { facet: '' }, { data: real.home })]);
    const reply: any = await ask({ op: 'home' });
    expect((reply.page ?? reply.data ?? reply.value).sections.length).toBeGreaterThan(0);
  });
});
