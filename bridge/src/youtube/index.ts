// YouTube Music adapter. Talks to the official page through the page's own
// functions: its data client, its player, its queue and its buttons.
// The networkManager and queue access follow the approach used by Pear Desktop (MIT).
import { AfterAdvert } from './advert';
import type { Item, LibrarySection, MediaMode, Page, Playback, Queue, Reply } from '../../../shared';
import { Adapter, BridgeError, DONE, guard, item, sleep, start, until } from '../runtime';
import { parseCompilation, parseCredits, parseLyrics, parsePage, parsePreferences, parseQueueRow, parseSuggestions, parseTargets, find, streamLabel, text } from './parse';

/* eslint-disable @typescript-eslint/no-explicit-any */
const app = () => document.querySelector('ytmusic-app') as any;
const player = () => document.querySelector('#movie_player') as any;
const video = () => document.querySelector<HTMLVideoElement>('#movie_player video, video');
const store = () => (document.querySelector('#queue') as any)?.queue?.store?.store;
const config = (key: string) => (window as any).ytcfg?.get?.(key);
const advert = () => !!document.querySelector('#movie_player.ad-showing, #movie_player.ad-interrupting');
const after = new AfterAdvert();

/** Asks for answers in the language of TAORUS. This is the open page's own setting: the account keeps its language. */
const english = () => { if (config('HL') && config('HL') !== 'en') (window as any).ytcfg.set('HL', 'en'); };

async function fetchPage(path: string, body: Record<string, unknown>): Promise<any> {
  const net = await until(() => app()?.networkManager, 15_000, 'YouTube Music');
  english();
  const answer = await Promise.race([net.fetch(path, body), sleep(15_000).then(() => null)]);
  if (!answer) throw new BridgeError('timeout', 'YouTube Music did not answer in time.');
  if (answer.error) throw new BridgeError('failed', 'YouTube Music refused this.');
  return answer;
}

const navigate = (endpoint: unknown) =>
  document.dispatchEvent(new CustomEvent('yt-navigate', { detail: { endpoint } }));

const bar = () => document.querySelector('ytmusic-player-bar');
function press(...selectors: string[]): boolean {
  for (const s of selectors) {
    const el = bar()?.querySelector<HTMLElement>(s);
    if (el) {
      el.click();
      return true;
    }
  }
  return false;
}

/** Lets the page carry out one of its own commands, as a click on it would. */
const command = (endpoint: unknown) =>
  app()?.dispatchEvent(new CustomEvent('yt-action', { bubbles: true, composed: true, detail: { actionName: 'yt-service-request', optionalAction: false, args: [app(), endpoint], disableBroadcast: false, returnValue: [] } }));
const preferences = async () => parsePreferences(await fetchPage('/account/get_setting', {}));
async function setPreference(id: string, on: boolean) {
  const find = async () => (await preferences()).switches.find((s) => s.id === id);
  const now = await find();
  if (!now) throw new BridgeError('notFound', 'YouTube Music no longer offers this setting.');
  if (now.on === on) return;
  command(on ? now.enable : now.disable);
  // The answer to the command is not visible here, so the setting is read again. That takes up to five seconds.
  for (let n = 0; n < 9; n++) {
    await sleep(1000);
    if ((await find())?.on === on) return;
  }
  throw new BridgeError('failed', 'YouTube Music did not keep this change.');
}

let volume: number | null = null;
function applyVolume() {
  const p = player();
  if (volume === null || !p?.setVolume) return;
  if (Math.abs(p.getVolume() - volume * 100) >= 1) p.setVolume(Math.round(volume * 100));
  if (volume > 0 && p.isMuted?.()) p.unMute();
}

const currentId = (): string => player()?.getVideoData?.()?.video_id ?? '';
const waiting = (v: HTMLVideoElement) => !v.paused && !v.ended && v.readyState < 3;

/** Seconds without sound before TAORUS says that something is wrong. */
const PATIENCE_MS = 12_000;
let waitingSince = 0;
function stalled(v: HTMLVideoElement): boolean {
  if (!waiting(v)) waitingSince = 0;
  else waitingSince ||= Date.now();
  return waitingSince > 0 && Date.now() - waitingSince > PATIENCE_MS;
}

