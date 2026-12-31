// The listener's collection and playlists, long lists, and proposals while
// typing. Every question is written out here, so it asks for no more than is shown.
import type { Item, LibrarySection, Lyrics, Page, Section, Suggestions } from '../../../shared';
import { BridgeError } from '../runtime';
import { inside, parseEntity, parseLyrics } from './parse';
import { ask, change, old } from './pipe';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any;
const PIC = '{large:urls(pictureRequest:{width:500,height:500})}';
const TRACK = `__typename id title duration isExplicit album{id displayTitle cover${PIC}} contributors(first:8){edges{roles node{...on Artist{id name}}}}`;
const ALBUM = `__typename id displayTitle isExplicit releaseDate cover${PIC} contributors(first:8){edges{roles node{...on Artist{id name}}}}`;
const ARTIST = `__typename id name fansCount picture${PIC}`;
const LIST = `__typename id title estimatedTracksCount isFromFavoriteTracks owner{id name} picture${PIC}`;
const INFO = 'pageInfo{hasNextPage endCursor}';

export const QUESTIONS = {
  mine: 'query TaorusMine{me{id user{id favoriteTracksPlaylist{id}}}}',
  ownIds: 'query TaorusOwnIds{me{id rawPlaylists{id}}}',
  // Deezer limits how much one question may ask, so every kind has its own.
  trackIds: 'query TaorusTrackIds{me{id userFavorites{rawTracks{id}}}}',
  albumIds: 'query TaorusAlbumIds{me{id userFavorites{rawAlbums{id}}}}',
  artistIds: 'query TaorusArtistIds{me{id userFavorites{rawArtists{id}}}}',
  playlistIds: 'query TaorusPlaylistIds{me{id userFavorites{rawPlaylists{id}}}}',
  tracks: `query TaorusTracks($n:Int,$after:String){me{id user{id favoriteTracksPlaylist{id}} userFavorites{part:tracks(first:$n,after:$after){edges{node{${TRACK}}} ${INFO}}}}}`,
  albums: `query TaorusAlbums($n:Int,$after:String){me{id userFavorites{part:albums(first:$n,after:$after){edges{node{${ALBUM}}} ${INFO}}}}}`,
  artists: `query TaorusArtists($n:Int,$after:String){me{id userFavorites{part:artists(first:$n,after:$after){edges{node{${ARTIST}}} ${INFO}}}}}`,
  followed: `query TaorusFollowed($n:Int,$after:String){me{id userFavorites{part:playlists(first:$n,after:$after){edges{node{${LIST}}} ${INFO}}}}}`,
  own: `query TaorusOwn($n:Int,$after:String){me{id part:playlists(first:$n,after:$after,sort:{by:LAST_MODIFICATION_DATE,order:DESC}){edges{node{${LIST}}} ${INFO}}}}`,
  playlist: `query TaorusPlaylist($id:String!,$n:Int,$after:String){playlist(playlistId:$id){${LIST} description fansCount estimatedDuration part:tracks(first:$n,after:$after){edges{node{${TRACK}}} ${INFO}}}}`,
  order: `query TaorusOrder($id:String!,$n:Int,$after:String){playlist(playlistId:$id){id part:tracks(first:$n,after:$after){edges{node{id}} ${INFO}}}}`,
  lyrics: 'query TaorusLyrics($id:String!){track(trackId:$id){id lyrics{id text copyright synchronizedLines{milliseconds line} synchronizedWordByWordLines{start end words{start end word}}}}}',
  suggest: `query TaorusSuggest($q:String!){instantSearch(query:$q){results{artists(first:3){edges{node{${ARTIST}}}} tracks(first:4){edges{node{${TRACK}}}} albums(first:3){edges{node{${ALBUM}}}} playlists(first:2){edges{node{${LIST}}}}}}}`,
  track: `query TaorusFindTracks($q:String!,$n:Int,$after:String){instantSearch(query:$q){results{part:tracks(first:$n,after:$after){edges{node{${TRACK}}} ${INFO}}}}}`,
  album: `query TaorusFindAlbums($q:String!,$n:Int,$after:String){instantSearch(query:$q){results{part:albums(first:$n,after:$after){edges{node{${ALBUM}}} ${INFO}}}}}`,
  artist: `query TaorusFindArtists($q:String!,$n:Int,$after:String){instantSearch(query:$q){results{part:artists(first:$n,after:$after){edges{node{${ARTIST}}} ${INFO}}}}}`,
  found: `query TaorusFindPlaylists($q:String!,$n:Int,$after:String){instantSearch(query:$q){results{part:playlists(first:$n,after:$after){edges{node{${LIST}}} ${INFO}}}}}`,
};
const KIND: Record<string, string> = { track: 'Track', album: 'Album', artist: 'Artist', playlist: 'Playlist' };
export const CHANGES: Record<string, string> = {
  ...Object.fromEntries(Object.entries(KIND).flatMap(([k, K]) => [
    [`add_${k}`, `mutation TaorusAdd($id:String!){add${K}ToFavorite(${k}Id:$id){${k}{id}}}`],
    [`remove_${k}`, `mutation TaorusRemove($id:String!){remove${K}FromFavorite(${k}Id:$id){${k}{id}}}`],
  ])),
  create: `mutation TaorusCreate($input:PlaylistCreateMutationInput!){done:createPlaylist(input:$input){playlist{${LIST}}}}`,
  edit: 'mutation TaorusEdit($input:PlaylistUpdateMutationInput!){done:updatePlaylist(input:$input){playlist{id}}}',
  delete: 'mutation TaorusDelete($input:PlaylistDeleteMutationInput!){done:deletePlaylist(input:$input){deleteStatus}}',
  fill: 'mutation TaorusFill($input:PlaylistAddTracksMutationInput!){done:addTracksToPlaylist(input:$input){__typename ...on PlaylistAddTracksOutput{addedTrackIds duplicatedTrackIds beyondLimitTrackIds}}}',
  drop: 'mutation TaorusDrop($input:PlaylistRemoveTracksMutationInput!){done:removeTracksFromPlaylist(input:$input){removedTrackIds}}',
  move: 'mutation TaorusMove($input:PlaylistMoveTrackMutationInput!){done:moveTrackInPlaylist(input:$input){moveStatus}}',
};

