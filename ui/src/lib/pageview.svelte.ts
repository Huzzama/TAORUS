// The desk behind a page: what is open, what plays from it, where it is scrolled, which row is being
// dragged. It draws nothing. A profile makes one in the component that shows pages, gives its scrolling
// element to `pane`, and asks lib/pages.ts for the rest.
import type { Item, Page, Section } from '../../../shared';
import { app } from './app.svelte';
import { ArtistExtras } from './artist.svelte';
import { best, filterFor, lead, starter } from './pages';
import { Reorder } from './reorder.svelte';

export class PageDesk {
  /** The element that scrolls. Another page begins at its top. */
  pane = $state<HTMLElement>();
  /** Rows that scroll sideways, by the number of their section. */
  strips = $state<Record<number, HTMLElement>>({});
  /** The page, once it is there. */
  page = $derived<Page | null>(app.page.status === 'ready' ? app.page.value : null);
  /** What the page is about. Known before the page has loaded, because the listener pressed it. */
  header = $derived<Item | null>(this.page ? this.page.header : app.route.view === 'open' ? app.route.item : null);
  isSearch = $derived(app.route.view === 'search');
  isLibrary = $derived(app.route.view === 'library');
  /** Photographs and concerts of an artist. */
  more = new ArtistExtras(() => this.header, () => this.page);
  drag = new Reorder((from, to) => { if (app.editing) app.moveInPlaylist(app.editing, from, to); });

  /** `fresh` runs for each new page: a profile clears what it kept about the last one. `step`: how much of a row one press of an arrow moves. */
  constructor(fresh?: () => void, private step = 0.85) {
    $effect(() => { void app.route; this.pane?.scrollTo(0, 0); fresh?.(); });
  }
  /** The page's own music is what plays, so its big button pauses. */
  playsHere = (p: Page) => app.playing && !!lead(p)?.items.some(app.isNow);
  start = (p: Page, mixed = false) => {
    const item = starter(p, mixed);
    if (item) void app.play(item, mixed && item === p.header);
  };
  /** The big button: plays the page's music, or pauses it. */
  press = (p: Page) => (this.playsHere(p) ? app.toggle() : this.start(p));
  best = (p: Page) => (this.isSearch ? best(p) : null);
  filterFor = (p: Page, s: Section) => (this.isSearch ? filterFor(p, s) : undefined);
  slide = (n: number, by: number) => this.strips[n]?.scrollBy({ left: by * this.strips[n].clientWidth * this.step, behavior: app.settings.reduceMotion ? 'auto' : 'smooth' });
}
