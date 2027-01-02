// What the page that is open lends to the frame around it.
import { app } from '../../lib/app.svelte';
import { DARK, type Pair } from './colour';

class Look {
  page = $state.raw<Pair>(DARK);
  /** Where the player and the places stand, when a page does not want them at the left edge. */
  spot = $state.raw<{ x: number; w: number } | null>(null);
  /** The interface stands. What opens from now on arrives with a movement. */
  stands = false;
}
export const look = new Look();
export const still = () => app.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The sign that was pressed travels to the page it opens. */
export interface Place { left: number; top: number; width: number; height: number }
let last: { id: string; at: Place; when: number } | null = null;
const FRESH_MS = 1500;
export function leave(id: string, el: Element | null | undefined) {
  const r = el?.getBoundingClientRect();
  last = r && r.width > 0 && r.bottom > 0 && r.top < innerHeight ? { id, at: { left: r.left, top: r.top, width: r.width, height: r.height }, when: performance.now() } : null;
}
export const pending = (id: string) => (last?.id === id && performance.now() - last.when < FRESH_MS ? last.at : null);
