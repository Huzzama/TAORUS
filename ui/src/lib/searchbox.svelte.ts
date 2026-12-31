// How a search box behaves. Each profile draws its own box and menu around it.
import type { Item, SuggestedSearch, Suggestions } from '../../../shared';
import { app } from './app.svelte';

export type Entry = { kind: 'search'; search: SuggestedSearch } | { kind: 'item'; item: Item };
const NONE: Suggestions = { searches: [], items: [] };
const KEEP_MS = 3 * 60_000;

export class SearchBox {
  query = $state('');
  /** The menu is allowed to show. It does when there is something to say. */
  open = $state(false);
  status: 'idle' | 'loading' | 'ready' | 'error' = $state('idle');
  found: Suggestions = $state.raw(NONE);
  /** The highlighted entry, or -1 for what was typed. */
  at = $state(-1);
  field: HTMLInputElement | undefined = $state();

  entries: Entry[] = $derived([
    ...this.found.searches.map((search): Entry => ({ kind: 'search', search })),
    ...this.found.items.map((item): Entry => ({ kind: 'item', item })),
  ]);
  /** The arrow keys put a proposed search in the box, as both services do. */
  shown = $derived.by(() => { const e = this.entries[this.at]; return e?.kind === 'search' ? e.search.text : this.query; });
  visible = $derived(this.open && (this.entries.length > 0 || (this.query.trim() !== '' && this.status !== 'idle')));

  #timer = 0;
  #turn = 0;
  #kept = new Map<string, { at: number; found: Suggestions }>();

  /** `pause`: how long typing must rest before the provider is asked. */
  constructor(readonly pause: number, readonly limit = Infinity) {}

  /** Follows the page on screen, unless the listener is typing. */
  follow(text: string) {
    if (document.activeElement !== this.field || !this.open) this.query = text;
  }
  type(text: string) {
    this.query = text;
    this.open = true;
    this.at = -1;
    this.#ask();
  }
  focus() {
    this.open = true;
    this.at = -1;
    this.#ask(0);
  }
  close() {
    this.open = false;
    this.at = -1;
    this.#turn++;
    clearTimeout(this.#timer);
    if (this.status === 'loading') this.status = 'idle';
  }
  clear() {
    this.query = '';
    this.found = NONE;
    this.status = 'idle';
    this.field?.focus();
    this.focus();
  }

  #ask(pause = this.pause) {
    clearTimeout(this.#timer);
    const query = this.query.trim(), provider = app.core.active, key = `${provider} ${query}`, turn = ++this.#turn;
    const have = this.#kept.get(key);
    if (have && Date.now() - have.at < KEEP_MS) {
      this.found = have.found;
      this.status = 'ready';
      return;
    }
    // Older suggestions stay until new ones arrive, so the menu does not flicker.
    if (!query) this.found = NONE;
    this.status = 'loading';
    this.#timer = window.setTimeout(async () => {
      try {
        const all = await app.suggest(query);
        const found = { searches: all.searches, items: all.items.slice(0, this.limit) };
        if (query) this.#kept.set(key, { at: Date.now(), found });
        if (this.#kept.size > 60) this.#kept.delete(this.#kept.keys().next().value!);
        if (turn !== this.#turn) return;
        this.found = found;
        this.at = -1;
        this.status = 'ready';
      } catch {
        if (turn !== this.#turn) return;
        this.found = NONE;
        this.status = 'error';
      }
    }, pause);
  }

  submit() {
    const chosen = this.entries[this.at];
    if (this.open && chosen) return this.choose(chosen);
    if (!this.query.trim()) return;
    this.close();
    this.field?.blur();
    app.search(this.query);
  }
  choose(entry: Entry) {
    this.close();
    this.field?.blur();
    if (entry.kind === 'search') {
      this.query = entry.search.text;
      app.search(entry.search.text);
    } else app.activate(entry.item);
  }
  async forget(search: SuggestedSearch) {
    if (!(await app.forgetSearch(search))) return;
    this.#kept.clear();
    this.found = { ...this.found, searches: this.found.searches.filter((s) => s !== search) };
    this.at = -1;
  }

  keys = (e: KeyboardEvent) => {
    if (e.isComposing) return;
    const last = this.entries.length - 1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!this.visible) return this.focus();
      this.at = e.key === 'ArrowDown' ? (this.at >= last ? -1 : this.at + 1) : this.at < 0 ? last : this.at - 1;
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (this.visible) this.close();
      else if (this.query) this.clear();
      else this.field?.blur();
    } else if (e.key === 'Tab') this.close();
  };
  /** Closes when the focus or a press goes elsewhere. */
  leave = (e: FocusEvent) => {
    if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) this.close();
  };
}

/** Splits a proposal into the part already typed and the rest. Accents may differ. */
export function typed(proposal: string, query: string): [string, string] {
  const fold = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const want = fold(query.trim());
  if (!want || !fold(proposal).startsWith(want)) return ['', proposal];
  let end = 0;
  for (const c of proposal) {
    if (fold(proposal.slice(0, end)).length >= want.length) break;
    end += c.length;
  }
  return [proposal.slice(0, end), proposal.slice(end)];
}