// What belongs to the listener

interface Mine { at: number; user: string; loved: string; own: Set<string>; track: Set<string>; album: Set<string>; artist: Set<string>; playlist: Set<string> }
const FRESH_MS = 5 * 60_000;
let mine: Mine | null = null, asking: Promise<Mine | null> | null = null, wait = 0;
const ids = (l: Json): Set<string> => new Set((l ?? []).map((x: Json) => String(x?.id)));

export function readMine(answers: Json[]): Mine | null {
  const me = answers[0]?.me && Object.assign({}, ...answers.map((a) => a.me)), f = Object.assign({}, ...answers.map((a) => a?.me?.userFavorites));
  return me && { at: Date.now(), user: String(me.user?.id ?? me.id), loved: String(me.user?.favoriteTracksPlaylist?.id ?? ''), own: ids(me.rawPlaylists), track: ids(f.rawTracks), album: ids(f.rawAlbums), artist: ids(f.rawArtists), playlist: ids(f.rawPlaylists) };
}
/** Everything saved, in one small answer. Null when signed out. */
async function belongings(fresh = false): Promise<Mine | null> {
  if (mine && !fresh && Date.now() - mine.at < FRESH_MS) return mine;
  asking ??= Promise.all([QUESTIONS.mine, QUESTIONS.ownIds, QUESTIONS.trackIds, QUESTIONS.albumIds, QUESTIONS.artistIds, QUESTIONS.playlistIds].map((q) => ask(q))).then((d) => { mine = readMine(d); return mine; }).finally(() => { asking = null; });
  return asking;
}
async function account(why: string): Promise<Mine> {
  const m = await belongings();
  if (!m) throw new BridgeError('signInRequired', `Sign in to Deezer to ${why}.`);
  return m;
}
export const forget = () => { mine = null; };

