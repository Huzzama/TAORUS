// Follows the artist that is open and brings what `media/artist.ts` finds. It
// never holds a page back: the service's own page is there first, and this comes
// later or not at all. Answers about an artist that is no longer open are dropped.
import type { Item, Page } from '../../../shared';
import { coming, match, motionFile, pageOf, read, sized as shaped, worksOf, type Concert, type Extras, type Match } from '../media/artist';
import { untrack } from 'svelte';
import { app } from './app.svelte';
import { sized } from './format';

const AGAIN = [6000, 25_000, 90_000];
const DAY = 24 * 3_600_000, MOST = 60, KEY = 'taorus.artists';
/** What was found stays on this computer: a page for a day, whose page it is for longer. */
interface Kept { at: number; who: Match | null; extras: Extras | null }
const load = (): Map<string, Kept> => { try { return new Map(JSON.parse(localStorage.getItem(KEY) ?? '[]')); } catch { return new Map(); } };
const kept = load(), busy = new Map<string, Promise<Extras | null>>();
const files = new Map<string, Promise<string | null>>();

function keep(key: string, k: Kept) {
  kept.delete(key);
  kept.set(key, k);
  while (kept.size > MOST) kept.delete(kept.keys().next().value!);
  try { localStorage.setItem(KEY, JSON.stringify([...kept])); } catch { /* It is only asked again. */ }
}

/** The open page goes before booklets and posters. */
const facts = (signal: AbortSignal) => (u: string) => app.facts(u, 1, signal);
function look(item: Item, works: () => Promise<string[]>, signal: AbortSignal): Promise<Extras | null> {
  const provider = app.core.active, key = `${provider}:${item.id}`, old = kept.get(key), now = Date.now();
  if (old && now - old.at < DAY) return Promise.resolve(old.extras);
  let found = busy.get(key);
  if (!found) {
    found = (async () => {
      const who = old?.who && now - old.at < 60 * DAY ? old.who : await match(provider, item.id, item.title, facts(signal), works);
      const extras = who ? read(await app.text(pageOf(who.id), 1, signal), who) : null;
      // Without the records of the service's own page, "nobody" may only mean "not yet".
      if (who || (await works()).length) keep(key, { at: Date.now(), who: extras && who ? { id: who.id, names: [extras.name] } : null, extras });
      return extras;
    })();
    busy.set(key, found);
    // Something that failed may work next time.
    void found.catch(() => {}).then(() => busy.delete(key));
  }
  return found;
}

/** The file of a moving picture, found once. */
export function motion(list: string, most = 1280): Promise<string | null> {
  let f = files.get(list);
  if (!f) {
    f = motionFile(list, async (u) => { const r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10_000) }); if (!r.ok) throw new Error(String(r.status)); return r.text(); }, most);
    f.catch(() => files.delete(list));
    files.set(list, f);
    if (files.size > MOST) files.delete(files.keys().next().value!);
  }
  return f;
}

/** A page whose dates could not be read is read again, not taken from memory. */
function forgetBroken(item: Item) { const key = `${app.core.active}:${item.id}`, k = kept.get(key); if (k?.extras?.broken) kept.set(key, { ...k, at: k.at - DAY }); }
/** What was found before, however old. Lettering and pictures hardly change, so they can be shown while the page is read again. */
const before = (item: Item): Extras | null => kept.get(`${app.core.active}:${item.id}`)?.extras ?? null;

/** Loads a picture out of sight and says whether it came. One that never answers has not come. */
function comes(url: string): Promise<boolean> {
  return new Promise((done) => {
    const i = new Image(), late = setTimeout(() => done(false), 15_000), say = (yes: boolean) => () => { clearTimeout(late); done(yes); };
    i.referrerPolicy = 'no-referrer'; i.onload = say(true); i.onerror = say(false); i.src = url;
  });
}
/** The pictures a service has of an artist, the best first: the wide one, its portrait as large as it comes, and as it was given. */
export const portraits = (header: Item | null | undefined, page: Page | null, pressed: Item | null = null): string[] => {
  const all = [page?.banner, ...[header?.artwork, pressed?.artwork].flatMap((u) => (u ? [u.endsWith('/480x480.jpg') ? u.replace('/480x480.jpg', '/750x750.jpg') : sized(u, 1280), u] : []))];
  return [...new Set(all.filter((u): u is string => !!u))];
};

/**
 * Each part of the page has a state of its own. Pictures, lettering and film appear as soon as they are known. The
 * concerts say that they are being looked for, that there are none, or that they could not be read, and can be
 * asked for again. None of them holds back the service's own page, and none takes another one away.
 *
 * A picture is only announced once it has loaded. One that fails is not there, so a profile never makes room for it,
 * and the next best is taken: the preferred photograph, then the service's own pictures. Each address is tried once
 * for each visit.
 */
