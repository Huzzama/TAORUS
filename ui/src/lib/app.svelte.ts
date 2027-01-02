// View state for every profile. Profiles read from here and call these
// actions. They never talk to the core or to a provider themselves.
import type {
  AppState, Capability, Compilation, Credit, Feature, Filter, Gesture, Item, LibrarySection, Lyrics, MediaMode, Page, Playback, ProviderError, ProviderId, ProviderState, Queue, Repeat, Request, Settings, SuggestedSearch, Suggestions,
} from '../../../shared';
import { asError, connect, type Change, type Backend, type Spot, type Question } from './backend';
import type { PhotoQuestion, WebPhoto } from '../media/photos';
import type { Piece } from '../media/story';
import { Covers } from './covers.svelte';
import { openLyrics } from './lrclib';
import { Sources } from './sources';
import { Requests, type Priority } from './requests';
import { firstWords, isTimed } from './words';
import { isTrack } from './format';
import { mayBeVirtual, partIs, pageOf, partAt, partOf, partsOf } from './virtual';

export type Route =
  | { view: 'home' | 'explore' }
  | { view: 'library'; section: LibrarySection }
  | { view: 'search'; query: string; filter: Filter | null }
  | { view: 'open'; item: Item };

export type Loadable<T> = { status: 'loading' } | { status: 'ready'; value: T } | { status: 'error'; error: ProviderError };
export type Panel = 'queue' | 'lyrics' | 'credits';
/** Where a menu was opened, which decides what it can offer. */
export type MenuPlace = { item: Item; x: number; y: number; playlist?: Item | null; index?: number; inQueue?: boolean };
export type Dialog = { kind: 'addTo' | 'create'; item: Item | null } | { kind: 'edit' | 'delete'; item: Item };

/** Until then a page is shown as it is. Until then again it is shown at once and renewed behind the scenes. */
/** How long a service may still report the place from before a jump. */
const SEEK_MS = 2500;
const KEEP_MS = 5 * 60_000, STALE_MS = 3 * 24 * 60 * 60_000, MOST_PAGES = 40;
/** The first page of each service is kept on this computer, so that a start does not begin with an empty window. */
const homeOf = (p: ProviderId) => `taorus.home.${p}`;
const routeKey = (p: ProviderId, r: Route) =>
  `${p}|${r.view}|${r.view === 'search' ? r.query + JSON.stringify(r.filter?.token ?? null) : r.view === 'open' ? r.item.id + JSON.stringify(r.item.open) : r.view === 'library' ? r.section : ''}`;
const savedKey = (i: Item) => `${i.kind}:${i.id}`;

