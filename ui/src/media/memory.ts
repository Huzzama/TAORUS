// What TAORUS remembers about albums it has drawn.
//  - Recent: everything about the last ten albums, in memory only.
//  - Designs: a few numbers per album, on disk, only while the listener wants
//    designs to stay the same.
import { isDesign, type Design } from './design';

export const RECENT = 10;
/** Even a recent album is let go after this long without being used. */
export const KEEP = 45 * 60_000;

/** Holds the most recent entries and tidies up after the ones that leave. */
export class Recent<T> {
  #all = new Map<string, { at: number; value: T }>();
  constructor(private free: (value: T, key: string) => void, private most = RECENT, private keep = KEEP, private now: () => number = Date.now) {}

  get size() { return this.#all.size; }
  get(key: string): T | undefined {
    this.sweep(key);
    const e = this.#all.get(key);
    if (!e) return undefined;
    this.#all.delete(key);
    this.#all.set(key, { at: this.now(), value: e.value });
    return e.value;
  }
  set(key: string, value: T) {
    const old = this.#all.get(key);
    this.#all.delete(key);
    if (old && old.value !== value) this.free(old.value, key);
    this.#all.set(key, { at: this.now(), value });
    this.sweep(key);
  }
  /** Drops what is too old or too much. What is on screen, `except`, always stays. */
  sweep(except?: string) {
    for (const [k, e] of this.#all) {
      if (k !== except && (this.#all.size > this.most || this.now() - e.at > this.keep)) { this.#all.delete(k); this.free(e.value, k); }
    }
  }
  clear(except?: string) {
    for (const [k, e] of [...this.#all]) if (k !== except) { this.#all.delete(k); this.free(e.value, k); }
  }
}

const STORE = 'taorus.designs.v1', MOST = 2000;
export class Designs {
  #all = new Map<string, Design>();
  constructor() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, unknown>;
      this.#all = new Map(Object.entries(raw).filter((e): e is [string, Design] => isDesign(e[1])));
    } catch { /* a damaged store is simply started again */ }
  }
  get size() { return this.#all.size; }
  get = (key: string) => this.#all.get(key);
  keep(key: string, d: Design) {
    this.#all.delete(key);
    this.#all.set(key, d);
    while (this.#all.size > MOST) this.#all.delete(this.#all.keys().next().value!);
    try { localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(this.#all))); } catch { /* works without */ }
  }
  clear() {
    this.#all.clear();
    try { localStorage.removeItem(STORE); } catch { /* nothing to remove */ }
  }
}