/**
 * Asks the official player to jump. If YouTube does not send that part of the
 * song, say so and go back to where the music was, so it carries on.
 */
async function seek(to: number): Promise<void> {
  const p = player(), v = video();
  if (!p?.seekTo || !v) throw new BridgeError('notReady', 'Nothing is playing.');
  const id = currentId(), from = v.currentTime, mine = ++lastSeek;
  p.seekTo(to, true);
  for (let i = 0; i < 40; i++) {
    await sleep(200);
    const now = video();
    if (!now || mine !== lastSeek || currentId() !== id || advert()) return;
    if (!now.seeking && now.readyState >= 2) return;
  }
  p.seekTo(from, true);
  throw new BridgeError('failed', 'YouTube Music did not send that part of the song. Signing in usually gives full access.');
}
let lastSeek = 0;

// Songs and videos. YouTube Music gives each its own id. For Premium members a
// queue row can hold both, and the page's own switch chooses between them.
const switcher = () => document.querySelector('ytmusic-av-toggle') as any;
const modeNow = (): MediaMode => (document.querySelector('ytmusic-player')?.getAttribute('playback-mode') === 'OMV_PREFERRED' ? 'video' : 'song');
function modes(): MediaMode[] {
  const s = switcher();
  return s && !s.toggleDisabled && !s.hasAttribute('toggle-disabled') && (s.selectedItemHasVideo || s.hasAttribute('selected-item-has-video')) ? ['song', 'video'] : [];
}
async function setMode(mode: MediaMode) {
  if (modeNow() === mode) return;
  if (!modes().length) throw new BridgeError('unsupported', 'YouTube Music does not offer this switch for this song and account.');
  switcher().querySelector(`.${mode}-button`)?.click();
  await until(() => modeNow() === mode, 5000, 'YouTube Music');
}
/** The recording of a song is a still picture. Everything else is a real video. */
const isFilmed = () => {
  const type = player()?.getPlayerResponse?.()?.videoDetails?.musicVideoType;
  return !!type && type !== 'MUSIC_VIDEO_TYPE_ATV';
};
/** Whether this is what plays, also when the page chose its other form. */
function isCurrent(id: string): boolean {
  if (currentId() === id) return true;
  const q = store()?.getState().queue, row = q?.items?.[q.selectedItemIndex]?.playlistPanelVideoWrapperRenderer;
  if (!row) return false;
  const ids = [row.primaryRenderer, ...(row.counterpart ?? []).map((c: any) => c.counterpartRenderer)].map((r: any) => r?.playlistPanelVideoRenderer?.videoId);
  return ids.includes(id) && ids.includes(currentId());
}

async function setRepeat(want: 'off' | 'all' | 'one') {
  // The queue's own action. The button is only a second way, because its place and label change with layout and language.
  const mode = { off: 'NONE', all: 'ALL', one: 'ONE' }[want];
  if (store()) queueElement().dispatch({ type: 'SET_REPEAT', payload: mode });
  for (let i = 0; i < 20 && store()?.getState().queue.repeatMode !== mode; i++) await sleep(50);
  for (let i = 0; i < 3 && store()?.getState().queue.repeatMode !== mode; i++) {
    if (!press('.repeat', '[aria-label^="Repeat"]')) break;
    await sleep(150);
  }
  if (store()?.getState().queue.repeatMode !== mode) throw new BridgeError('failed', 'YouTube Music did not change the repeat mode.');
}

async function play(item: Item, shuffle: boolean) {
  const token = item.play as { videoId: string | null; playlistId: string | null; params: string | null } | null;
  if (!token) throw new BridgeError('unsupported', 'This cannot be played directly.');
  await until(() => app()?.networkManager, 15_000, 'YouTube Music');
  const params = token.params ?? undefined;
  if (token.videoId) {
    // Without a list, YouTube Music builds a queue of similar songs, as on its own page.
    const playlistId = token.playlistId ?? 'RDAMVM' + token.videoId;
    navigate({ watchEndpoint: { videoId: token.videoId, playlistId, params } });
    await until(() => isCurrent(token.videoId!), 15_000, 'The song');
    // Someone who picks a video wants to see it, and a song stays a song.
    const want: MediaMode = item.kind === 'video' ? 'video' : 'song';
    if (modes().length && modeNow() !== want) await setMode(want).catch(() => {});
  } else {
    const before = currentId();
    navigate({ watchPlaylistEndpoint: { playlistId: token.playlistId, params: shuffle ? 'wAEB8gECKAE%3D' : params } });
    await until(() => currentId() && (currentId() !== before || !video()?.paused), 15_000, 'The list');
  }
  if (video()?.paused) player()?.playVideo?.();
}

