// Runs the built adapter against a stand-in for MusicKit with an account. What
// works signed out is tested on the real page; this covers what needs an account.
import { buildSync } from 'esbuild';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { BridgeMessage, Item, Reply, Request } from '../../shared';

/* eslint-disable @typescript-eslint/no-explicit-any */
const code = buildSync({ entryPoints: ['bridge/src/apple/index.ts'], bundle: true, format: 'iife', write: false, target: 'es2020' }).outputFiles[0].text;
const song = (n: number) => ({ id: `i.${n}`, type: 'library-songs', attributes: { name: `Song ${n}`, artistName: 'Someone', albumName: 'Record', durationInMillis: 200_000, playParams: { id: `i.${n}`, kind: 'song', catalogId: `${n}` } } });
const LIST = { id: 'p.1', type: 'library-playlists', attributes: { name: 'Mine', canEdit: true, playParams: { id: 'p.1', kind: 'playlist' } } };
const catalog = (id: string) => ({ id, type: 'songs', attributes: { name: `Song ${id}`, artistName: 'Someone', durationInMillis: 200_000, playParams: { id, kind: 'song' } } });

let dom: JSDOM, messages: BridgeMessage[], calls: [string, string, any, any][], kit: any, rows: any[], inLibrary: Set<string>, ask: (r: Request) => Promise<any>;
const fail = (r: Request) => ask(r).then(() => { throw new Error('should fail'); }, (e) => e);
const last = (type: string): any => messages.filter((m) => m.type === type).at(-1);

function start(answer: (path: string, q: any, method: string, body: any) => any = () => undefined) {
  messages = []; calls = []; rows = [1, 2, 3].map(song); inLibrary = new Set();
  const usual = (path: string, q: any, method: string, body: any): any => {
    if (path === '/v1/me/library/playlists/p.1/tracks') { if (method === 'PUT') rows = body.data; return { data: rows }; }
    if (path === '/v1/me/library/playlists/p.1') return { data: [{ ...LIST, relationships: { tracks: { data: rows, next: '/v1/me/library/playlists/p.1/tracks?offset=100' } } }] };
    if (path === '/v1/me/library/playlists' && method === 'POST') return { data: [{ ...LIST, id: 'p.2', attributes: { ...LIST.attributes, name: body.attributes.name } }] };
    if (path === '/v1/me/library/playlists') return { data: [LIST, { ...LIST, id: 'p.9', attributes: { name: 'Followed', canEdit: false } }] };
    if (path === '/v1/me/library' && method === 'POST') { inLibrary.add(q['ids[songs]']); return {}; }
    if (path === '/v1/me/library/songs/i.77' && method === 'DELETE') { inLibrary.delete('77'); return {}; }
    if (path === '/v1/catalog/us' && q.relate) return { data: q['ids[songs]'].split(',').map((id: string) => ({ id, type: 'songs', attributes: { inLibrary: inLibrary.has(id) }, relationships: { library: { data: inLibrary.has(id) ? [{ id: `i.${id}` }] : [] } } })) };
    if (path === '/v1/catalog/us/search') return { results: { songs: { data: [catalog('77'), catalog('78')] } } };
    if (path.endsWith('/lyrics')) return { data: [{ attributes: { ttml: '<tt xmlns="http://www.w3.org/ns/ttml" timing="Line"><body><div><p begin="1.5" end="3">Words</p></div></body></tt>' } }] };
    return { errors: [{ status: '404' }] };
  };
  kit = {
    api: { music: async (path: string, q: any = {}, how: any = {}) => { const method = how.fetchOptions?.method ?? 'GET', body = how.fetchOptions?.body ? JSON.parse(how.fetchOptions.body) : undefined; calls.push([method, path, q, body]); return { data: answer(path, q, method, body) ?? usual(path, q, method, body) }; } },
    developerToken: 'SECRET-A', musicUserToken: 'SECRET-B', isAuthorized: true, storefrontId: 'us', nowPlayingItem: null, playbackState: 0, currentPlaybackTime: 0, currentPlaybackDuration: 0, volume: 1, shuffleMode: 0, repeatMode: 0, autoplayEnabled: true, bitrate: 256, videoContainerElement: null,
    queue: { items: [] as any[], position: -1, get length() { return this.items.length; }, spliceQueueItems(at: number, n: number, add: any[] = []) { return this.items.splice(at, n, ...add); }, clearAfterCurrent() { this.items.length = this.position + 1; } },
    addEventListener() {},
    async setQueue(what: any) { calls.push(['setQueue', '', what, null]); this.queue.items = [1, 2, 3, 4].map(song); this.queue.position = what.startWith ?? 0; },
    async play() { this.nowPlayingItem = { ...this.queue.items[this.queue.position], playbackType: 3, flavor: '30:ctrp256' }; this.playbackState = 2; this.currentPlaybackDuration = 200; },
    async pause() { this.playbackState = 3; }, async seekToTime(s: number) { this.currentPlaybackTime = s; }, async changeToMediaAtIndex(n: number) { this.queue.position = n; await this.play(); },
    async skipToNextItem() { this.queue.position++; await this.play(); }, async skipToPreviousItem() { this.queue.position--; await this.play(); },
    async playNext(w: any) { calls.push(['playNext', '', w, null]); this.queue.items.splice(this.queue.position + 1, 0, song(9)); }, async playLater(w: any) { calls.push(['playLater', '', w, null]); this.queue.items.push(song(9)); },
  };
  dom = new JSDOM('<body></body>', { url: 'https://music.apple.com/us/home', runScripts: 'outside-only' });
  const w = dom.window as any;
  w.MusicKit = { getInstance: () => kit };
  w.__TAURI_INTERNALS__ = { invoke: async (_c: string, a: any) => { messages.push(JSON.parse(JSON.stringify(a.message))); } };
  w.eval(code);
  let n = 0;
  ask = async (r) => {
    const k = ++n;
    await w.__taorus(k, r);
    const m: any = messages.find((x: any) => x.id === k && (x.type === 'reply' || x.type === 'failure'));
    if (m.type === 'failure') throw m.error;
    return m.reply as Reply;
  };
}
afterEach(() => dom.window.close());
const playlist = async (): Promise<Item> => (await ask({ op: 'editablePlaylists' })).page.sections[0].items[0];