/** Marks what is saved. Before that is known, nothing is claimed. */
export function mark(i: Item): Item {
  if (!mine || !(i.kind in KIND) || !i.id) return i;
  const saved = mine[i.kind as 'track'].has(i.id), own = i.kind === 'playlist' && mine.own.has(i.id) && i.id !== mine.loved;
  return own ? { ...i, editable: true } : i.saved === saved ? i : { ...i, saved };
}
/** A page is still useful without the marks, so it waits for them only briefly. */
export async function marked(page: Page): Promise<Page> {
  await Promise.race([belongings().catch(() => null), new Promise((r) => setTimeout(r, 2000))]);
  return { ...page, header: page.header && mark(page.header), sections: page.sections.map((s) => ({ ...s, items: s.items.map(mark) })) };
}
/** Asked again and again by the player. It starts one question and never waits. */
export function markNow(i: Item, signedIn: boolean): Item {
  if (signedIn && !mine && !asking && Date.now() > wait) { wait = Date.now() + 60_000; void belongings().catch(() => {}); }
  return mark(i);
}

// Lists in parts

type Next = { list: string; after: string; id?: string; q?: string; from?: number };
const SIZE = 100;
const nodes = (part: Json): Item[] => (part?.edges ?? []).flatMap((e: Json) => parseEntity(e?.node) ?? []);
const blank = (p: Partial<Page>): Page => ({ album: null, header: null, banner: null, description: '', facts: [], filters: [], sections: [], more: null, message: null, ...p });
const next = (part: Json, n: Omit<Next, 'after'>) => (part?.pageInfo?.hasNextPage && part.pageInfo.endCursor ? JSON.stringify({ ...n, after: part.pageInfo.endCursor }) : null);
const one = (title: string, layout: Section['layout'], items: Item[]): Section[] => (items.length ? [{ title, layout, items, all: null }] : []);

async function part(n: Next): Promise<Page> {
  const variables = { n: SIZE, after: n.after || null };
  if (n.list === 'playlist') {
    const p = (await ask(QUESTIONS.playlist, { id: n.id, ...variables })).playlist;
    if (!p) throw new BridgeError('notFound', 'Deezer does not have this playlist, or it is private.');
    const rows = nodes(p.part), from = n.from ?? 0;
    return blank({ sections: one('', 'list', inside('playlist', String(p.id), rows, from)), more: next(p.part, { ...n, from: from + rows.length }) });
  }
  if (n.q !== undefined) {
    const found = (await ask(QUESTIONS[n.list as 'track'], { q: n.q, ...variables })).instantSearch?.results?.part;
    return blank({ sections: one('', n.list === 'track' ? 'list' : 'grid', nodes(found)), more: next(found, n) });
  }
  const me = (await ask(QUESTIONS[n.list as 'tracks'], variables)).me;
  if (!me) throw new BridgeError('signInRequired', 'Sign in to Deezer to see your library.');
  const got = me.part ?? me.userFavorites?.part, rows = nodes(got), from = n.from ?? 0, loved = String(me.user?.favoriteTracksPlaylist?.id ?? '');
  // The loved songs are a playlist of their own, so playing one goes on with the others.
  const items = n.list === 'tracks' ? rows.map((r, k) => ({ ...r, saved: true, ...(loved ? { play: { type: 'playlist', id: loved, index: from + k, trackId: r.id } } : {}) })) : n.list === 'own' ? rows.filter((r) => r.id !== mine?.loved) : rows;
  return blank({ sections: one('', n.list === 'tracks' ? 'list' : 'grid', items), more: next(got, { ...n, from: from + rows.length }) });
}

