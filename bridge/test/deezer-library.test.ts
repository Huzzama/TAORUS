// The listener's Deezer library, against a stand-in for the page's own services.
// The questions themselves were checked by Deezer's server on 2026-12-30, signed
// out: it accepts their form and answers "Unlogged".
import { buildSync } from 'esbuild';
import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { BridgeMessage, Item, Request } from '../../shared';

/* eslint-disable @typescript-eslint/no-explicit-any */
const code = buildSync({ entryPoints: ['bridge/src/deezer/index.ts'], bundle: true, format: 'iife', write: false, target: 'es2020' }).outputFiles[0].text;
const track = (n: number) => ({ __typename: 'Track', id: String(n), title: `Song ${n}`, duration: 200, isExplicit: false, album: { id: '9', displayTitle: 'Record', cover: null }, contributors: { edges: [{ roles: ['MAIN'], node: { id: '5', name: 'Someone' } }] } });
const list = (id: string, title: string) => ({ __typename: 'Playlist', id, title, estimatedTracksCount: 3, owner: { id: '1', name: 'Me' }, picture: null });
const cut = (nodes: any[], { n, after }: any) => {
  const from = after ? nodes.findIndex((x) => x.id === after) + 1 : 0, some = nodes.slice(from, from + n);
  return { edges: some.map((node) => ({ node })), pageInfo: { hasNextPage: from + n < nodes.length, endCursor: some.at(-1)?.id ?? null } };
};

let dom: JSDOM, messages: BridgeMessage[], asked: [string, any][], loved: any[], rows: any[], own: any[], signedIn: boolean, ask: (r: Request) => Promise<any>;
const fail = (r: Request) => ask(r).then(() => { throw new Error('should fail'); }, (e) => e);
const me = (rest: any) => ({ me: signedIn ? { id: '1', ...rest } : null });
const user = { id: '1', favoriteTracksPlaylist: { id: '77' } };

function answer(name: string, v: any): any {
  switch (name) {
    case 'Mine': return me({ user });
    case 'OwnIds': return me({ rawPlaylists: [...own, { id: '77' }] });
    case 'TrackIds': return me({ userFavorites: { rawTracks: loved } });
    case 'AlbumIds': return me({ userFavorites: { rawAlbums: [] } });
    case 'ArtistIds': return me({ userFavorites: { rawArtists: [{ id: '5' }] } });
    case 'PlaylistIds': return me({ userFavorites: { rawPlaylists: [{ id: '300' }] } });
    case 'Tracks': return me({ user, userFavorites: { part: cut(loved, v) } });
    case 'Own': return me({ part: cut([list('77', 'Loved'), ...own], v) });
    case 'Followed': return me({ userFavorites: { part: cut([list('300', 'Followed')], v) } });
    case 'Playlist': return { playlist: v.id === '404' ? null : { ...list(v.id, 'Mine'), description: 'Words', fansCount: 2, estimatedDuration: 600, part: cut(rows, v) } };
    case 'Order': return { playlist: { id: v.id, part: cut(rows, v) } };
    case 'Lyrics': return { track: { id: v.id, lyrics: { id: '1', text: 'Words', copyright: 'Somebody', synchronizedLines: [{ milliseconds: 1500, line: 'Words' }] } } };
    case 'Suggest': return { instantSearch: { results: { artists: { edges: [] }, tracks: { edges: [{ node: track(1) }, { node: track(8000) }] }, albums: null, playlists: { edges: [] } } } };
    case 'Add': loved.unshift(track(Number(v.id))); return { addTrackToFavorite: { track: { id: v.id } } };
    case 'Remove': loved = loved.filter((t) => t.id !== v.id); return { removeTrackFromFavorite: { track: { id: v.id } } };
    case 'Create': own.unshift(list('555', v.input.title)); return { done: { playlist: list('555', v.input.title) } };
    case 'Fill': { const had = v.input.trackIds.filter((i: string) => rows.some((r) => r.id === i)), add = v.input.trackIds.filter((i: string) => !had.includes(i)); rows.push(...add.map((i: string) => track(Number(i)))); return { done: { __typename: 'PlaylistAddTracksOutput', addedTrackIds: add, duplicatedTrackIds: had, beyondLimitTrackIds: [] } }; }
    case 'Drop': rows = rows.filter((r) => !v.input.trackIds.includes(r.id)); return { done: { removedTrackIds: v.input.trackIds } };
    case 'Move': { const t = rows.find((r) => r.id === v.input.trackId); rows = rows.filter((r) => r !== t); rows.splice(v.input.afterTrackId ? rows.findIndex((r) => r.id === v.input.afterTrackId) + 1 : 0, 0, t); return { done: { moveStatus: true } }; }
    case 'Edit': return { done: { playlist: { id: v.input.playlistId } } };
    case 'Delete': own = own.filter((p) => p.id !== v.input.playlistId); return { done: { deleteStatus: true } };
  }
  return { [name]: null };
}