class App {
  #backend!: Backend;
  #cache = new Map<string, { at: number; page: Page }>();
  get pagesKept() { return this.#cache.size; }
  #heardAt = 0;
  #lastVolume = 0.8;
  #plays = 0;

  ready = $state(false);
  /** Colours that are being picked and not saved yet. */
  trying = $state.raw<{ background: string; accent: string } | null>(null);
  fatal = $state<string | null>(null);
  core = $state.raw<AppState>(null!);
  playback = $state.raw<Playback>(null!);
  queue = $state.raw<Queue>({ items: [], index: null });
  /** Moves smoothly between the player's reports. */
  position = $state(0);
  /** Where somebody holds the progress bar. The music goes on meanwhile, and the song only moves when they let go. */
  held = $state<number | null>(null);
  /** What a progress bar and a clock show. */
  shown = $derived(this.held ?? this.position);
  /** Where the music was sent. Reports from before it got there would throw the bar back for a moment. */
  #sent: { to: number; from: number; id: string | null; when: number } | null = null;
  /** Grows when the song that plays begins again, by repeating or by going back. Its id stays the same, so only this tells. */
  round = $state(0);

  history = $state.raw<Route[]>([{ view: 'home' }]);
  at = $state(0);
  page = $state.raw<Loadable<Page>>({ status: 'loading' });
  loadingMore = $state(false);

  nowPlaying = $state(false);
  panel = $state<Panel>('queue');
  menu = $state(false);
  itemMenu = $state.raw<MenuPlace | null>(null);
  dialog = $state.raw<Dialog | null>(null);
  /** What was saved here, until the provider's own data catches up. */
  #saved = $state.raw(new Map<string, boolean>());
  notice = $state<string | null>(null);
  /** The item someone just asked to play, until the player confirms it. */
  pending = $state.raw<Item | null>(null);

  /** A search menu is open, so nothing may lie over it. */
  searching = $state(false);
  fullscreen = $state(false);
  cover = (url: string) => this.#backend.cover(url);
  sources = new Sources((url) => this.#backend.facts(url));
  facts = async (url: string, priority?: Priority, signal?: AbortSignal) => JSON.parse(await this.sources.ask(url, priority, signal));
  /** The same, as it was sent. */
  text = (url: string, priority?: Priority, signal?: AbortSignal) => this.sources.ask(url, priority, signal);
  /** The writer waits its turn in the same line as the databases, is asked once for each question, and is dropped with its album. */
  research = async (q: Question, signal?: AbortSignal): Promise<Piece[]> =>
    JSON.parse(await this.sources.ask(`research://writer/${encodeURIComponent([q.subject, q.artist, q.album, q.song].join('|'))}`, 2, signal, async () => JSON.stringify(await this.#backend.research(q))));
  photos = async (q: PhotoQuestion, signal?: AbortSignal): Promise<WebPhoto[]> =>
    JSON.parse(await this.sources.ask(`research://writer/photos/${encodeURIComponent([q.artist, q.title].join('|'))}`, 2, signal, async () => JSON.stringify(await this.#backend.photos(q))));
  photograph = (url: string) => this.#backend.photograph(url);
  get keys() { return this.#backend.keys; }
  forgetFacts = () => void this.#backend.forgetFacts().catch(() => {});
  openPage = (url: string) => { void this.#backend.openPage(url).catch(() => {}); };
  get measure() { return this.#backend.measure; }
  switching = $state(false);
  /** Someone moved the mouse a moment ago. */
  awake = $state(true);

  /** Covers for playlists that have none. */
  covers = new Covers(async (item) => {
    const r = await this.#ask({ op: 'covers', item });
    return r.type === 'covers' ? r.images : [];
  });
  /** YouTube Music draws these itself. On TIDAL an app has to. */
  collages = (i: Item) => i.kind === 'playlist' && this.core.active === 'tidal';
  /** A picture for a blurred background. */
  backdrop = (i: Item): string | null => i.artwork ?? (this.collages(i) ? (this.covers.of(i)[0] ?? null) : null);

  route = $derived(this.history[this.at]);
  provider: ProviderState = $derived(this.core.providers.find((p) => p.info.id === this.core.active)!);
  settings: Settings = $derived(this.core.settings);
  current: Item | null = $derived(this.pending ?? this.playback?.item ?? null);
  playing = $derived(this.playback?.status === 'playing' || this.playback?.status === 'buffering');
  /** What is on is a music video, whether or not its picture has arrived. */
  video = $derived(this.pending ? this.pending.kind === 'video' : !!this.playback && (this.playback.picture || (this.playback.item?.kind === 'video' && this.playback.mode !== 'song')));
  /** What the service said about the long video that plays, for its virtual album. */
  virtual = $state.raw<{ video: Item; about: Compilation; parts: Item[] } | null>(null);
  /** Which of its parts is on, or null. */
  part: Item | null = $derived(this.virtual && !this.pending ? (this.virtual.parts[partAt(this.virtual.about, this.position)] ?? null) : null);
  /** Whether this row is what plays. A service may give the same song of an album another number in its queue. */
  isNow = (i: Item): boolean => {
    const c = this.current;
    if (!c || !i.id) return false;
    if (partOf(i)) return this.part?.id === i.id;
    return i.id === c.id || (isTrack(i) && !!i.album?.id && i.album.id === c.album?.id && i.title === c.title && Math.abs((i.duration ?? 0) - (c.duration ?? 0)) <= 2);
  };
  busy = $derived(!!this.pending || this.playback?.status === 'buffering');

  async start() {
    try {
      this.#backend = await connect();
      await this.#backend.listen({
        state: (s) => this.#setState(s),
        playback: (p) => this.#setPlayback(p),
        queue: (q) => { this.queue = q; },
        gesture: (g) => this.#gesture(g),
      });
      const s = await this.#backend.getState();
      this.core = s;
      this.#setPlayback(s.playback);
      this.queue = s.queue;
      this.ready = true;
      if (this.provider.account === 'signedOut') localStorage.removeItem(homeOf(s.active));
      if (this.provider.account === 'signedIn' && this.provider.connection === 'ready') void this.listPlaylists();
      if (s.settings.acceptedNotice) void this.load();
    } catch (e) {
      this.fatal = asError(e).message;
    }
    setInterval(() => this.#advance(), 250);
  }

  #setState(s: AppState) {
    const before = this.core && this.provider;
    this.core = s;
    this.#setPlayback(s.playback);
    this.queue = s.queue;
    const now = this.provider;
    // Load again when a page wakes up, or when signing in changes what it shows.
    const woke = before?.connection !== 'ready' && now.connection === 'ready';
    const cleared = !!before?.attention && !now.attention;
    const signed = before?.info.id === now.info.id && before.account !== now.account && now.account !== 'unknown';
    // The first word about the account after a start is no change of account.
    const learned = signed && before.account === 'unknown';
    if (signed && !learned) this.#cache.clear();
    // Nothing of an account stays behind once it is gone.
    if (now.account === 'signedOut' && before?.account !== 'signedOut') localStorage.removeItem(homeOf(now.info.id));
    if (before?.info.id !== now.info.id || now.account === 'signedOut') this.playlists = [];
    if (now.account === 'signedIn' && now.connection === 'ready' && (before?.info.id !== now.info.id || signed || woke || this.#listed !== now.info.id)) void this.listPlaylists();
    if (woke || cleared || (signed && !learned)) void this.load();
    else if (learned) void this.load(false, true);
  }

  #setPlayback(p: Playback) {
    const old = this.#late(p), again = !old && !!p.item && !p.advert && p.item.id === this.#heard && this.position - p.position > 5 && p.position < 4;
    this.playback = old ? { ...p, position: this.position } : p;
    if (!old) this.position = p.position;
    this.#heardAt = performance.now();
    if (again) this.round++;
    // Another song, or the same one from its beginning: what was held belongs to the one before.
    if (again || p.item?.id !== this.#heard) this.held = null;
    if (this.pending && p.item && p.status === 'playing' && !p.advert) this.pending = null;
    if (p.item?.id !== this.#heard) { this.#heard = p.item?.id ?? null; void this.#unfold(p.item); }
    // A part of a video that had to be started first. The jump waits until there is something to jump in.
    if (this.#start && p.item?.id === this.#start.id && p.status === 'playing' && !p.advert && p.duration > this.#start.at) { const { at } = this.#start; this.#start = null; if (Math.abs(p.position - at) > 2) this.seek(at); }
  }

  /** A report about a place that the music has already been sent away from. After a while the service is believed, whatever it says. */
  #late(p: Playback) {
    const s = this.#sent;
    if (!s) return false;
    // Sent close to its end, a song that repeats may already have begun again.
    const since = (performance.now() - s.when) / 1000, again = p.duration > 0 && s.to + since > p.duration - 1 && p.position < 4 && s.from > 8;
    if (!again && since * 1000 < SEEK_MS && p.item?.id === s.id && Math.abs(p.position - s.to) > 2) return true;
    this.#sent = null;
    return false;
  }

  #heard: string | null = null;
  #start: { id: string; at: number } | null = null;
  #compilations = new Map<string, Promise<Compilation>>();
  /** What is in a long video. Asked once for each. */
  compilation(i: Item): Promise<Compilation> {
    const key = `${this.core.active}:${i.id}`, known = this.#compilations.get(key);
    if (known) return known;
    const asked = this.#ask({ op: 'compilation', item: i }, 2).then((r) => { if (r.type !== 'compilation') throw 'The provider sent something unexpected.'; return r.compilation; });
    this.#compilations.set(key, asked);
    asked.catch(() => this.#compilations.delete(key));
    if (this.#compilations.size > 20) this.#compilations.delete(this.#compilations.keys().next().value!);
    return asked;
  }
  /** Looks at the parts of a long video as soon as it plays. Without them it simply plays. */
  async #unfold(i: Item | null) {
    this.virtual = null;
    if (!mayBeVirtual(i) || !this.offers('chapters')) return;
    try { const about = await this.compilation(i); if (this.#heard === i.id) this.virtual = { video: i, about, parts: partsOf(about, i) }; } catch { /* it plays without a list */ }
  }
  /** One video plays from its beginning to its end, so its virtual album cannot be shuffled. */
  shuffles = (i: Item) => !partOf(i);
  /** This has a page of its own: a virtual album. */
  opens = (i: Item | null): i is Item => mayBeVirtual(i) && this.offers('chapters');

  #advance() {
    if (this.playback?.status !== 'playing') return;
    const ahead = Math.min(1.5, (performance.now() - this.#heardAt) / 1000);
    this.position = Math.min(this.playback.duration || Infinity, this.playback.position + ahead);
  }

  can(feature: Feature): Capability {
    return this.provider.info.capabilities[feature] ?? { status: 'unavailable', reason: 'Not built yet.' };
  }
  offers = (feature: Feature) => this.can(feature).status !== 'unavailable';

  requests = new Requests((provider, request) => this.#backend.request(provider, request));
  #ask(request: Request, priority?: Priority, fresh = false, signal?: AbortSignal) {
    return this.requests.ask(this.core.active, request, priority, fresh, signal);
  }

  /** Sends a control and shows a message if it fails. */
  async #do(request: Request, matters = () => true): Promise<boolean> {
    try {
      await this.#ask(request);
      return true;
    } catch (e) {
      if (matters()) this.say(asError(e).message);
      return false;
    }
  }

  #noticeTimer = 0;
  say(message: string) {
    this.notice = message;
    clearTimeout(this.#noticeTimer);
    this.#noticeTimer = window.setTimeout(() => { this.notice = null; }, 6000);
  }

  // Browsing

  #store(key: string, page: Page) {
    this.#cache.delete(key);
    this.#cache.set(key, { at: Date.now(), page });
    if (this.#cache.size > MOST_PAGES) this.#cache.delete(this.#cache.keys().next().value!);
    const p = this.core.active;
    if (key === routeKey(p, { view: 'home' })) try { localStorage.setItem(homeOf(p), JSON.stringify({ at: Date.now(), page })); } catch { /* It only starts empty. */ }
  }
  #saves(provider: ProviderId, key: string) {
    if (!this.#cache.has(key) && key === routeKey(provider, { view: 'home' })) {
      try { const kept = JSON.parse(localStorage.getItem(homeOf(provider)) ?? 'null'); if (Array.isArray(kept?.page?.sections)) this.#cache.set(key, kept); } catch { /* the same */ }
    }
    return this.#cache.get(key);
  }
  /** Ends when another page is opened, so that the one that was left holds nothing up. */
  #reading = { key: '', by: new AbortController() };
  /** `force` asks again and shows that it does. */
  async load(force = false, quiet = false) {
    const provider = this.core.active, route = this.route, key = routeKey(provider, route);
    if (this.#reading.key !== key) { this.#reading.by.abort(); this.#reading = { key, by: new AbortController() }; }
    const signal = this.#reading.by.signal, saved = this.#saves(provider, key), age = saved ? Date.now() - saved.at : Infinity;
    // A longer list that somebody has opened further is not cut short by a silent renewal.
    if (saved && !force && age < STALE_MS) {
      if (!quiet || this.page.status !== 'ready') this.page = { status: 'ready', value: saved.page };
      if (!quiet && age < KEEP_MS) return;
      quiet = true;
    }
    if (!quiet || this.page.status !== 'ready') this.page = { status: 'loading' };
    const shown = this.page;
    if (this.provider.connection !== 'ready') return; // Loads when the page wakes up.
    const request: Request =
      // An empty search is the place to browse from.
      route.view === 'search' && !route.query ? { op: 'explore' }
      : route.view === 'search' ? { op: 'search', query: route.query, filter: route.filter?.token ?? null }
      : route.view === 'open' ? { op: 'open', item: route.item }
      : route.view === 'library' ? { op: 'library', section: route.section }
      : { op: route.view };
    let next: Loadable<Page>;
    try {
      const video = route.view === 'open' && isTrack(route.item) ? route.item : null;
      const reply = video ? { type: 'page' as const, page: pageOf(await this.compilation(video), video) } : await this.#ask(request, undefined, force, signal);
      if (reply.type !== 'page') throw 'The provider sent something unexpected.';
      // An empty page may only mean that the service was not ready, so it is asked for again the next time.
      if (reply.page.header || reply.page.sections.length) this.#store(key, reply.page);
      const head = reply.page.header;
      if (head && this.collages(head)) this.covers.learn(head, reply.page.sections.flatMap((s) => s.items));
      next = { status: 'ready', value: reply.page };
    } catch (e) {
      next = { status: 'error', error: asError(e) };
    }
    // Only the page still on screen may be replaced, and a silent renewal gives way to whatever happened meanwhile.
    if (this.core.active !== provider || routeKey(provider, this.route) !== key) return;
    if (quiet && shown.status === 'ready' && (this.page !== shown || next.status === 'error')) return;
    this.page = next;
  }

  go(route: Route) {
    this.nowPlaying = false;
    if (routeKey(this.core.active, route) === routeKey(this.core.active, this.route)) return void this.load(this.page.status === 'error');
    this.history = [...this.history.slice(0, this.at + 1), route].slice(-50);
    this.at = this.history.length - 1;
    void this.load();
  }
  step(by: 1 | -1) {
    const to = this.at + by;
    if (to < 0 || to >= this.history.length) return;
    this.at = to;
    void this.load();
  }
  search(query: string, filter: Filter | null = null) {
    if (query.trim()) this.go({ view: 'search', query: query.trim(), filter });
  }
  #typing = new AbortController();
  async suggest(query: string): Promise<Suggestions> {
    this.#typing.abort();
    this.#typing = new AbortController();
    const r = await this.#ask({ op: 'suggest', query }, undefined, false, this.#typing.signal);
    if (r.type !== 'suggestions') throw 'The provider sent something unexpected.';
    return r.suggestions;
  }
  forgetSearch = (s: SuggestedSearch) => this.#do({ op: 'forgetSearch', token: s.forget });
  useFilter(filter: Filter) {
    if (this.route.view === 'search') return this.search(this.route.query, filter.selected ? null : filter);
    this.go({ view: 'open', item: this.#blank(filter.label, filter.token) });
  }
  openLink(link: { name: string; id: string | null }, kind: Item['kind']) {
    if (link.id) this.go({ view: 'open', item: { ...this.#blank(link.name, null), id: link.id, kind } });
  }
  #blank(title: string, open: Item['open']): Item {
    return { id: '', kind: 'other', title, subtitle: '', artists: [], album: null, artwork: null, motion: null, duration: null, explicit: false, quality: null, plays: null, tint: null, play: null, open, saved: null, save: null, entry: null, editable: false };
  }

  async more() {
    const shown = this.page;
    if (this.loadingMore || shown.status !== 'ready' || !shown.value.more) return;
    this.loadingMore = true;
    const key = routeKey(this.core.active, this.route);
    try {
      const reply = await this.#ask({ op: 'more', token: shown.value.more });
      if (reply.type === 'page' && this.page === shown) {
        const [first, ...rest] = reply.page.sections;
        const sections = [...shown.value.sections], last = sections.at(-1);
        // The rest of a long track list continues the list already on screen.
        if (first && !first.title && last?.layout === 'list') sections[sections.length - 1] = { ...last, items: [...last.items, ...first.items] };
        else if (first) sections.push(first);
        const page = { ...shown.value, sections: [...sections, ...rest], more: reply.page.more };
        this.page = { status: 'ready', value: page };
        this.#store(key, page);
      }
    } catch (e) {
      this.say(asError(e).message);
    }
    this.loadingMore = false;
  }

  // Playback

  activate(item: Item) {
    if (item.kind === 'track' || item.kind === 'video') void this.play(item);
    else this.go({ view: 'open', item });
  }
  async play(item: Item, shuffle = false) {
    if (!item.play) return this.say('This cannot be played directly.');
    const part = partOf(item);
    if (part) {
      // The video plays already, so this is only a jump in it.
      if (part.video.id === this.playback.item?.id && !this.pending) { if (partIs(item)) this.seek(part.start); if (!this.playing) this.toggle(); return; }
      this.#start = part.start > 0 ? { id: part.video.id, at: part.start } : null;
      item = part.video;
    } else this.#start = null;
    this.pending = item;
    const turn = ++this.#plays;
    // A video is something to look at, so it opens where it can be seen.
    if (item.kind === 'video' && !part) this.nowPlaying = true;
    // Whoever has picked another song since does not want to hear about this one.
    if (!(await this.#do({ op: 'playItem', item, shuffle }, () => turn === this.#plays))) { if (this.pending === item) this.pending = null; return; }
    // An advert or a slow start should not leave the wrong title up for long.
    setTimeout(() => { if (this.pending === item) this.pending = null; }, 4000);
  }
  toggle() {
    if (!this.playback.item && !this.playing) return;
    void this.#do({ op: this.playing ? 'pause' : 'play' });
  }
  next = () => void this.#do({ op: 'next' });
  previous = () => void this.#do({ op: 'previous' });
  seek(seconds: number) {
    const from = this.position;
    this.position = seconds;
    this.playback = { ...this.playback, position: seconds };
    this.#heardAt = performance.now();
    this.#sent = { to: seconds, from, id: this.playback.item?.id ?? null, when: performance.now() };
    void this.#do({ op: 'seek', seconds });
  }
  setVolume(volume: number) {
    if (volume > 0) this.#lastVolume = volume;
    this.playback = { ...this.playback, volume };
    void this.#do({ op: 'setVolume', volume });
  }
  mute = () => this.setVolume(this.playback.volume > 0 ? 0 : this.#lastVolume);
  shuffle = () => void this.#do({ op: 'setShuffle', on: !this.playback.shuffle });
  repeat() {
    const next: Record<Repeat, Repeat> = { off: 'all', all: 'one', one: 'off' };
    void this.#do({ op: 'setRepeat', mode: next[this.playback.repeat ?? 'off'] });
  }
  async setMode(mode: MediaMode) {
    this.switching = true;
    await this.#do({ op: 'setMode', mode });
    this.switching = false;
  }

  // The moving picture

  #spot: Spot | null = null;
  #placing = false;
  #owner: object | null = null;
  /** Only the latest place counts, and calls never overtake each other. */
  async placeVideo(owner: object, spot: Spot | null) {
    // A view that is going away must not take the picture from the one that replaced it.
    if (!spot && this.#owner !== owner) return;
    this.#owner = spot ? owner : null;
    this.#spot = spot;
    if (this.#placing) return;
    this.#placing = true;
    for (let now: Spot | null | undefined; now !== this.#spot;) {
      now = this.#spot;
      await this.#backend.placeVideo(now).catch(() => {}); // The poster stays, and the player says what is wrong.
    }
    this.#placing = false;
  }
  setFullscreen(on: boolean) {
    if (this.fullscreen === on) return;
    this.fullscreen = on;
    void this.#backend.fullscreen(on).catch((e) => { this.fullscreen = !on; this.say(asError(e).message); });
  }
  #sleep = 0;
  wake() {
    this.awake = true;
    clearTimeout(this.#sleep);
    this.#sleep = window.setTimeout(() => { this.awake = false; }, 2800);
  }
  #gesture(g: Gesture) {
    this.wake();
    if (g === 'toggle') this.toggle();
    else if (g === 'fullscreen') this.setFullscreen(!this.fullscreen);
    else if (g === 'exit') { if (this.fullscreen) this.setFullscreen(false); else this.nowPlaying = false; }
    else if (g === 'back' || g === 'ahead') this.seek(Math.max(0, Math.min(this.playback.duration, this.position + (g === 'back' ? -5 : 5))));
    else if (g === 'mute') this.mute();
  }

  jump = (index: number) => void this.#do({ op: 'queueJump', index });

  // The queue. Rows carry their id, so the provider can refuse a stale position.

  async enqueue(item: Item, next: boolean) {
    if (await this.#do({ op: 'queueAdd', item, next })) this.say(next ? `"${item.title}" plays next` : `"${item.title}" added to the queue`);
  }
  dequeue(index: number) {
    const item = this.queue.items[index];
    if (item) void this.#do({ op: 'queueRemove', index, id: item.id });
  }
  moveInQueue(from: number, to: number) {
    const item = this.queue.items[from];
    if (item && from !== to && to >= 0 && to < this.queue.items.length) void this.#do({ op: 'queueMove', from, to, id: item.id });
  }
  clearQueue = () => void this.#do({ op: 'queueClear' });
  async radio(item: Item) {
    this.pending = item;
    await this.#do({ op: 'radio', item });
    this.pending = null;
  }

  // The collection

  isSaved(item: Item): boolean {
    return this.#saved.get(savedKey(item)) ?? item.saved ?? false;
  }
  canSave = (item: Item) => !!item.save && !item.editable && this.offers('save');
  async toggleSave(item: Item) {
    const on = !this.isSaved(item), key = savedKey(item);
    const set = (v: boolean) => { this.#saved = new Map(this.#saved).set(key, v); };
    set(on);
    if (await this.#do({ op: 'save', item, on })) {
      this.#forget('library');
      if (item.kind === 'playlist') void this.listPlaylists();
      this.say(on ? `"${item.title}" saved to your ${this.provider.info.name} collection` : `"${item.title}" removed from your ${this.provider.info.name} collection`);
    } else set(!on);
  }
  #forget(...parts: string[]) {
    for (const key of this.#cache.keys()) if (parts.some((p) => p && key.includes(p))) this.#cache.delete(key);
  }

  // Playlists

  /** The listener's own playlists, for the side menu. */
  playlists: Item[] = $state.raw([]);
  #listed: ProviderId | null = null;
  async listPlaylists() {
    const id = this.core.active;
    this.#listed = id;
    try {
      const r = await this.#ask({ op: 'library', section: 'playlists' });
      if (r.type === 'page' && this.core.active === id) this.playlists = r.page.sections.flatMap((s) => s.items).filter((i) => i.kind === 'playlist');
    } catch { /* The library page says what is wrong. The side menu stays short. */ }
  }

  /** The playlist on screen, when the listener may change it. */
  editing: Item | null = $derived(this.page.status === 'ready' && this.page.value.header?.editable ? this.page.value.header : null);

  async editablePlaylists(): Promise<Item[]> {
    const r = await this.#ask({ op: 'editablePlaylists' });
    return r.type === 'page' ? r.page.sections.flatMap((s) => s.items) : [];
  }
  /** These throw, because a dialog is open and shows the problem itself. */
  async createPlaylist(title: string, description: string, item: Item | null) {
    const r = await this.#ask({ op: 'createPlaylist', title, description, item });
    this.#forget('library');
    void this.listPlaylists();
    this.say(`"${title.trim()}" created`);
    if (r.type === 'created' && !item) this.go({ view: 'open', item: r.item });
    else if (this.route.view === 'library') void this.load(true);
  }
  async addToPlaylist(playlist: Item, item: Item) {
    await this.#ask({ op: 'playlistAdd', playlist, item });
    this.#forget(playlist.id);
    this.covers.forget(playlist.id);
    this.say(`Added to "${playlist.title}"`);
  }
  async editPlaylist(playlist: Item, title: string, description: string) {
    await this.#ask({ op: 'editPlaylist', playlist, title, description });
    this.playlists = this.playlists.map((p) => (p.id === playlist.id ? { ...p, title: title.trim() } : p));
    this.#forget('library', playlist.id);
    if (this.page.status === 'ready' && this.page.value.header?.id === playlist.id) {
      this.page = { status: 'ready', value: { ...this.page.value, description, header: { ...this.page.value.header, title: title.trim() } } };
    }
  }
  async deletePlaylist(playlist: Item) {
    await this.#ask({ op: 'deletePlaylist', playlist });
    this.playlists = this.playlists.filter((p) => p.id !== playlist.id);
    this.#forget('library', playlist.id);
    this.say(`"${playlist.title}" deleted`);
    if (this.route.view === 'open' && this.route.item.id === playlist.id) this.go({ view: 'library', section: 'playlists' });
    else void this.load(true);
  }
  /** Shows the change at once, and puts the list back if the provider refuses. */
  async #reshape(playlist: Item, request: Request, change: (rows: Item[]) => Item[]) {
    const shown = this.page;
    if (shown.status !== 'ready') return;
    const [first, ...rest] = shown.value.sections;
    const next: Loadable<Page> = { status: 'ready', value: { ...shown.value, sections: [{ ...first, items: change([...first.items]) }, ...rest] } };
    this.page = next;
    const worked = await this.#do(request);
    if (!worked && this.page === next) this.page = shown;
    if (worked && this.collages(playlist)) this.covers.learn(playlist, next.value.sections[0].items);
    this.#forget('library', playlist.id);
  }
  removeFromPlaylist(playlist: Item, item: Item, index: number) {
    return this.#reshape(playlist, { op: 'playlistRemove', playlist, item, index }, (rows) => rows.filter((_, n) => n !== index));
  }
  moveInPlaylist(playlist: Item, from: number, to: number) {
    const rows = this.page.status === 'ready' ? (this.page.value.sections[0]?.items ?? []) : [];
    const item = rows[from];
    if (!item || from === to || to < 0 || to >= rows.length) return;
    const before = rows[to > from ? to + 1 : to] ?? null;
    // Beyond the last loaded row there may be more, so its place is not known.
    if (!before && this.page.status === 'ready' && this.page.value.more) return this.say('Show the rest of the playlist first.');
    void this.#reshape(playlist, { op: 'playlistMove', playlist, item, from, to, before }, (r) => { r.splice(to, 0, ...r.splice(from, 1)); return r; });
  }

  openMenu(e: MouseEvent, place: Omit<MenuPlace, 'x' | 'y'>) {
    e.preventDefault();
    e.stopPropagation();
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    // From the keyboard there is no pointer position, so it opens at the button.
    this.itemMenu = { ...place, x: e.clientX || box.left, y: e.clientY || box.bottom };
  }

  async preferences() {
    const r = await this.#ask({ op: 'preferences' });
    return r.type === 'preferences' ? r.groups : [];
  }
  setPreference = (id: string, on: boolean) => this.#do({ op: 'setPreference', id, on });

  setQuality = (value: string) => void this.#do({ op: 'setQuality', value });

  /** Timed words first, the service's own before LRCLIB's. Then words without times, in the same order. */
  /** While lyrics from the open database are being read, those of the next song are fetched ahead. */
  nextLyrics(now: Lyrics) {
    const next = this.queue.items[(this.queue.index ?? -1) + 1];
    if (next && this.settings.timedLyrics && now.source?.includes('LRCLIB')) void openLyrics(next).catch(() => {});
  }
  #words = new Map<string, Promise<Lyrics>>();
  /** Lyrics that were found stay for the session, so opening them again takes no time. */
  lyrics(item: Item): Promise<Lyrics> {
    // Timed words are only taken for a recording of the same length, and the player knows the length best.
    if (!item.duration && item.id === this.current?.id && this.playback.duration) item = { ...item, duration: this.playback.duration };
    const key = `${this.core.active}:${item.id}:${this.settings.timedLyrics}`, old = this.#words.get(key);
    if (old) return old;
    const found = firstWords(
      () => this.#ask({ op: 'lyrics', item }).then((r) => { if (r.type !== 'lyrics') throw 'There are no lyrics for this song.'; return r.lyrics; }, (e) => { throw asError(e); }),
      this.settings.timedLyrics ? () => openLyrics(item) : null,
      // These two may time every single word, which is worth a moment more.
      this.core.active === 'apple-music' || this.core.active === 'deezer' ? 1800 : undefined,
    );
    this.#words.set(key, found);
    // Words without times may be all there was because a source was busy, so only timed ones are kept.
    found.then((l) => { if (!isTimed(l)) this.#words.delete(key); }, () => this.#words.delete(key));
    if (this.#words.size > 60) this.#words.delete(this.#words.keys().next().value!);
    return found;
  }
  /** `priority`: 1 when somebody opened them, 2 when they are for the booklet. */
  async credits(item: Item, priority: Priority = 1): Promise<Credit[]> {
    const r = await this.#ask({ op: 'credits', item }, priority);
    return r.type === 'credits' ? r.credits : [];
  }

  // Accounts and settings

  async selectProvider(id: ProviderId) {
    if (id === this.core.active && this.provider.connection !== 'closed') return;
    this.requests.drop(this.core.active);
    this.pending = null;
    this.nowPlaying = false;
    this.setFullscreen(false);
    this.history = [{ view: 'home' }];
    this.at = 0;
    this.page = { status: 'loading' };
    try {
      await this.#backend.selectProvider(id);
      if (this.provider.connection === 'ready') void this.load();
    } catch (e) {
      this.say(asError(e).message);
    }
  }
  showOfficial = () => void this.#backend.showPlayer(this.core.active, true).catch((e) => this.say(asError(e).message));
  reload = () => void this.#backend.reloadPlayer(this.core.active).catch((e) => this.say(asError(e).message));
  /** For the service check, which wants the raw answer. */
  ask = (request: Request, priority?: Priority) => this.#ask(request, priority);
  saveReport = (text: string) => this.#backend.saveReport(this.core.active, text);
  /** Names only what changes, so two changes at the same time do not undo each other. `null` is the default again. */
  async save(change: Change<Settings>) {
    await this.#backend.changeSettings(change);
  }
  async accept(id: ProviderId) {
    await this.save({ acceptedNotice: true });
    await this.selectProvider(id);
  }
}

export const app = new App();