async function lyrics(item: Item): Promise<Reply> {
  const next = await fetchPage('/next', { videoId: item.id, isAudioOnly: true });
  const tabs: any[] = find(next, 'watchNextTabbedResultsRenderer')?.tabs ?? [];
  const id = tabs.map((t) => t.tabRenderer?.endpoint?.browseEndpoint?.browseId).find((b?: string) => b?.startsWith('MPLYt'));
  const found = id ? parseLyrics(await fetchPage('/browse', { browseId: id })) : null;
  if (!found) throw new BridgeError('notFound', 'YouTube Music has no lyrics for this song.');
  return { type: 'lyrics', lyrics: found };
}

/**
 * What is in a long video. YouTube Music itself sends neither its chapters nor its whole description. YouTube's
 * own page does, from the same address. It is asked without the account, as anybody who opens that page would.
 * This way is not documented and may change. Then the video is shown without a list.
 */
async function compilation(i: Item): Promise<Reply> {
  if (!/^[\w-]{11}$/.test(i.id)) throw new BridgeError('unsupported', 'Only videos have chapters.');
  const known = await Promise.race([
    fetch('/youtubei/v1/next?prettyPrint=false', {
      method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ videoId: i.id, context: { client: { clientName: 'WEB', clientVersion: '2.20260101.00.00', hl: 'en' } } }),
    }).then((r) => (r.ok ? r.json() : null), () => null),
    sleep(12_000).then(() => null),
  ]);
  if (!known) throw new BridgeError('failed', 'YouTube did not say what is in this video.');
  return { type: 'compilation', compilation: parseCompilation(known, i, await still(i.id)) };
}
/** The largest picture of a video that keeps the video's shape. */
async function still(id: string): Promise<string | null> {
  for (const size of ['maxresdefault', 'hq720']) {
    const url = `https://i.ytimg.com/vi/${id}/${size}.jpg`;
    if (await fetch(url, { method: 'HEAD', credentials: 'omit' }).then((r) => r.ok, () => false)) return url;
  }
  return null;
}

// The queue lives in the page. These are the page's own queue actions, so its
// player, its "next" button and TAORUS always agree on the order.
type Dispatch = { dispatch(action: { type: string; payload?: unknown }): void };
const queueElement = () => {
  const el = document.querySelector('#queue') as unknown as Dispatch | null;
  if (!el || !store()) throw new BridgeError('notReady', 'Play something first.');
  return el;
};
const rowsNow = (): unknown[] => store()?.getState().queue.items ?? [];

async function queueAdd(i: Item, next: boolean) {
  const token = i.play as { videoId: string | null; playlistId: string | null } | null;
  const isTrack = i.kind === 'track' || i.kind === 'video';
  const target = isTrack ? { videoIds: [i.id] } : token?.playlistId ? { playlistId: token.playlistId } : null;
  if (!target) throw new BridgeError('unsupported', 'This cannot be added to the queue.');
  // With nothing loaded there is no queue to add to, so it starts one.
  if (!rowsNow().length || !currentId()) return play(i, false);
  const state = store().getState().queue;
  const answer = await fetchPage('/music/get_queue', {
    ...target, queueContextParams: state.queueContextParams, queueInsertPosition: next ? 'INSERT_AFTER_CURRENT_VIDEO' : 'INSERT_AT_END',
  });
  const items = (answer.queueDatas ?? []).map((d: { content?: unknown }) => d.content).filter(Boolean);
  if (!items.length) throw new BridgeError('failed', 'YouTube Music returned nothing to add.');
  const now = adapter.queue(), before = rowsNow().length;
  queueElement().dispatch({
    type: 'ADD_ITEMS',
    payload: {
      nextQueueItemId: store().getState().queue.nextQueueItemId, index: next && now.index !== null ? now.index + 1 : before,
      items, shuffleEnabled: false, shouldAssignIds: true,
    },
  });
  if (rowsNow().length <= before) throw new BridgeError('failed', 'YouTube Music did not change its queue.');
}