beforeEach(() => {
  messages = []; asked = []; signedIn = true;
  loved = Array.from({ length: 130 }, (_, n) => track(1000 + n)); rows = Array.from({ length: 103 }, (_, n) => track(n + 1)); own = [list('200', 'Mine')];
  dom = new JSDOM('<body><div id="dzr-app"></div></body>', { url: 'https://www.deezer.com/us/channels/explore', runScripts: 'outside-only' });
  const w = dom.window as any;
  const run = (o: any) => { const text: string = o.query ?? o.mutation, name = /Taorus(\w+)/.exec((text as any).text)![1]; asked.push([name, o.variables]); return Promise.resolve({ data: JSON.parse(JSON.stringify(answer(name, o.variables))), errors: undefined }); };
  w.document.getElementById('dzr-app').__reactContainer$x = { memoizedProps: null, child: { memoizedProps: { client: { query: run, mutate: run } } } };
  const modules: any = {
    a1: function () { return 'fragment with name'; },
    b2: function () { return 'gw-light getRequest('; },
  };
  const need: any = (k: string) => (k === 'a1' ? { q: 7, J1: (p: string[]) => ({ kind: 'Document', text: p[0] }) } : { A: { getRequest() {}, callAsync: async (o: any) => { asked.push([o.method, o.data]); return { SNG_CONTRIBUTORS: { composer: ['A Writer'] } }; } } });
  need.m = modules;
  w.webpackJsonpDeezer = { push: ([, , got]: any) => got(need) };
  w.dzPlayer = { playerLoaded: true, getTrackList: () => [], getTrackListIndex: () => -1, isPlaying: () => false, isPaused: () => false, isLoading: () => false, getRepeat: () => 0, getVolume: () => 1, isShuffle: () => false, getPlayerType: () => 'mod', getDuration: () => 0, control: { setVolume() {}, getAudioQuality: () => 'standard' } };
  w.fetch = async () => new Response('{}');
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
});
afterEach(() => dom.window.close());
const open = (id: string) => ({ op: 'open', item: { id, kind: 'playlist', open: { path: `/playlist/${id}` } } }) as unknown as Request;
const mine = async (): Promise<Item> => (await ask({ op: 'editablePlaylists' })).page.sections[0].items[0];