export class ArtistExtras {
  #page: () => Page | null = () => null;
  #found = $state.raw<Extras | null>(null);
  #tried = $state.raw<Record<string, boolean>>({});
  #lost = $state.raw<string | null>(null);
  #wide = $derived.by(() => { const p = this.#found?.photo, w = Math.min(1920, Math.ceil((window.innerWidth * Math.min(2, window.devicePixelRatio)) / 320) * 320); return p ? shaped(p.url, w, w / p.ratio) : null; });
  #face = $derived(this.#found?.face ? shaped(this.#found.face, 800, 800, 'cc') : null);
  /** What was found, without what did not load. `photo.url` is a whole address, ready to be shown. */
  now = $derived.by<Extras | null>(() => {
    const x = this.#found;
    return x && { ...x, photo: x.photo && this.#wide && this.#tried[this.#wide] ? { ...x.photo, url: this.#wide } : null, face: this.#face && this.#tried[this.#face] === false ? null : x.face, motion: x.motion === this.#lost ? null : x.motion };
  });
  /** The service's own pictures of this artist. */
  #own = $state.raw<string[]>([]);
  /** The best of the service's own pictures that has loaded. */
  own = $derived.by(() => { const next = this.#own.find((u) => this.#tried[u] !== false); return next && this.#tried[next] ? next : null; });
  /** The picture to show large, and nothing until one has loaded. */
  still = $derived(this.now?.photo?.url ?? this.own);
  /** The service's wide picture, unless it turned out to be broken. */
  banner = $derived.by(() => { const b = this.#page()?.banner; return b && this.#tried[b] !== false ? b : null; });
  /** `unknown`: nobody could be found for certain, so nothing is shown. */
  dates = $state<'off' | 'looking' | 'done' | 'unknown' | 'failed'>('off');
  /** Everything was tried and nobody has a picture. Then a profile shows something of its own. */
  none = $derived(!!this.#page() && !this.still && !this.now?.motion && this.dates !== 'looking' && this.#own.every((u) => this.#tried[u] === false) && (!this.#wide || this.#tried[this.#wide] === false));
  /** The moving picture could not be played. The photograph stays, and it is not tried again on this visit. */
  lostFilm = () => { this.#lost = this.#found?.motion ?? null; };
  concerts = $derived<Concert[]>(coming(this.#found?.concerts ?? []));
  /** Asks again at once, for someone who does not want to wait. */
  retry = () => {};
  constructor(open: () => Item | null | undefined, page: () => Page | null) {
    this.#page = page;
    const who = $derived(open()?.kind === 'artist' ? `${app.core.active}:${open()!.id}` : null), asked = new Set<string>();
    // Another artist: nothing of the one before may stay, and everything may be tried again.
    $effect.pre(() => { void who; untrack(() => { asked.clear(); this.#tried = {}; this.#lost = null; }); });
    $effect.pre(() => { const r = app.route; this.#own = who ? portraits(open(), page(), r.view === 'open' && r.item.id === open()!.id ? r.item : null) : []; });
    $effect(() => {
      const now = who, next = this.#own.find((u) => this.#tried[u] !== false);
      if (!now) return;
      for (const u of [this.#wide, this.#face, next]) if (u && !asked.has(u)) {
        asked.add(u);
        void comes(u).then((yes) => { if (who === now && asked.has(u)) this.#tried = { ...this.#tried, [u]: yes }; });
      }
    });
    let ready: ((p: string[]) => void) | null = null;
    // Only another artist starts this again, not a new copy of the same page.
    const id = $derived(app.settings.artistPages && open()?.kind === 'artist' ? `${app.core.active}:${open()!.id}` : null);
    $effect(() => {
      this.#found = null;
      this.dates = id ? 'looking' : 'off';
      if (!id) return;
      let stale = false;
      const list = new Promise<string[]>((r) => { ready = r; }), late = setTimeout(() => ready?.([]), 20_000);
      const item = untrack(() => $state.snapshot(open()!)) as Item;
      this.#found = before(item);
      // A source that was busy is asked again while the page stays open, each time after a longer pause.
      let pause = 0;
      const by = new AbortController();
      const ask = (tries: number) => {
        look(item, () => list, by.signal).then((x) => {
          if (stale) return;
          this.#found = x;
          this.dates = !x ? 'unknown' : x.broken ? 'failed' : 'done';
        }, () => {
          if (stale) return;
          // What was there stays. Only the dates admit that they are missing.
          this.dates = 'failed';
          if (AGAIN[tries]) pause = window.setTimeout(() => ask(tries + 1), AGAIN[tries]);
        });
      };
      ask(0);
      this.retry = () => { if (stale || this.dates !== 'failed') return; clearTimeout(pause); forgetBroken(item); this.dates = 'looking'; ask(AGAIN.length); };
      return () => { stale = true; by.abort(); clearTimeout(late); clearTimeout(pause); ready?.([]); };
    });
    // After the one above, which makes `ready` for the artist that is open.
    $effect(() => { const p = page(); void id; if (p?.header?.kind === 'artist') ready?.(worksOf(p)); });
  }
}
