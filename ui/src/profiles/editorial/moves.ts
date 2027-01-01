// How pages, the large player and its parts come and go. Only opacity and position move, so the browser can
// do it beside its other work, and nothing here waits for the music or makes it wait.
import type { TransitionConfig } from 'svelte/transition';
import { app, type Route } from '../../lib/app.svelte';
import { still } from './flight';

/** Fast start and a long rest. */
const settle = (t: number) => 1 - (1 - t) ** 4;
const both = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/** The places from left to right, as they stand in the navigation. What is opened lies behind them. */
const ORDER = ['home', 'explore', 'library', 'search', 'open'];
const rank = (r: Route) => ORDER.indexOf(r.view) + (r.view === 'library' ? app.provider.info.library.indexOf(r.section) / 100 : 0);
/** From which side the next page comes: 1 from the right, -1 from the left. */
export const side = (from: Route, to: Route, back: boolean): 1 | -1 => (back || rank(to) < rank(from) ? -1 : 1);

/** A page that goes. It gives way before the next one is seen, so that two headings never lie on each other. It takes no more clicks. */
export function away(el: HTMLElement, by: () => number): TransitionConfig {
  el.inert = true;
  el.style.zIndex = '1';
  const far = still() ? 0 : by() * -26;
  return { duration: 140, css: (t, u) => `opacity: ${t}; transform: translateX(${far * settle(u)}px)` };
}
/** What is replaced inside a page. */
export const cross = (_: HTMLElement): TransitionConfig => ({ duration: 120, css: (t) => `opacity: ${t}` });

/** The large player rises from the player line and sinks back into it. A film lies above every page and cannot move with one. */
export function sheetUp(_: HTMLElement): () => TransitionConfig {
  return () => {
    const opens = app.nowPlaying;
    if (app.video && !opens) return { duration: 0 };
    if (still()) return { duration: 160, css: (t) => `opacity: ${t}` };
    return opens ? { duration: 620, easing: settle, css: (t, u) => `transform: translateY(${u * 100}%)` } : { duration: 380, easing: both, css: (t, u) => `transform: translateY(${u * 100}%)` };
  };
}