function queueClear() {
  const q = adapter.queue(), keep = q.index === null ? 0 : q.index + 1;
  for (let n = rowsNow().length - 1; n >= keep; n--) queueElement().dispatch({ type: 'REMOVE_ITEM', payload: n });
}

// Changes to the account. Every one follows a press by the listener.

const needAccount = (what: string) => {
  if (config('LOGGED_IN') !== true) throw new BridgeError('signInRequired', `Sign in to YouTube Music to ${what}.`);
};

/** What was saved or unsaved here, which the page's own data does not know yet. */
const changed = new Map<string, boolean>();
const savedNow = (i: Item): Item => {
  const mine = changed.get(i.id), page = store()?.getState().likeStatus?.videos?.[i.id];
  const saved = mine ?? (typeof page === 'string' ? page === 'LIKE' : i.saved);
  return saved === i.saved ? i : { ...i, saved };
};

async function save(i: Item, on: boolean) {
  needAccount('save this');
  const target = i.save as { videoId?: string; playlistId?: string; channelId?: string } | null;
  if (!target) throw new BridgeError('unsupported', 'YouTube Music cannot save this.');
  if (target.channelId) await fetchPage(on ? '/subscription/subscribe' : '/subscription/unsubscribe', { channelIds: [target.channelId] });
  else await fetchPage(on ? '/like/like' : '/like/removelike', { target });
  changed.set(i.id, on);
}

const listId = (p: Item) => ((p.play as { playlistId?: string } | null)?.playlistId ?? p.id).replace(/^VL/, '');

async function edit(p: Item, actions: Record<string, unknown>[]) {
  needAccount('change playlists');
  const answer = await fetchPage('/browse/edit_playlist', { playlistId: listId(p), actions });
  if (answer.status && answer.status !== 'STATUS_SUCCEEDED') throw new BridgeError('failed', 'YouTube Music did not change the playlist.');
}

async function trackIds(i: Item): Promise<string[]> {
  if (i.kind === 'track' || i.kind === 'video') return [i.id];
  throw new BridgeError('unsupported', 'Only songs and lists can be added to a playlist.');
}

async function ownPlaylists(): Promise<Page> {
  needAccount('see your playlists');
  const found = parseTargets(await fetchPage('/playlist/get_add_to_playlist', { videoIds: [currentId() || 'JhulBGMA7G4'], excludeWatchLater: true }));
  const lists = found.length ? found
    : parsePage(await fetchPage('/browse', { browseId: 'FEmusic_liked_playlists' })).sections.flatMap((s) => s.items).filter((i) => i.editable);
  return { album: null, header: null, banner: null, description: '', facts: [], filters: [], more: null, message: null, sections: [{ title: '', layout: 'list', items: lists, all: null }] };
}

async function create(title: string, description: string, first: Item | null): Promise<Reply> {
  needAccount('create a playlist');
  const source = first && !['track', 'video'].includes(first.kind) ? { sourcePlaylistId: listId(first) } : {};
  const videoIds = first && !('sourcePlaylistId' in source) ? await trackIds(first) : undefined;
  const answer = await fetchPage('/playlist/create', { title, description, privacyStatus: 'PRIVATE', ...source, ...(videoIds ? { videoIds } : {}) });
  const id: string | undefined = answer.playlistId;
  if (!id) throw new BridgeError('failed', 'YouTube Music did not create the playlist.');
  return {
    type: 'created',
    item: item({ id: 'VL' + id, kind: 'playlist', title, subtitle: 'Playlist', editable: true, open: { browseId: 'VL' + id, params: null }, play: { videoId: null, playlistId: id, params: null } }),
  };
}

const LIBRARY: Record<LibrarySection, string> = {
  playlists: 'FEmusic_liked_playlists', tracks: 'VLLM', albums: 'FEmusic_liked_albums', artists: 'FEmusic_library_corpus_artists',
  recent: 'FEmusic_history', videos: 'VLLM', mixes: 'FEmusic_liked_playlists',
};

