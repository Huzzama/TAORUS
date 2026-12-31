// Which album is on, how it looks, and what the listener has done with it.
// Playback leads and this follows: nothing here waits for music or stops it.
import { untrack } from 'svelte';
import type { Credit, Item, Lyrics, ProviderId } from '../../../shared';
import { app } from '../lib/app.svelte';
import { asError } from '../lib/backend';
import { sized } from '../lib/format';
import { isTimed } from '../lib/words';
import { design, hash, type Design } from './design';
import { dress, labelFor, modeOf, pigments } from './finishes';
import { Designs, Recent } from './memory';
import { type Content, type Now, type Paper, type Pose } from './objects/common';
import { leaves, perPage, plates, poster, type Print, type Sheet, type Shot } from './paint';
import { NEUTRAL, palette } from './palette';
import { candidates, choose, distinct, fromWeb, MOST, nearest, ofEra, print64, printable, scans, sift, type Photo } from './photos';
import { albumStory, identify, leads, merged, NOTHING, short, songStory, wider, written, type Identity, type Page, type Story, type Text, type Told } from './story';
import { who, type Who } from './who';
import { partOf } from '../lib/virtual';
import { completed, virtually, formatFor, kin, progress, trackOf, releaseOf, sides, type Format, type Release } from './release';

/** Everything known about one album. Pictures live here, in memory only. */
interface Entry {
  release: Release;
  cover: ImageBitmap | null;
  /** There is a cover, but it did not arrive. The sleeve carries the name instead. */
  bare: boolean;
  design: Design;
  credits: Map<string, Credit[]>;
  lyrics: Map<string, Lyrics | null>;
  /** Songs whose words were asked for a second time. */
  twice: Set<string>;
  artist: ImageBitmap | null;
  photos: Photo[] | null;
  /** Downloaded photographs, still compressed. */
  files: Map<string, Blob>;
  /** Those near the open pages, unpacked. Null: it did not load. */
  shots: Map<string, ImageBitmap | null>;
  /** The same release in MusicBrainz: null when it was not found for certain. */
  known: Promise<Identity | null> | null;
  /** The artist in Wikidata, likewise. */
  who: Promise<Who | null> | null;
  /** What the last search asked and heard, in a few words for the listener. */
  checked: { facts: string; photos: string; writer: string };
  /** What was found, for the release under '' and for each song asked about. */
  stories: Map<string, Page[]>;
  /** For what of these no more needs to be asked. */
  told: Set<string>;
  /** Another album came, so nobody waits for more about this one. */
  left: AbortController;
}

/** How long MusicBrainz may take before another way is tried beside it. */
const IMPATIENT = 4000;
const REST = 350, PATIENCE = 1800, LOOKS = 500;
/** How long the covers of earlier albums stay after the view with the object has closed. */
const CLOSED_MS = 30_000;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** A picture that may be drawn with. TIDAL's covers come through the core, because their host does not tell pages that they may read them. */
export async function readable(url: string): Promise<HTMLImageElement | ImageBitmap> {
  if (url.startsWith('https://resources.tidal.com/')) return createImageBitmap(new Blob([await app.cover(url)]));
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.referrerPolicy = 'no-referrer';
  img.src = url;
  await img.decode();
  return img;
}
/** The size that fits, or else the address as the service gave it. */
const either = (url: string, size: number) => { const best = sized(url, size)!; return picture(best, size).catch((e) => { if (best === url) throw e; return picture(url, size); }); };

/** Reads a picture, makes it as large as needed and finds its colours. */
async function picture(url: string, size: number): Promise<{ bitmap: ImageBitmap; colours: string[] }> {
  const img = await readable(url), w = ('naturalWidth' in img ? img.naturalWidth : img.width) || size, h = ('naturalHeight' in img ? img.naturalHeight : img.height) || size, k = Math.min(1, size / Math.max(w, h));
  const draw = (cw: number, ch: number) => { const c = Object.assign(document.createElement('canvas'), { width: cw, height: ch }), x = c.getContext('2d', { willReadFrequently: cw < 100 })!; x.drawImage(img, 0, 0, cw, ch); return { c, x }; };
  const small = draw(48, 48), colours = palette(small.x.getImageData(0, 0, 48, 48).data);
  const big = draw(Math.round(w * k), Math.round(h * k)), bitmap = await createImageBitmap(big.c);
  big.c.width = big.c.height = 1;
  return { bitmap, colours };
}

/** The main colours of a cover, or none when it cannot be read. */
export async function coverColours(url: string): Promise<string[]> {
  const { bitmap, colours } = await either(url, 160);
  bitmap.close();
  return colours;
}