describe('the Deezer library', () => {
  it('lists loved songs in parts, each playing on in the whole list', async () => {
    const first = (await ask({ op: 'library', section: 'tracks' })).page;
    expect(first.sections[0].items).toHaveLength(100);
    expect(first.sections[0].items[3]).toMatchObject({ saved: true, play: { type: 'playlist', id: '77', index: 3, trackId: '1003' } });
    const rest = (await ask({ op: 'more', token: first.more })).page;
    expect([rest.sections[0].items.length, rest.sections[0].items[0].play.index, rest.more]).toEqual([30, 100, null]);
  });
  it('keeps own and followed playlists apart, without the loved songs', async () => {
    const page = (await ask({ op: 'library', section: 'playlists' })).page;
    expect(page.sections.map((s: any) => [s.title, s.items.map((i: Item) => [i.id, i.editable])])).toEqual([['Your playlists', [['200', true]]], ['Followed playlists', [['300', false]]]]);
  });
  it('opens a long playlist and knows whose it is', async () => {
    const page = (await ask(open('200'))).page;
    expect([page.header.editable, page.sections[0].items.length, page.facts]).toEqual([true, 100, ['10 min', '2 fans']]);
    expect((await ask(open('300'))).page.header).toMatchObject({ editable: false, saved: true });
    expect((await fail(open('404'))).kind).toBe('notFound');
  });
  it('saves and marks at once', async () => {
    const song = (await ask({ op: 'suggest', query: 'x' })).suggestions.items[1];
    expect(song.saved).toBe(false);
    await ask({ op: 'save', item: song, on: true });
    expect(asked.at(-1)).toEqual(['Add', { id: '8000' }]);
    expect((await ask({ op: 'suggest', query: 'x' })).suggestions.items[1].saved).toBe(true);
    await ask({ op: 'save', item: song, on: false });
    expect(asked.at(-1)![0]).toBe('Remove');
  });
  it('moves, removes and adds songs', async () => {
    const p = await mine(), items: Item[] = (await ask(open('200'))).page.sections[0].items;
    await ask({ op: 'playlistMove', playlist: p, item: items[0], from: 0, to: 102, before: null });
    expect(rows.at(-1).id).toBe('1');
    await ask({ op: 'playlistMove', playlist: p, item: items[2], from: 1, to: 0, before: null });
    expect(rows.slice(0, 2).map((r) => r.id)).toEqual(['3', '2']);
    expect((await fail({ op: 'playlistMove', playlist: p, item: items[2], from: 5, to: 0, before: null })).message).toContain('changed');
    await ask({ op: 'playlistRemove', playlist: p, item: items[1], index: 1 });
    expect(rows.some((r) => r.id === '2')).toBe(false);
    expect((await fail({ op: 'playlistAdd', playlist: p, item: items[0] })).message).toContain('already');
    await ask({ op: 'playlistAdd', playlist: p, item: items[1] });
    expect(rows.at(-1).id).toBe('2');
  });
  it('creates a private playlist, renames and deletes only what is its owner\u2019s', async () => {
    const made = (await ask({ op: 'createPlaylist', title: ' New ', description: '', item: null })).item;
    expect(asked.at(-1)).toEqual(['Create', { input: { title: 'New', description: '', isPrivate: true, isCollaborative: false } }]);
    await ask({ op: 'editPlaylist', playlist: made, title: 'Newer', description: 'x' });
    await ask({ op: 'deletePlaylist', playlist: made });
    for (const id of ['300', '77']) expect((await fail({ op: 'deletePlaylist', playlist: { ...made, id } })).kind).toBe('unsupported');
    expect(asked.filter(([n]) => n === 'Delete')).toHaveLength(1);
  });
  it('asks to sign in, and still reads what is open to all', async () => {
    signedIn = false;
    expect((await fail({ op: 'library', section: 'tracks' })).kind).toBe('signInRequired');
    expect((await fail({ op: 'createPlaylist', title: 'x', description: '', item: null })).kind).toBe('signInRequired');
    expect((await ask(open('300'))).page.header.saved).toBeNull();
    expect((await ask({ op: 'lyrics', item: { id: '1', kind: 'track' } as Item })).lyrics.lines).toEqual([{ at: 1.5, text: 'Words' }]);
    expect((await ask({ op: 'credits', item: { id: '1', kind: 'track' } as Item })).credits).toEqual([{ role: 'Composed by', names: ['A Writer'] }]);
  });
  it('takes another issue of the same song for the song that was asked', async () => {
    const queue: any[] = [], p = dom.window as any;
    let at = -1;
    Object.assign(p.dzPlayer, { getTrackList: () => queue, getTrackListIndex: () => at, play: () => { queue.push({ SNG_ID: '1' }, { SNG_ID: '900', SNG_ID_ORIGIN: '2' }, { SNG_ID: '3' }); at = 2; }, playTrackAtIndex: async (n: number) => { at = n; } });
    const item = (trackId: string) => ({ id: trackId, kind: 'track', play: { type: 'playlist', id: '200', index: 2, trackId } }) as unknown as Item;
    p.dzPlayer.control.play = p.dzPlayer.play;
    await ask({ op: 'playItem', item: item('2'), shuffle: false });
    expect(at).toBe(1);
  });
  it('says so when the page has changed', async () => {
    dom.window.document.getElementById('dzr-app')!.remove();
    expect((await fail({ op: 'suggest', query: 'x' })).message).toContain('changed its page');
  });
});
