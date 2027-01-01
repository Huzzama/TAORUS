// What the open page lends to the frame around it: its colours, and the metal that stands on it.
import { app } from '../../lib/app.svelte';
import { HOME, NIGHT, type Poster } from './colour';
import type { Actor } from './stage/chrome';

class Look {
  page = $state.raw<Poster>(HOME);
  player = $state.raw<Poster>(NIGHT);
  /** The metal of the page, by a name of its own. */
  metal = $state.raw<Record<string, Actor>>({});
  /** The metal of the large player. */
  held = $state.raw<Record<string, Actor>>({});
  /** Something lies under the places, so they need a ground. */
  scrolled = $state(false);
  /** A page of lists. The words behind the player fade, because nothing else keeps them apart. */
  plain = $state(true);
  now = $derived(app.nowPlaying || app.fullscreen ? this.player : this.page);
  /** Something moved on the page, so the metal has to follow. Set by the shell. */
  stir = (_ms?: number) => {};
}
export const look = new Look();
/** The player is smaller in a small window, and its pieces keep their places. */
export const dock = (wide: number) => Math.min(1, Math.max(0.7, wide / 1640), (wide - 8) / 820);
export const still = () => app.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
