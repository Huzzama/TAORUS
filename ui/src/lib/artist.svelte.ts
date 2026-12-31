// Follows the artist that is open and brings what `media/artist.ts` finds. It
// never holds a page back: the service's own page is there first, and this comes
// later or not at all. Answers about an artist that is no longer open are dropped.
import type { Item, Page } from '../../../shared';
import { coming, match, motionFile, pageOf, read, worksOf, type Concert, type Extras, type Match } from '../media/artist';
import { untrack } from 'svelte';
import { app } from './app.svelte';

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

/**
 * Each part of the page has a state of its own. Pictures, lettering and film appear as soon as they are known. The
 * concerts say that they are being looked for, that there are none, or that they could not be read, and can be
 * asked for again. None of them holds back the service's own page, and none takes another one away.
 */
export class ArtistExtras {
  now = $state.raw<Extras | null>(null);
  /** `unknown`: nobody could be found for certain, so nothing is shown. */
  dates = $state<'off' | 'looking' | 'done' | 'unknown' | 'failed'>('off');
  concerts = $derived<Concert[]>(coming(this.now?.concerts ?? []));
  /** Asks again at once, for someone who does not want to wait. */
  retry = () => {};
  constructor(open: () => Item | null | undefined, page: () => Page | null) {
    let ready: ((p: string[]) => void) | null = null;
    // Only another artist starts this again, not a new copy of the same page.
    const id = $derived(app.settings.artistPages && open()?.kind === 'artist' ? `${app.core.active}:${open()!.id}` : null);
    $effect(() => {
      this.now = null;
      this.dates = id ? 'looking' : 'off';
      if (!id) return;
      let stale = false;
      const list = new Promise<string[]>((r) => { ready = r; }), late = setTimeout(() => ready?.([]), 20_000);
      const item = untrack(() => $state.snapshot(open()!)) as Item;
      this.now = before(item);
      // A source that was busy is asked again while the page stays open, each time after a longer pause.
      let pause = 0;
      const by = new AbortController();
      const ask = (tries: number) => {
        look(item, () => list, by.signal).then((x) => {
          if (stale) return;
          this.now = x;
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