export const inLibrary: LibrarySection[] = ['tracks', 'playlists', 'albums', 'artists'];
export async function library(section: LibrarySection): Promise<Page> {
  await account('see your library');
  if (section === 'playlists') {
    const [own, followed] = await Promise.all([every('own'), part({ list: 'followed', after: '' })]);
    const others = followed.sections[0]?.items.filter((i) => !mine?.own.has(i.id)) ?? [];
    const sections = [...one(others.length ? 'Your playlists' : '', 'grid', own), ...one('Followed playlists', 'grid', others)];
    return blank({ sections, more: followed.more, message: sections.length ? null : 'You have no playlists yet.' });
  }
  if (!inLibrary.includes(section)) throw new BridgeError('unsupported', 'Deezer has no such part of a library.');
  const page = await part({ list: section, after: '' });
  return { ...page, message: page.sections.length ? null : 'There is nothing here yet.' };
}
async function every(list: 'own'): Promise<Item[]> {
  const all: Item[] = [];
  for (let n: Next | null = { list, after: '' }, turns = 0; n && turns < 10; turns++) {
    const p: Page = await part(n);
    all.push(...(p.sections[0]?.items ?? []));
    n = p.more ? JSON.parse(p.more) as Next : null;
  }
  return all;
}
export async function more(token: string): Promise<Page> {
  let n: Next | null = null;
  try { n = JSON.parse(token) as Next; } catch { /* answered below */ }
  const known = n && (n.q !== undefined ? typeof n.q === 'string' && Object.values(SEARCH).includes(n.list) : n.list === 'playlist' ? /^\d{1,20}$/.test(n.id ?? '') : ['tracks', 'albums', 'artists', 'followed', 'own'].includes(n.list));
  if (!known || typeof n!.after !== 'string') throw new BridgeError('unsupported', 'This list has no more parts.');
  return part(n!);
}

/** The tabs of the search, and the question for each. */
const SEARCH: Record<string, string> = { track: 'track', album: 'album', artist: 'artist', playlist: 'found' };
export const find = (q: string, tab: string): Promise<Page> => part({ list: SEARCH[tab], q, after: '' }).then((p) => ({ ...p, message: p.sections.length ? null : 'No results found on Deezer.' }));

export async function suggest(q: string): Promise<Suggestions> {
  if (!q.trim()) return { searches: [], items: [] };
  const r = (await ask(QUESTIONS.suggest, { q: q.trim() })).instantSearch?.results ?? {};
  await Promise.race([belongings().catch(() => null), new Promise((ok) => setTimeout(ok, 300))]);
  return { searches: [], items: [...nodes(r.artists).slice(0, 2), ...nodes(r.tracks), ...nodes(r.albums), ...nodes(r.playlists)].map(mark) };
}

// Playlists

const time = (s: unknown) => { const m = Math.round(Number(s) / 60), h = Math.floor(m / 60); return m > 0 ? (h ? `${h} hr ${m % 60} min` : `${m} min`) : ''; };
const count = (n: unknown, one: string, many: string) => (Number(n) > 0 ? `${Number(n).toLocaleString('en-US')} ${Number(n) === 1 ? one : many}` : '');
export async function playlist(id: string): Promise<Page> {
  const p = (await ask(QUESTIONS.playlist, { id, n: SIZE, after: null })).playlist, header = parseEntity(p);
  if (!header) throw new BridgeError('notFound', 'Deezer does not have this playlist, or it is private.');
  const rows = nodes(p.part);
  return blank({
    header, description: typeof p.description === 'string' ? p.description : '', facts: [time(p.estimatedDuration), count(p.fansCount, 'fan', 'fans')].filter(Boolean),
    sections: one('', 'list', inside('playlist', id, rows)), more: next(p.part, { list: 'playlist', id, from: rows.length }), message: rows.length ? null : 'This playlist is empty.',
  });
}

export async function save(i: Item, on: boolean): Promise<void> {
  if (!(i.kind in KIND) || !/^\d{1,20}$/.test(i.id)) throw new BridgeError('unsupported', 'Deezer cannot save this.');
  const m = await account('save this');
  await change(CHANGES[`${on ? 'add' : 'remove'}_${i.kind}`], { id: i.id });
  m[i.kind as 'track'][on ? 'add' : 'delete'](i.id);
}