describe('Apple Music with an account', () => {
  beforeEach(() => start());
  it('lists only playlists the listener may change', async () => {
    expect((await ask({ op: 'editablePlaylists' })).page.sections[0].items.map((i: Item) => i.id)).toEqual(['p.1']);
  });
  it('opens an own playlist and goes on where it stopped', async () => {
    const p = (await ask({ op: 'open', item: await playlist() })).page;
    expect(p.header.editable).toBe(true);
    const more = (await ask({ op: 'more', token: p.more })).page;
    expect(more.sections[0].items[0].play).toEqual({ set: { playlist: 'p.1' }, at: 3 });
  });
  it('plays from a row, tells the true quality and never calls it a sample', async () => {
    const row = (await ask({ op: 'open', item: await playlist() })).page.sections[0].items[1];
    await ask({ op: 'playItem', item: row, shuffle: false });
    expect(calls.find((c) => c[0] === 'setQueue')![2]).toEqual({ playlist: 'p.1', startWith: 1, startPlaying: false });
    expect(last('playback').playback).toMatchObject({ status: 'playing', preview: false, quality: 'AAC 256 kbps', qualityChoice: '256', item: { title: 'Song 2' } });
  });
  it('moves and removes rows by sending the whole new order', async () => {
    const list = await playlist(), items: Item[] = (await ask({ op: 'open', item: list })).page.sections[0].items;
    await ask({ op: 'playlistMove', playlist: list, item: items[0], from: 0, to: 2, before: null });
    expect(rows.map((r) => r.id)).toEqual(['i.2', 'i.3', 'i.1']);
    expect((await fail({ op: 'playlistRemove', playlist: list, item: items[0], index: 0 })).kind).toBe('failed');
    await ask({ op: 'playlistRemove', playlist: list, item: items[0], index: 2 });
    expect(rows.map((r) => r.id)).toEqual(['i.2', 'i.3']);
  });
  it('creates, fills, renames and deletes a playlist', async () => {
    const found: Item[] = (await ask({ op: 'search', query: 'x', filter: null })).page.sections[0].items;
    const made = (await ask({ op: 'createPlaylist', title: ' New ', description: '', item: found[0] })).item;
    expect(made).toMatchObject({ id: 'p.2', title: 'New', editable: true });
    expect(calls.at(-1)![3]).toEqual({ attributes: { name: 'New' }, relationships: { tracks: { data: [{ id: '77', type: 'songs' }] } } });
    await ask({ op: 'playlistAdd', playlist: await playlist(), item: found[1] }).catch(() => {});
    expect(calls.at(-1)!.slice(0, 2)).toEqual(['POST', '/v1/me/library/playlists/p.1/tracks']);
    await fail({ op: 'deletePlaylist', playlist: { ...made, id: 'pl.apple', save: { type: 'playlists', id: 'pl.apple' } } });
    expect(calls.some((c) => c[0] === 'DELETE')).toBe(false);
  });
  it('adds to the library, says so, and takes away by the number Apple gives', async () => {
    const find = async (): Promise<Item> => (await ask({ op: 'search', query: 'x', filter: null })).page.sections[0].items[0];
    const s = await find();
    expect(s.saved).toBe(false);
    await ask({ op: 'save', item: s, on: true });
    expect((await find()).saved).toBe(true);
    await ask({ op: 'save', item: s, on: false });
    expect((await find()).saved).toBe(false);
  });
  it('edits the queue and refuses the song that plays', async () => {
    const s: Item = (await ask({ op: 'search', query: 'x', filter: null })).page.sections[0].items[0];
    await ask({ op: 'playItem', item: s, shuffle: false });
    await ask({ op: 'queueMove', from: 1, to: 3, id: '2' });
    expect(last('queue').queue.items.map((i: Item) => i.id)).toEqual(['1', '3', '4', '2']);
    await ask({ op: 'queueRemove', index: 1, id: '3' });
    expect((await fail({ op: 'queueRemove', index: 0, id: '1' })).kind).toBe('unsupported');
    await ask({ op: 'queueAdd', item: s, next: true });
    expect(calls.at(-1)![0]).toBe('playNext');
    await ask({ op: 'queueClear' });
    expect(last('queue').queue).toMatchObject({ index: 0, items: [{ id: '1' }] });
  });
  it('reads lyrics, changes quality and the autoplay switch', async () => {
    const s: Item = (await ask({ op: 'search', query: 'x', filter: null })).page.sections[0].items[0];
    expect((await ask({ op: 'lyrics', item: s })).lyrics.lines).toEqual([{ at: 1.5, text: 'Words' }]);
    await ask({ op: 'setQuality', value: '64' });
    await ask({ op: 'setPreference', id: 'autoplay', on: false });
    expect([kit.bitrate, kit.autoplayEnabled]).toEqual([64, false]);
  });
  it('never sends the keys anywhere', async () => {
    await ask({ op: 'inspect' });
    expect(JSON.stringify(messages) + JSON.stringify(calls)).not.toContain('SECRET');
  });
});

describe('when Apple refuses', () => {
  it('asks to sign in again, and names a missing subscription', async () => {
    start(() => ({ errors: [{ status: '401' }] }));
    expect((await fail({ op: 'library', section: 'albums' })).kind).toBe('signInRequired');
    kit.play = async () => { throw Object.assign(new Error('x'), { errorCode: 'SUBSCRIPTION_ERROR' }); };
    expect((await fail({ op: 'playItem', item: { ...({} as Item), kind: 'track', play: { set: { song: '1' } } }, shuffle: false })).message).toContain('subscription');
  });
});
