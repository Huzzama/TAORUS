// Covers for playlists that have none of their own. The provider says which
// album covers belong to it. The answer is kept on this computer, so a playlist
// is looked up once and looks the same everywhere.
import type { Item } from '../../../shared';

interface Entry { at: number; images: string[] }
const STORE = 'taorus.covers.v1';
const DAY = 86_400_000;
/** An old collage is shown while a new one is looked up. "Nothing found" is tried again sooner. */
const FRESH = 3 * DAY, EMPTY = DAY / 24, MOST = 400;

/** Four tiles from whatever there is. One cover, or four of the same, stays one picture. */
export function tiles(images: string[]): string[] {
  const four = images.slice(0, 4);
  if (new Set(four).size <= 1) return four.slice(0, 1);
  const [a, b, c, d] = four;
  return d ? four : c ? [a, b, c, a] : [a, b, b, a];
}

export class Covers {
  #known: Map<string, Entry> = $state.raw(new Map());
  #waiting: Item[] = [];
  #running = false;

  constructor(private look: (i: Item) => Promise<string[]>) {
    try {
      const kept = Object.entries(JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, Entry>);
      this.#known = new Map(kept.filter(([, e]) => Array.isArray(e?.images) && e.images.every((u) => typeof u === 'string' && u.startsWith('https://'))));
    } catch { /* a damaged store is simply started again */ }
  }

  of = (i: Item): string[] => this.#known.get(i.id)?.images ?? [];

  /** Looks a playlist up when it is on screen, one at a time. */
  want(i: Item) {
    const e = this.#known.get(i.id);
    if (e && Date.now() - e.at < (e.images.length ? FRESH : EMPTY)) return;
    if (this.#waiting.some((w) => w.id === i.id)) return;
    this.#waiting.push(i);
    void this.#run();
  }
  /** Opening a playlist shows its tracks anyway, so its covers come for free. */
  learn(i: Item, rows: Item[]) {
    const images = rows.flatMap((r) => (r.artwork ? [r.artwork] : [])).slice(0, 8);
    if (images.join() !== this.of(i).join() || !this.#known.has(i.id)) this.#keep(i.id, images);
  }
  forget(id: string) {
    const e = this.#known.get(id);
    // Marked as old instead of removed, so the picture does not blink.
    if (e) this.#known = new Map(this.#known).set(id, { ...e, at: 0 });
  }

  #keep(id: string, images: string[]) {
    const next = new Map(this.#known);
    next.delete(id);
    next.set(id, { at: Date.now(), images });
    while (next.size > MOST) next.delete(next.keys().next().value!);
    this.#known = next;
    try { localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(next))); } catch { /* works without */ }
  }
  async #run() {
    if (this.#running) return;
    this.#running = true;
    let misses = 0;
    for (let i = this.#waiting[0]; i; i = this.#waiting[0]) {
      try {
        this.#keep(i.id, await this.look(i));
        misses = 0;
      } catch {
        // The page is busy or signed out. Asking on and on would not help.
        if (++misses >= 3) { this.#waiting = []; break; }
      }
      this.#waiting.shift();
    }
    this.#running = false;
  }
}
