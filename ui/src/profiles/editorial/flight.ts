// A cover that is pressed travels to the page it opens, and back again. The page asks where it came from.
// This is only for this profile. The change between profiles is lib/stage.ts, whose spring it uses.
import { app } from '../../lib/app.svelte';
import { spring } from '../../lib/stage';
import profile from './profile';

export interface Place { left: number; top: number; width: number; height: number }
let last: { id: string; at: Place; when: number; el: HTMLElement } | null = null;
/** A place is only good for what follows at once. */
const FRESH_MS = 1500;

export const still = () => app.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
export function leave(id: string, el: HTMLElement | null | undefined) {
  const r = el?.getBoundingClientRect();
  last = el && r && r.width > 0 && r.bottom > 0 && r.top < innerHeight ? { id, at: { left: r.left, top: r.top, width: r.width, height: r.height }, when: performance.now(), el } : null;
}
/** Something was pressed just now and its page has not come yet. */
export const pending = () => !!last && performance.now() - last.when < FRESH_MS;
/** The cover leaves its old page, which is still seen for a moment. It must not be there twice. */
export function lift() { if (last && pending() && !still()) last.el.style.opacity = '0'; }
export function arrive(id: string): Place | null {
  const l = last;
  if (!l || l.id !== id) return null;
  last = null;
  return performance.now() - l.when < FRESH_MS ? l.at : null;
}
/** For a cover in a list: coming back from its page, it travels to its old place, once the page stands where it was left. */
export const returns = (id: string) => (el: HTMLElement) => queueMicrotask(() => { const from = el.isConnected ? arrive(id) : null; if (from) fly(el, from); });
/** Starts an element where another one stood and lets it settle in its own place. */
export function fly(el: HTMLElement, from: Place): Animation | null {
  if (still()) return null;
  const to = el.getBoundingClientRect(), { easing, duration } = spring(profile.motion);
  if (!to.width || !to.height) return null;
  // Above everything on its way, whatever comes later in the page.
  const { position, zIndex } = el.style;
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.style.zIndex = '3';
  const way = el.animate([
    { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`, transformOrigin: '0 0' },
    { transform: 'none', transformOrigin: '0 0' },
  ], { duration, easing });
  way.finished.catch(() => {}).finally(() => Object.assign(el.style, { position, zIndex }));
  return way;
}