async function owned(p: Item): Promise<string> {
  const m = await account('change a playlist');
  if (p.id === m.loved || !(m.own.has(p.id) || (await belongings(true))?.own.has(p.id))) throw new BridgeError('unsupported', 'This playlist is not yours to change.');
  return p.id;
}
export async function ownPlaylists(): Promise<Page> {
  await account('see your playlists');
  return blank({ sections: one('', 'list', (await every('own')).map((i) => ({ ...i, editable: true }))) });
}
async function fill(playlistId: string, trackIds: string[]): Promise<void> {
  for (let n = 0; n < trackIds.length; n += 200) {
    const { done } = await change(CHANGES.fill, { input: { playlistId, trackIds: trackIds.slice(n, n + 200) } });
    if (done?.__typename !== 'PlaylistAddTracksOutput') throw new BridgeError('failed', 'Deezer did not add this.');
    if (done.beyondLimitTrackIds?.length) throw new BridgeError('failed', 'This playlist is full.');
    if (!done.addedTrackIds.length && done.duplicatedTrackIds.length) throw new BridgeError('failed', trackIds.length === 1 ? 'This song is already in the playlist.' : 'These songs are already in the playlist.');
  }
}
/** New playlists are private. Making one public is a step for its owner. */
export async function create(title: string, description: string, trackIds: string[]): Promise<Item> {
  await account('create a playlist');
  const made = parseEntity((await change(CHANGES.create, { input: { title: title.trim(), description, isPrivate: true, isCollaborative: false } })).done?.playlist);
  if (!made) throw new BridgeError('failed', 'Deezer did not confirm the new playlist.');
  mine?.own.add(made.id);
  if (trackIds.length) await fill(made.id, trackIds);
  return { ...made, editable: true };
}
export const edit = async (p: Item, title: string, description: string) => { await change(CHANGES.edit, { input: { playlistId: await owned(p), title: title.trim(), description } }); };
export async function remove(p: Item): Promise<void> {
  const { done } = await change(CHANGES.delete, { input: { playlistId: await owned(p) } });
  if (done?.deleteStatus === false) throw new BridgeError('failed', 'Deezer did not delete the playlist.');
  mine?.own.delete(p.id);
}
export const add = async (p: Item, trackIds: string[]) => fill(await owned(p), trackIds);
export async function drop(p: Item, i: Item): Promise<void> {
  const { done } = await change(CHANGES.drop, { input: { playlistId: await owned(p), trackIds: [i.id] } });
  if (!done?.removedTrackIds?.map(String).includes(i.id)) throw new BridgeError('failed', 'Deezer did not remove the song.');
}
/** The song goes behind another one, so the order is read right before. */
export async function move(p: Item, i: Item, from: number, to: number): Promise<void> {
  const playlistId = await owned(p);
  const order: string[] = [];
  for (let after: string | null = null; order.length <= Math.max(from, to);) {
    const p: Json = (await ask(QUESTIONS.order, { id: playlistId, n: SIZE, after })).playlist?.part;
    order.push(...(p?.edges ?? []).map((e: Json) => String(e.node?.id)));
    after = p?.pageInfo?.hasNextPage ? p.pageInfo.endCursor : null;
    if (!after) break;
  }
  if (order[from] !== i.id || to < 0 || to >= order.length) throw new BridgeError('failed', 'The list changed in the meantime. Try again.');
  order.splice(from, 1);
  const { done } = await change(CHANGES.move, { input: { playlistId, trackId: i.id, afterTrackId: to ? order[to - 1] : null } });
  if (done?.moveStatus === false) throw new BridgeError('failed', 'Deezer did not move the song.');
}

// About one song

export async function lyricsOf(id: string): Promise<Lyrics | null> {
  const l = (await ask(QUESTIONS.lyrics, { id })).track?.lyrics;
  return l ? parseLyrics({ LYRICS_SYNC_JSON: l.synchronizedLines ?? [], WORDS: l.synchronizedWordByWordLines ?? [], LYRICS_TEXT: l.text, LYRICS_COPYRIGHTS: l.copyright }) : null;
}
/** Names behind a song, for songs the page has not told about yet. */
export const songData = async (id: string): Promise<Json> => old('song.getData', { sng_id: id });