// Audio quality. The web player keeps one preference, which only matters with
// Premium: YouTube decides what an account may have.
const QUALITIES = [{ value: 'AUDIO_QUALITY_MEDIUM', label: 'Normal' }, { value: 'AUDIO_QUALITY_HIGH', label: 'High' }];
const premium = () => config('IS_SUBSCRIBER') === true;
let measured = '', measuredFor = '', measuredAt = 0;
function streamNow(): string | null {
  const id = currentId();
  if (id === measuredFor && measured && Date.now() - measuredAt < 10_000) return measured;
  try {
    const p = player();
    measured = streamLabel(p.getStatsForNerds().codecs ?? '', p.getPlayerResponse().streamingData?.adaptiveFormats ?? []) ?? '';
    measuredFor = id;
    measuredAt = Date.now();
  } catch { measured = ''; }
  return measured || null;
}

const page = async (path: string, body: Record<string, unknown>): Promise<Reply> => ({
  type: 'page', page: parsePage(await fetchPage(path, body)),
});

let queueSource: unknown, queueSelected = -1, queueView: Queue = { items: [], index: null };

const adapter: Adapter = {
  async handle(r) {
    switch (r.op) {
      case 'play':
        after.hold(false);
        if (!video()?.currentSrc) throw new BridgeError('notReady', 'Choose something to play first.');
        player()?.playVideo?.();
        return DONE;
      case 'pause': after.hold(true); player()?.pauseVideo?.(); return DONE;
      case 'next': if (!press('.next-button')) player()?.nextVideo?.(); return DONE;
      case 'previous': if (!press('.previous-button')) player()?.previousVideo?.(); return DONE;
      case 'seek': await seek(r.seconds); return DONE;
      case 'setVolume': volume = r.volume; applyVolume(); return DONE;
      case 'setShuffle':
        if (store()?.getState().queue.shuffleEnabled !== r.on && !press('.shuffle', '[aria-label*="huffle"]')) {
          throw new BridgeError('failed', 'YouTube Music did not offer shuffle.');
        }
        return DONE;
      case 'setRepeat': await setRepeat(r.mode); return DONE;
      case 'playItem': await play(r.item, r.shuffle); return DONE;
      case 'queueJump': queueElement().dispatch({ type: 'SET_INDEX', payload: r.index }); return DONE;
      case 'queueAdd': await queueAdd(r.item, r.next); return DONE;
      case 'queueRemove':
        guard(this.queue().items, r.index, r.id);
        if (this.queue().index === r.index) throw new BridgeError('unsupported', 'This song is playing. Skip it instead.');
        queueElement().dispatch({ type: 'REMOVE_ITEM', payload: r.index });
        return DONE;
      case 'queueMove':
        guard(this.queue().items, r.from, r.id);
        queueElement().dispatch({ type: 'MOVE_ITEM', payload: { fromIndex: r.from, toIndex: r.to } });
        return DONE;
      case 'queueClear': queueClear(); return DONE;
      case 'radio':
        if (r.item.kind !== 'track' && r.item.kind !== 'video') throw new BridgeError('unsupported', 'Radio starts from a song.');
        await play({ ...r.item, play: { videoId: r.item.id, playlistId: 'RDAMVM' + r.item.id, params: null } }, false);
        return DONE;
      case 'save': await save(r.item, r.on); return DONE;
      case 'editablePlaylists': return { type: 'page', page: await ownPlaylists() };
      case 'createPlaylist': return create(r.title.trim(), r.description, r.item);
      case 'editPlaylist':
        await edit(r.playlist, [{ action: 'ACTION_SET_PLAYLIST_NAME', playlistName: r.title.trim() }, { action: 'ACTION_SET_PLAYLIST_DESCRIPTION', playlistDescription: r.description }]);
        return DONE;
      case 'deletePlaylist': needAccount('change playlists'); await fetchPage('/playlist/delete', { playlistId: listId(r.playlist) }); return DONE;
      case 'playlistAdd':
        await edit(r.playlist, r.item.kind === 'track' || r.item.kind === 'video'
          ? [{ action: 'ACTION_ADD_VIDEO', addedVideoId: r.item.id, dedupeOption: 'DEDUPE_OPTION_SKIP' }]
          : [{ action: 'ACTION_ADD_PLAYLIST', addedFullListId: listId(r.item) }]);
        return DONE;
      case 'playlistRemove':
        if (!r.item.entry) throw new BridgeError('failed', 'Open the playlist again, then remove the song.');
        await edit(r.playlist, [{ action: 'ACTION_REMOVE_VIDEO', setVideoId: r.item.entry, removedVideoId: r.item.id }]);
        return DONE;
      case 'playlistMove':
        if (!r.item.entry || (r.before && !r.before.entry)) throw new BridgeError('failed', 'Open the playlist again, then move the song.');
        await edit(r.playlist, [{ action: 'ACTION_MOVE_VIDEO_BEFORE', setVideoId: r.item.entry, ...(r.before ? { movedSetVideoIdSuccessor: r.before.entry } : {}) }]);
        return DONE;
      case 'setQuality':
        if (!QUALITIES.some((o) => o.value === r.value)) throw new BridgeError('unsupported', 'YouTube Music has no such quality.');
        (window as any).ytcfg?.set?.('AUDIO_QUALITY', r.value);
        return DONE;
      case 'preferences': return { type: 'preferences', groups: (await preferences()).groups };
      case 'setPreference': await setPreference(r.id, r.on); return DONE;
      case 'setMode': await setMode(r.mode); return DONE;
      case 'covers': return { type: 'covers', images: [] }; // YouTube Music draws these itself.
      case 'stage': return DONE; // Handled before it gets here.
      case 'inspect': return {
        type: 'report',
        lines: [
          `kind: ${player()?.getPlayerResponse?.()?.videoDetails?.musicVideoType}, picture: ${video()?.videoWidth}x${video()?.videoHeight}, mode: ${modeNow()}, can switch: ${modes().length > 0}, switch: ${[...(switcher()?.attributes ?? [])].map((a: Attr) => a.name).filter((n) => n !== 'class').join(' ')}`,
          `signed in: ${config('LOGGED_IN')}, premium: ${premium()}`, `audio quality preference: ${config('AUDIO_QUALITY')}, playing: ${streamNow()}`,
          `data client: ${!!app()?.networkManager}, queue: ${!!store()}, queue rows: ${rowsNow().length}`,
          `saved states known to the page: ${Object.keys(store()?.getState().likeStatus?.videos ?? {}).length}`,
        ],
      };
      case 'home': return page('/browse', { browseId: 'FEmusic_home' });
      case 'explore': return page('/browse', { browseId: 'FEmusic_explore' });
      case 'library': {
        needAccount('see your library');
        const reply = await page('/browse', { browseId: LIBRARY[r.section] });
        // Liked songs are a playlist too. Here they are simply the track list.
        if (reply.type === 'page') {
          reply.page.header = null;
          if (r.section === 'tracks') reply.page.sections.flatMap((s) => s.items).forEach((i) => { i.saved = true; });
        }
        return reply;
      }
      case 'search': {
        const params = (r.filter as { params?: string } | null)?.params;
        return page('/search', params ? { query: r.query, params } : { query: r.query });
      }
      case 'suggest': return { type: 'suggestions', suggestions: parseSuggestions(await fetchPage('/music/get_search_suggestions', { input: r.query })) };
      case 'forgetSearch': needAccount('change your search history'); await fetchPage('/feedback', { feedbackTokens: [r.token] }); return DONE;
      case 'open': {
        const open = r.item.open as { browseId: string; params: string | null } | null;
        const browseId = open?.browseId ?? r.item.id;
        if (!browseId) throw new BridgeError('unsupported', 'This has no page.');
        const reply = await page('/browse', open?.params ? { browseId, params: open.params } : { browseId });
        if (reply.type === 'page' && reply.page.header) {
          reply.page.header.id = browseId;
          reply.page.header.kind = r.item.kind === 'other' ? reply.page.header.kind : r.item.kind;
          reply.page.header.open = r.item.open;
        }
        return reply;
      }
      case 'more': return page('/browse', { continuation: r.token });
      case 'lyrics': return lyrics(r.item);
      case 'compilation': return compilation(r.item);
      case 'credits': {
        const credits = parseCredits(await fetchPage('/browse', { browseId: 'MPTC' + r.item.id }));
        if (!credits.length) throw new BridgeError('notFound', 'YouTube Music lists no credits for this song.');
        return { type: 'credits', credits };
      }
    }
  },

  picture() {
    const v = video(), box = player(), ad = advert();
    return v && box && v.videoWidth > 0 && (ad || (isFilmed() && !(modes().length && modeNow() === 'song'))) ? { box, keep: 'video, .video-ads, .video-ads *, .ytp-ad-module, .ytp-ad-module *', advert: ad } : null;
  },

  status() {
    const signedIn = config('LOGGED_IN');
    return { account: signedIn === undefined ? 'unknown' : signedIn ? 'signedIn' : 'signedOut', attention: null };
  },

  playback(): Playback {
    const v = video(), state = store()?.getState(), queue = this.queue();
    const isAdvert = advert(), id = currentId();
    if (v && after.tick(isAdvert, v.paused, v.currentTime, performance.now())) player()?.playVideo?.();
    // The queue knows more than the player: album, every artist, square artwork.
    const row = queue.index === null ? null : queue.items[queue.index];
    const loaded = !!v?.currentSrc && !!id;
    const status = !loaded ? 'idle' : v!.ended ? 'ended' : v!.paused ? 'paused' : waiting(v!) ? 'buffering' : 'playing';
    const mode = state?.queue.repeatMode;
    const stuck = loaded && stalled(v!);
    const failure = document.querySelector('ytmusic-player[player-unavailable], #movie_player .ytp-error-content');
    return {
      status, item: loaded && row ? savedNow(row) : null,
      position: loaded ? Math.round(v!.currentTime * 10) / 10 : 0,
      duration: loaded ? (Number.isFinite(v!.duration) ? Math.round(v!.duration * 10) / 10 : (row?.duration ?? 0)) : 0,
      volume: volume ?? (player()?.getVolume?.() ?? 100) / 100,
      shuffle: state ? !!state.queue.shuffleEnabled : null,
      repeat: mode === 'ALL' ? 'all' : mode === 'ONE' ? 'one' : state ? 'off' : null,
      advert: isAdvert, preview: false, picture: loaded && !!this.picture(), modes: loaded ? modes() : [], mode: loaded && modes().length ? modeNow() : null,
      quality: loaded && !isAdvert ? [this.picture() ? `${v!.videoHeight}p` : null, streamNow()].filter(Boolean).join(', ') || null : null,
      qualities: premium() ? QUALITIES : [], qualityChoice: premium() ? (config('AUDIO_QUALITY') ?? null) : null,
      // The player says it in the page's language, and TAORUS speaks English.
      error: failure ? (/^en/.test(document.documentElement.lang) && text(failure.textContent ?? '').trim().slice(0, 200)) || 'YouTube Music cannot play this right now.'
        : stuck ? 'YouTube Music stopped sending this song' : null,
    };
  },

  queue(): Queue {
    const q = store()?.getState()?.queue;
    if (!q) return queueView;
    if (q.items === queueSource && q.selectedItemIndex === queueSelected) return queueView;
    queueSource = q.items;
    queueSelected = q.selectedItemIndex;
    const rows = (q.items ?? []).slice(0, 500).map(parseQueueRow);
    const items = rows.flatMap((r: ReturnType<typeof parseQueueRow>) => (r ? [r.item] : []));
    const marked = rows.findIndex((r: ReturnType<typeof parseQueueRow>) => r?.selected);
    const index = marked >= 0 ? marked : (q.selectedItemIndex ?? -1);
    queueView = { items, index: index >= 0 && index < items.length ? index : null };
    return queueView;
  },
};

if (window.top === window && location.hostname === 'music.youtube.com') {
  // The page resets the volume when a new song loads.
  addEventListener('loadedmetadata', applyVolume, true);
  addEventListener('playing', applyVolume, true);
  // As soon as the page has its settings, so that its own requests are in English too.
  void until(() => config('HL'), 30_000, 'YouTube Music').then(english, () => {});
  start(adapter);
}