async function download(url: string): Promise<Blob> {
  const r = await fetch(url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error('The photograph did not load.');
  return r.blob();
}
/** A photograph's fingerprint, from a preview of a few kilobytes. */
async function small(p: Photo): Promise<boolean[] | null> {
  try {
    const img = await createImageBitmap(await download(p.url.replace(/\/\d+px-/, '/120px-'))), c = Object.assign(document.createElement('canvas'), { width: 9, height: 8 }).getContext('2d')!;
    c.drawImage(img, 0, 0, 9, 8);
    img.close();
    return print64(c.getImageData(0, 0, 9, 8).data);
  } catch { return null; }
}

const TOO_WIDE = 1600;
/**
 * A photograph from the web. Its host is not known before, so the core fetches it, and only here it shows
 * whether it is large enough and what it looks like. A very large one is kept smaller. Null: it cannot be used.
 */
async function proof(p: Photo): Promise<{ file: Blob; print: boolean[] } | null> {
  try {
    const raw = new Blob([await app.photograph(p.url)]), img = await createImageBitmap(raw), { width: w, height: h } = img;
    try {
      if (!printable(w, h)) return null;
      const on = (x: number, y: number) => { const c = Object.assign(document.createElement('canvas'), { width: x, height: y }); c.getContext('2d')!.drawImage(img, 0, 0, x, y); return c; };
      const print = print64(on(9, 8).getContext('2d')!.getImageData(0, 0, 9, 8).data), k = TOO_WIDE / Math.max(w, h);
      const file = k >= 1 ? raw : await new Promise<Blob>((yes, no) => on(Math.round(w * k), Math.round(h * k)).toBlob((b) => (b ? yes(b) : no(new Error('No picture'))), 'image/jpeg', 0.9));
      return { file, print };
    } finally { img.close(); }
  } catch { return null; }
}

/** What each object brings along on paper. The first is what a click on it takes out. */
const PAPERS: Record<Format, Paper[]> = { vinyl: ['poster', 'photos', 'booklet'], cd: ['booklet', 'photos'], cassette: ['booklet', 'photos'] };
const CLOSED: Pose = { out: false, open: false, turned: 0, flipped: 0, extra: false, paper: 'booklet', page: 0 };
const drop = (e: Entry) => { for (const s of e.shots.values()) s?.close(); e.shots.clear(); };
/** The nearest number of half turns that shows the front. */
const front = (turns: number) => 2 * Math.round(turns / 2);

class Shelf {
  designs = new Designs();
  #recent = new Recent<Entry>((e) => { e.cover?.close(); e.artist?.close(); drop(e); e.files.clear(); });
  #loading = new Map<string, Promise<Entry>>();
  /** How albums looked since the start, so that one that comes back has not changed. A few numbers each. */
  #looks = new Map<string, Design>();
  #turn = 0;
  #provider: ProviderId = 'tidal';

  /** The album that is on now. Null while it is not known yet. */
  entry = $state.raw<Entry | null>(null);
  format = $state<Format>('vinyl');
  pose = $state.raw<Pose>(CLOSED);
  /** Counts up when prints must be made again: everything, or only what names the song. */
  printed = $state(0);
  marked = $state(0);
  /** Photographs are being looked for, or why there are none. */
  photos = $state<'idle' | 'looking' | 'none' | 'failed'>('idle');
  /** The booklet is what is being read. */
  reading = $derived(this.pose.extra && this.pose.paper === 'booklet');
  /** The same for what is known about the release. */
  story = $state<'idle' | 'looking' | 'none' | 'failed'>('idle');
  /** The listener put the record back, so it stays there until another album comes. */
  #kept = false;
  #item: Item | null = null;

  key = $derived(this.entry?.release.key ?? null);
  /** The number of the song that is on, as this album's track list has it. A service can give the same song another number elsewhere. */
  song = $derived.by(() => { void this.printed; if (this.entry?.release.virtual?.chapters.length) return app.part?.id ?? null; return this.entry && app.current ? (trackOf(this.entry.release.tracks, app.current)?.id ?? app.current.id) : (app.current?.id ?? null); });
  now: Now = $derived.by(() => {
    const e = this.entry, id = this.song ?? (e?.release.virtual ? '' : null), p = app.playback;
    if (!e || id === null || app.pending) return { playing: false, side: 0, at: 0, id, line: -1 };
    // A part of a video knows its own beginning.
    const from = partOf(e.release.tracks.find((t) => t.id === id))?.start ?? 0;
    const { side, at } = progress(e.release.tracks, id, app.position - from, p.duration);
    const words = e.lyrics.get(id), timed = words?.lines.some((l) => l.at !== null);
    return { playing: p.status === 'playing' && !p.advert, side, at, id, line: timed ? words!.lines.filter((l) => l.at !== null && l.at <= app.position + 0.25).length - 1 : -1 };
  });
  /** What of paper comes with this album. A virtual album has no photobook, because nobody took photographs for it. */
  papers: Paper[] = $derived(PAPERS[this.format].filter((p) => p !== 'photos' || !this.entry?.release.virtual));
  /** How many spreads the booklet has, or sheets the poster. */
  pages = $derived.by(() => {
    void this.printed; void this.marked;
    const e = this.entry;
    if (!e) return 0;
    if (this.pose.paper === 'poster') return 1;
    return Math.floor((this.pose.paper === 'photos' ? plates(e.photos?.length ?? 0, !!e.cover) : this.#leaves(e)).length / 2) + 1;
  });

  /** Follows the song. Called whenever another one starts. */
  async follow(provider: ProviderId, item: Item | null) {
    const turn = ++this.#turn, late = () => turn !== this.#turn;
    this.#item = item;
    this.#provider = provider;
    if (!item) { this.entry = null; return; }
    const on = this.entry;
    // Another song of the album that is already on: nothing moves, only the marks change.
    if (on && on.release.key.startsWith(`${provider}:`) && (on.release.key === releaseOf(provider, item).key || (!item.album?.id && on.release.tracks.some((t) => t.id === item.id)))) {
      this.marked++;
      void this.#credit(item);
      if (this.reading) void this.#read();
      if (this.reading || this.pose.open) void this.tell();
      return;
    }
    if (on) { on.left.abort(); drop(on); }
    this.entry = null;
    // Someone skipping through songs should not start a request for each of them.
    await wait(REST);
    if (late()) return;
    let e: Entry;
    try { e = await this.#prepare(provider, item); } catch { return; }
    if (late()) return;
    this.#kept = false;
    this.photos = 'idle';
    this.story = 'idle';
    this.pose = CLOSED;
    this.entry = e;
    this.arrange();
    void this.#credit(item);
    // The album after this one, if the queue already names it, is made ready in good time.
    await wait(9000);
    const next = app.queue.items[(app.queue.index ?? -1) + 1];
    if (!late() && next && releaseOf(provider, next).key !== e.release.key) void this.#prepare(provider, next).catch(() => {});
  }
  /** Chooses the format again, after a new album or a changed setting. */
  arrange() {
    if (!this.entry) return;
    this.format = formatFor(this.entry.release, app.settings.media.format);
    if (!this.papers.includes(this.pose.paper)) this.#pose({ paper: this.papers[0], page: 0 });
  }

  /** Cover, colours and facts. An album still in memory is there at once. */
  #prepare(provider: ProviderId, item: Item): Promise<Entry> {
    const start = releaseOf(provider, item), known = this.#recent.get(start.key);
    // A cover that did not arrive gets another chance the next time.
    if (known && (!known.bare || known === this.entry)) return Promise.resolve(known);
    let job = this.#loading.get(start.key);
    if (!job) {
      job = this.#make(start).finally(() => this.#loading.delete(start.key));
      this.#loading.set(start.key, job);
    }
    return job;
  }
  async #make(start: Release): Promise<Entry> {
    const facts = start.complete ? Promise.resolve(start) : this.#facts(start);
    const cover = start.cover ? await either(start.cover, 1080).catch(() => null) : null;
    // The facts decide the format, so they get a moment. They may also come later.
    const release = await Promise.race([facts, wait(PATIENCE).then(() => start)]);
    const e: Entry = { release, cover: cover?.bitmap ?? null, bare: !!start.cover && !cover, design: this.#design(release, cover?.colours ?? NEUTRAL), credits: new Map(), lyrics: new Map(), twice: new Set(), artist: null, photos: null, files: new Map(), shots: new Map(), known: null, who: null, checked: { facts: '', photos: '', writer: '' }, stories: new Map(), told: new Set(), left: new AbortController() };
    this.#recent.set(start.key, e);
    if (!release.complete) void facts.then((r) => { e.release = r; if (this.entry === e) { this.printed++; this.arrange(); } });
    return e;
  }
  async #facts(r: Release): Promise<Release> {
    // On no album, but long: perhaps a compilation. A service without chapters shows it as it is.
    if (!r.tracks[0].album?.id) {
      const as = { ...r, complete: true };
      return app.offers('chapters') ? app.compilation(r.tracks[0]).then((c) => (c.chapters.length || r.kind === 'mix' ? virtually(r, c) : as), () => as) : as;
    }
    const album = r.tracks[0].album!;
    try {
      const reply = await app.ask({ op: 'open', item: { ...r.tracks[0], id: album.id!, kind: 'album', title: album.name, open: null, play: null, entry: null } }, 2);
      return reply.type === 'page' ? completed(r, reply.page) : r;
    } catch { return r; }
  }
  /** The same album gets the same design whichever service plays it. */
  #design(r: Release, colours: string[]): Design {
    const key = kin(r);
    if (!app.settings.media.consistent) {
      const d = this.#looks.get(key) ?? design(Math.floor(Math.random() * 2 ** 32), colours);
      // A cover that did not arrive is no reason to keep its stand-in colours.
      if (colours !== NEUTRAL) this.#looks.set(key, d);
      if (this.#looks.size > LOOKS) this.#looks.delete(this.#looks.keys().next().value!);
      return d;
    }
    // Up to 0.13 each service had a design of its own. The one that the listener knows stays.
    const d = this.designs.get(key) ?? this.designs.get(r.key) ?? design(hash(key), colours);
    if (colours !== NEUTRAL || this.designs.get(key)) this.designs.keep(key, d);
    return d;
  }
  /** Keeps the design of the album that is on when the listener starts asking for that. */
  keep() { const e = this.entry; if (e && app.settings.media.consistent && !this.designs.get(kin(e.release))) this.designs.keep(kin(e.release), e.design); }
  forget() {
    this.designs.clear();
    this.#looks.clear();
    this.#recent.clear(this.entry?.release.key);
    if (this.entry) { this.entry.files.clear(); drop(this.entry); this.entry.photos = null; this.entry.stories = new Map(); this.entry.told.clear(); this.entry.known = null; this.photos = this.story = 'idle'; this.pose = { ...this.pose, page: 0 }; this.printed++; }
  }
  /** Lets go of pictures that nobody has looked at for a while. */
  sweep = () => this.#recent.sweep(this.entry?.release.key);
  #views = 0; #later: ReturnType<typeof setTimeout> | undefined;
  /** A view with the object opened, or closed (-1). Nobody sees earlier albums after that, and each cover takes megabytes unpacked. */
  viewed(by: 1 | -1) {
    this.#views += by;
    clearTimeout(this.#later);
    if (!this.#views) this.#later = setTimeout(() => this.#recent.clear(this.entry?.release.key), CLOSED_MS);
  }

  content(print: Print): Content | null {
    const e = this.entry;
    if (!e) return null;
    const wish = app.settings.media, worn = dress(e.design, wish, !!e.cover);
    const starts = (side: Item[]) => { const all = side.reduce((s, t) => s + (t.duration ?? 200), 0); let at = 0; return side.slice(0, -1).map((t) => (at += t.duration ?? 200) / all); };
    const [a, b] = sides(e.release.tracks);
    const photos: Shot[] = (e.photos ?? []).map((photo) => ({ photo, img: e.shots.get(photo.url) ?? null, failed: e.shots.get(photo.url) === null }));
    return { photos, release: e.release, design: e.design, cover: e.cover, artist: e.artist, print, credits: e.credits.get(this.song ?? '') ?? [], lyrics: e.lyrics, stories: e.stories, worn, paper: labelFor(e.design, worn), body: modeOf(wish) === 'album' ? pigments(e.design)[0] : null, gaps: [starts(a), starts(b)] };
  }

  // What the listener does. Each of these can interrupt the one before it.

  #pose(change: Partial<Pose>) { this.pose = { ...this.pose, ...change }; }
  /** Called when music starts: the record comes out by itself, unless it was put back. */
  awake() { if (this.entry && !this.#kept && !this.pose.out) this.#pose({ out: true }); }
  take = () => { this.#kept = this.pose.out; this.#pose({ out: !this.pose.out, flipped: front(this.pose.flipped) }); };
  open = () => { this.#pose({ open: !this.pose.open, turned: front(this.pose.turned), extra: false }); if (this.pose.open) { void this.#portrait(); void this.tell(); } };
  /** Turns the sleeve or case around. An open one closes meanwhile. */
  turn = (by = 1) => this.#pose({ turned: this.pose.turned + by, open: false, extra: false });
  /** Turns the record, disc or cassette. One that is still inside comes out for it. */
  flip = (by = 1) => { this.#kept = false; this.#pose({ flipped: this.pose.flipped + by, out: true, extra: false }); };
  /** Takes a paper out, or puts it back. Another one takes its place. */
  extra = (paper: Paper = this.pose.extra ? this.pose.paper : this.papers[0]) => {
    const e = this.entry, out = !this.pose.extra || this.pose.paper !== paper;
    this.#pose({ extra: out, paper, open: false, turned: front(this.pose.turned), flipped: front(this.pose.flipped), page: 0 });
    if (e && (!out || paper !== 'photos')) drop(e);
    if (!out) return;
    if (paper === 'photos') void this.look(); else if (paper === 'booklet') { void this.#read(); void this.tell(); }
  };
  page(by: 1 | -1) {
    // A book has two ends.
    const to = this.pose.page + by;
    if (to < 0 || to >= this.pages) return;
    this.#pose({ page: to });
    if (this.pose.paper === 'photos') void this.#develop(); else void this.#read();
  }
  /** The booklet has something about the song that is playing, besides its words. */
  about = $derived.by(() => { void this.marked; return !!this.song && !!this.entry?.stories.get(this.song)?.length; });
  /** Turns the booklet to the song that is playing: to its words, or to its story. */
  find(what: 'lyrics' | 'story') {
    const e = this.entry;
    if (!e) return;
    const leaf = this.#leaves(e), n = what === 'story' ? leaf.findIndex((l) => l.kind === 'story' && l.page.song === this.song) : leaf.findIndex((l) => l.kind === 'lyrics' && l.track.id === this.song && l.part === Math.max(0, Math.floor(this.now.line / perPage(e.lyrics.get(this.song ?? '')?.lines.length ?? 0))));
    if (n >= 0) { this.#pose({ page: Math.ceil(n / 2) }); void this.#read(); }
  }

  #leaves = (e: Entry) => leaves(e.release, e.credits.get(this.song ?? '') ?? [], e.lyrics, e.stories, this.song);
  /** Changes what is in the booklet without losing the reader's page. */
  #bind(e: Entry, change: () => void) {
    // Two pages are open. The one about the song that plays is what the reader looks at, whichever side it is on.
    const all = this.#leaves(e), at = this.pose.page * 2, own = (l?: (typeof all)[number]) => (l?.kind === 'lyrics' && l.track.id === this.song) || (l?.kind === 'story' && l.page.song === this.song && !!this.song);
    const before = own(all[at]) && !own(all[at - 1]) ? all[at] : all[Math.max(0, at - 1)];
    change();
    if (this.entry !== e) return;
    if (this.reading && before) {
      const after = this.#leaves(e), n = after.findIndex((l) => l.kind === before.kind && (l.kind !== 'lyrics' || (before.kind === 'lyrics' && l.track.id === before.track.id && l.part === before.part)) && (l.kind !== 'story' || (before.kind === 'story' && l.page.song === before.page.song && l.n === before.n)) && (l.kind !== 'part' || (before.kind === 'part' && l.of === before.of)));
      this.#pose({ page: Math.min(Math.floor(after.length / 2), n > 0 ? Math.ceil(n / 2) : this.pose.page) });
    }
    this.marked++;
  }
  async #credit(item: Item) {
    const e = this.entry;
    const id = e && (trackOf(e.release.tracks, item)?.id ?? item.id);
    if (!e || !id || e.release.virtual || e.credits.has(id) || !app.offers('credits')) return;
    const list = await app.credits(item, 2).catch(() => []);
    if (list.length) this.#bind(e, () => e.credits.set(id, list));
  }
  /** Looks up the words for the songs on the open pages, and for the one that is on. */
  async #read() {
    const e = this.entry;
    if (!e || e.release.virtual || !app.offers('lyrics')) return;
    const all = this.#leaves(e), at = this.pose.page * 2, wanted = new Map<string, Item>();
    // The song that is on comes first: its line should light up as soon as possible.
    const on = e.release.tracks.find((t) => t.id === this.song);
    if (on) wanted.set(on.id, on);
    for (const l of [all[at - 1], all[at], all[at + 1], all[at + 2]]) if (l?.kind === 'lyrics') wanted.set(l.track.id, l.track);
    for (const [id, t] of wanted) {
      const had = e.lyrics.get(id), own = id === this.song && app.current;
      // Words without times are asked for once more when the song plays: times may have been found since.
      if (e.lyrics.has(id) && (!own || isTimed(had) || e.twice.has(id))) continue;
      if (e.lyrics.has(id)) e.twice.add(id);
      // The song that plays is asked for as it plays, so that the booklet gets the very words the lyrics view shows.
      const words = await app.lyrics(own || t).catch(() => null);
      if (e.lyrics.has(id) && !isTimed(words)) continue;
      this.#bind(e, () => e.lyrics.set(id, words?.lines.some((l) => l.text.trim()) ? words : null));
    }
  }

  // The story of the release

  /** Asks the open databases for this album, for as long as it is on. */
  #ask(e: Entry) { if (e.left.signal.aborted) e.left = new AbortController(); const { signal } = e.left; return (u: string) => app.facts(u, 2, signal); }

  #known(e: Entry) {
    e.known ??= identify(this.#provider, e.release, this.#ask(e)).catch((x) => { e.known = null; throw x; });
    return e.known;
  }
  /** The artist's entry in Wikidata, asked for once for the booklet and the photobook together. */
  #who(e: Entry) {
    const r = e.release, name = r.tracks[0]?.artists[0]?.name ?? r.artist;
    e.who ??= who(this.#provider, r.artistId, name, this.#ask(e)).catch((x) => { e.who = null; throw x; });
    return e.who;
  }
  /** A writer may take over once the databases have answered. Null: there is none, or nothing could be verified. */
  async #write(e: Entry, song: Item | null, artist: string, texts: Text[]): Promise<Page[]> {
    if (!app.settings.media.research) return [];
    const r = e.release, album = r.kind === 'album' ? short(r.title) : '';
    // Pages on the web name a song without its guests and the film it is from, and its first artist.
    return written(await app.research({ subject: song ? 'song' : 'album', artist: leads(artist).at(-1)!, album, song: song ? short(song.title) : '', year: r.year, texts }, e.left.signal), song?.id ?? null);
  }
  /**
   * Looks up the release and the song that is on, if the listener agreed. The album is asked about once. Another
   * song of it only asks for that song. What the databases know is shown at once, and a writer's text later.
   */
  async tell() {
    const e = this.entry, m = app.settings.media;
    if (!e || (m.facts !== true && !m.research) || this.story === 'looking') return;
    const song = e.release.tracks.find((t) => t.id === this.song) ?? null, artist = e.release.tracks[0]?.artists[0]?.name || e.release.artist;
    if (e.release.kind === 'mix') { this.story = 'none'; return; }
    if (e.told.has('') && (!song || e.told.has(song.id))) return;
    this.story = 'looking';
    e.checked.writer = '';
    let failed = false;
    const none: Story = { pages: [], whole: true, texts: [] }, ask = this.#ask(e);
    let busy = false;
    const known = m.facts === true ? this.#known(e).catch(() => { busy = true; return null; }) : Promise.resolve(null);
    // Who made it is known at once. The article about it takes a few more questions.
    // Texts and makers may come in either order, and neither pushes the other out.
    const early = (id: string) => (pages: Page[]) => {
      const had = e.stories.get(id) ?? [], more = pages.filter((p) => !had.some((h) => !h.text === !p.text));
      if (more.length) this.#bind(e, () => e.stories.set(id, [...had, ...more].sort((a, b) => Number(!a.text) - Number(!b.text))));
    };
    const add = async (id: string, of: Item | null) => {
      // The other way, by the artist's entry in Wikidata. It is taken when MusicBrainz has no story, and shown meanwhile when it is slow.
      let other: Promise<Told> | null = null, there = false;
      const around = () => (other ??= m.facts !== true ? Promise.resolve(NOTHING) : wider({ title: of?.title ?? e.release.title, song: of?.id ?? null, who: () => this.#who(e), life: !of || e.release.tracks.length < 2 }, ask).catch(() => { failed = true; return NOTHING; }));
      const main = known.then((i) => (!i ? { ...none, whole: !busy } : of ? songStory(i, of, i.by, ask, early(id)) : albumStory(i, i.by, ask, early(id)))).catch(() => ({ ...none, whole: false })).then((x) => { there = true; return x; });
      void wait(IMPATIENT).then(async () => { if (there) return; const t = await around(); if (!there) early(id)(t.pages); });
      let s = await main;
      if (!s.pages.some((p) => p.text)) { const t = await around(); s = { ...s, pages: [...t.pages, ...s.pages], texts: [...t.texts, ...s.texts] }; }
      if (s.pages.length) this.#bind(e, () => e.stories.set(id, s.pages));
      let done = s.whole && !failed;
      if (!s.whole) failed = true;
      try { const by = await this.#write(e, of, artist, s.texts); if (by.length) this.#bind(e, () => e.stories.set(id, merged(s.pages, by))); } catch (x) {
        // Having nothing to read is an answer. Anything else is a failure, and says whose.
        const why = asError(x).message, keyless = why.startsWith('No key'), empty = keyless || why.startsWith('Nothing to read: ');
        e.checked.writer = keyless ? 'Research has no Gemini key yet.' : empty ? `Gemini writes only from texts, and ${why.slice(17)}` : why;
        if (!empty) { failed = true; done = false; }
      }
      if (done) e.told.add(id);
    };
    // The song that plays does not wait for its album, nor the album for the song.
    await Promise.all([
      e.told.has('') ? null : e.release.tracks.length < 2 ? void e.told.add('') : add('', null),
      song && !e.told.has(song.id) ? add(song.id, song) : null,
    ]);
    if (m.facts === true) {
      const i = await known, a = await this.#who(e).catch(() => undefined);
      e.checked.facts = [busy ? 'MusicBrainz is too busy to answer' : i ? 'MusicBrainz has this release' : 'MusicBrainz does not have this release', a === undefined ? 'Wikidata did not answer' : a ? (a.articles.length ? 'Wikipedia has an article about the artist' : 'Wikipedia has no article about the artist') : 'Wikidata does not know the artist for certain'].join('. ') + '.';
    }
    if (this.entry !== e) { this.story = 'idle'; if (this.reading || this.pose.open) void this.tell(); return; }
    this.story = failed ? 'failed' : [...e.stories.values()].some((p) => p.length) ? 'idle' : 'none';
    // Another song may have started meanwhile.
    if (song && this.song !== song.id && (this.reading || this.pose.open)) void this.tell();
  }
  checked = $derived.by(() => { void this.marked; void this.story; void this.photos; return this.entry?.checked ?? { facts: '', photos: '', writer: '' }; });
  /** Something about how stories are found has changed, such as a key, so that everything may be asked again. */
  again() { const e = this.entry; if (!e || this.story === 'looking') return; e.told.clear(); e.checked = { ...e.checked, writer: '' }; this.story = 'idle'; this.marked++; if (this.reading || this.pose.open) void this.tell(); }
  /** Where the open pages come from, for a link beside them. */
  sources = $derived.by(() => {
    void this.marked; void this.printed;
    const e = this.entry, p = this.pose;
    if (!e) return [];
    if (p.open) { const t = this.format === 'vinyl' && e.stories.get('')?.find((x) => x.text); return t ? [t] : []; }
    if (!this.reading) return [];
    const all = this.#leaves(e), open = [all[p.page * 2 - 1], all[p.page * 2]].flatMap((l) => (l?.kind === 'story' ? [l.page] : []));
    return open.filter((x, n) => open.findIndex((y) => y.url === x.url) === n);
  });

  // Pictures of the artist

  /** The service's own picture, which it shows on the artist's page. */
  async #portrait() {
    const e = this.entry, r = e?.release;
    if (!e || !r?.artistId || e.artist || !r.tracks[0]) return;
    try {
      const reply = await app.ask({ op: 'open', item: { ...r.tracks[0], id: r.artistId, kind: 'artist', title: r.artist, open: null, play: null, entry: null, album: null } }, 2);
      const url = reply.type === 'page' ? reply.page.header?.artwork : null;
      if (!url || e.artist) return;
      e.artist = (await either(url, 1080)).bitmap;
      if (this.entry === e) this.marked++;
    } catch { /* the inside shows the cover instead */ }
  }
  /** Finds photographs for the photobook, if the listener agreed. */
  async look() {
    const e = this.entry;
    // Nobody's photographs belong to a video that somebody put together.
    if (!e || e.release.virtual) return;
    const m = app.settings.media;
    if ((m.photos !== true && m.webPhotos !== true && !m.scans) || this.photos === 'looking') return;
    if (e.photos && this.photos !== 'failed') { void this.#develop(); return; }
    this.photos = 'looking';
    try {
      const r = e.release, seed = m.consistent ? e.design.seed : Math.floor(Math.random() * 2 ** 32), ask = this.#ask(e), limit = m.photoLimit;
      // A remaster from 2011 of an album from 1977 wants photographs from 1977. But MusicBrainz is often busy, and nobody waits long for a year.
      const known = m.facts === true || m.scans ? this.#known(e).catch(() => null) : Promise.resolve(null);
      let busy = false;
      const said: string[] = [];
      const first = async () => Number((await Promise.race([known, wait(IMPATIENT)]))?.first.slice(0, 4)) || r.year;
      const show = (list: Photo[]) => { e.photos = list.slice(0, limit); if (this.entry === e) { this.marked++; void this.#develop(); } };
      const free = async (): Promise<Photo[]> => {
        const artist = await this.#who(e), year = await first();
        const all = sift(await candidates(artist, m.candidateLimit, year, ask)), then = ofEra(all, year);
        let list: Photo[] = choose(then, limit * 2, seed), wide = 0;
        // Better the artist of other years, and saying so, than nobody.
        if (!list.length && year) { const any = sift(await candidates(artist, m.candidateLimit, null, ask)); wide = any.length; list = nearest(any, year).slice(0, limit * 2).map((p) => ({ ...p, other: true })); }
        if (!then.length) said.push(!artist ? 'Wikidata does not know this artist for certain.' : wide ? `Wikimedia Commons has none from around ${year}. These are the nearest it has.` : 'Wikimedia Commons has no free photograph of this artist that is large enough.');
        return distinct(await Promise.all(list.map(async (p) => ({ item: p, print: await small(p) }))), limit);
      };
      /** What a search of the web found, without those that are gone, too small or there twice. Ten are the most that are ever fetched. */
      const web = async (): Promise<Photo[]> => {
        const artist = leads(r.tracks[0]?.artists[0]?.name || r.artist).at(-1)!;
        const list = fromWeb(await app.photos({ artist, title: short(r.title), year: await first(), songs: r.tracks.slice(0, 5).map((t) => short(t.title)) }, e.left.signal));
        const ready: { item: Photo; print: boolean[] | null }[] = [];
        // Three at a time, in the order of their closeness, and no more than the book needs.
        for (let n = 0; n < Math.min(list.length, MOST) && distinct(ready, limit).length < limit; n += 3) {
          for (const x of await Promise.all(list.slice(n, n + 3).map(async (p) => ({ p, got: await proof(p) })))) if (x.got) { ready.push({ item: x.p, print: x.got.print }); e.files.set(x.p.url, x.got.file); }
          // Shown as they come. More only go to the end, so nothing moves.
          if (ready.length) show(distinct(ready, limit));
        }
        const good = distinct(ready, limit);
        for (const x of ready) if (!good.includes(x.item)) e.files.delete(x.item.url);
        if (!good.length) said.push(list.length ? 'The photographs that a web search found could not be loaded or are too small.' : 'A web search found no photograph that certainly shows this artist.');
        return good;
      };
      // Each source for itself: one that fails or finds nothing leaves the others as they are.
      const found = m.webPhotos ? await web().catch((x) => { const why = asError(x).message; if (why.startsWith('No key')) said.push('The web search needs a Gemini key and a Tavily key. You can add them in Settings.'); else { busy = true; said.push(why); } return []; }) : [];
      if (found.length) show(found);
      // Free photographs fill the book only as far as it is empty.
      if (m.photos && found.length < limit) { const more = await free().catch(() => { busy = true; said.push('Wikimedia did not answer.'); return []; }); if (more.length) { found.push(...more.slice(0, limit - found.length)); show(found); } }
      const i = m.scans ? await known : null, own = i?.scans ? (await scans(i.scans, ask)).slice(0, limit) : [];
      // Scans that come later go to the end, so that nothing moves under the reader.
      show([...found.slice(0, own.length ? Math.max(1, limit - own.length) : limit), ...own]);
      e.checked.photos = busy || !e.photos?.length || e.photos.some((p) => p.other) ? said.join(' ') : '';
      if (this.entry === e) this.photos = busy ? 'failed' : e.photos?.length ? 'idle' : 'none';
    } catch { if (this.entry === e) this.photos = 'failed'; }
  }
  /** The listener has allowed another source of photographs, or taken one away, so this album's book is made again. */
  reprint() { const e = this.entry; if (!e || this.photos === 'looking') return; e.photos = null; e.files.clear(); drop(e); e.checked = { ...e.checked, photos: '' }; this.photos = 'idle'; this.marked++; if (this.pose.extra && this.pose.paper === 'photos') void this.look(); }
  /** The poster: always the album, whole. */
  sheet(print: Print): Sheet | null { const c = this.content(print); return c && poster(c); }
  /** Which photographs are on the open pages, and on those beside them. */
  #near(e: Entry, by: number): Photo[] {
    const all = plates(e.photos?.length ?? 0, !!e.cover), at = this.pose.page * 2;
    return all.slice(Math.max(0, at - 1 - by), at + 1 + by).flatMap((l) => (l.kind === 'photo' ? [e.photos![l.n]] : []));
  }
  /** Fetches and unpacks the photographs that are about to be seen, and lets go of the others. Six are the most in memory. */
  async #develop() {
    const e = this.entry, open = () => this.entry === e && this.pose.extra && this.pose.paper === 'photos';
    if (!e || !open()) return;
    const stay = new Set(this.#near(e, 2).map((p) => p.url));
    for (const [url, s] of e.shots) if (!stay.has(url) || s === null) { s?.close(); e.shots.delete(url); }
    await Promise.all(this.#near(e, 2).map(async (p) => {
      if (e.shots.has(p.url)) return;
      let img: ImageBitmap | null = null;
      try {
        let file = e.files.get(p.url);
        if (!file) { file = p.web ? new Blob([await app.photograph(p.url)]) : p.scan ? new Blob([await app.cover(p.url)]) : await download(p.url); e.files.set(p.url, file); }
        img = await createImageBitmap(file);
      } catch { /* its page says that it did not load */ }
      if (!open() || e.shots.has(p.url) || !this.#near(e, 2).includes(p)) { img?.close(); return; }
      e.shots.set(p.url, img);
      this.marked++;
    }));
  }
  /** Where the photographs on the open pages come from. */
  plates = $derived.by(() => { void this.marked; const e = this.entry; return e && this.pose.extra && this.pose.paper === 'photos' ? this.#near(e, 0) : []; });

  /** For tests. */
  /** Albums whose covers are unpacked now. */
  get albums() { return this.#recent.size; }
  stats = () => untrack(() => ({ recent: this.#recent.size, loading: this.#loading.size, designs: this.designs.size, pose: this.pose, format: this.format, key: this.key, song: this.#item?.id ?? null, files: this.entry?.files.size ?? 0, lyrics: this.entry?.lyrics.size ?? 0 }));
}
export const shelf = new Shelf();
