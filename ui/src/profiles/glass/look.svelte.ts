// What the open page lends to the frame around it: its ground, the colours of the record, and the glass that stands on it.
import { app } from '../../lib/app.svelte';
import { coverColours } from '../../media/shelf.svelte';
import { apart, calm, contrast, lightness, strength, tint, vivid } from '../../media/palette';
import type { Cast, Glass } from './glass';

/** Where a page stands. */
export interface Room { ground: string; ink: string; dark: boolean }
export const PAPER: Room = { ground: '#eeedeb', ink: '#0b0b0d', dark: false }, NIGHT: Room = { ground: '#08080a', ink: '#f6f5f3', dark: true };
/** The colours of a record: three for its liquid, a quiet ground, and a signal that can be seen on both grounds. */
export interface Tint { liquid: [deep: string, mid: string, light: string]; room: Room; spot: string; on: string }
export const PEARL: Tint = { liquid: ['#3d4450', '#a9b3c4', '#f4f6fb'], room: { ground: '#eceef1', ink: '#0b0b0d', dark: false }, spot: '#5b6cff', on: '#ffffff' };

export function tinted(colours: string[]): Tint {
  const real = [...colours].sort((a, b) => strength(b) - strength(a))[0];
  if (!real || strength(real) < 0.045) return PEARL;
  const main = strength(colours[0]) > 0.06 ? colours[0] : real, other = [...colours].sort((a, b) => apart(tint(b, 0.6), tint(main, 0.6)) - apart(tint(a, 0.6), tint(main, 0.6)))[0];
  const spot = vivid(tint(real, 0.62), 0.19);
  return { liquid: [vivid(tint(main, 0.44), 0.13), vivid(tint(main, 0.66), 0.15), vivid(tint(strength(other) > 0.04 ? other : main, 0.92), 0.06)], room: { ground: calm(tint(main, 0.94), 0.026), ink: '#0b0b0d', dark: false }, spot, on: contrast(spot, '#ffffff') > 3.4 ? '#ffffff' : '#0b0b0d' };
}
/** Words that stand directly on the liquid. */
export const over = (t: Tint) => (lightness(t.liquid[1]) > 0.6 ? '#0b0b0d' : '#ffffff');

const known = new Map<string, Tint>();
export async function tintOf(url: string | null | undefined): Promise<Tint> {
  if (!url) return PEARL;
  let t = known.get(url);
  if (!t) { t = tinted(await coverColours(url).catch(() => [])); if (known.size > 200) known.delete(known.keys().next().value!); known.set(url, t); }
  return t;
}
export const knownTint = (url: string | null | undefined) => (url ? known.get(url) : undefined);

class Look {
  glass = $state.raw<Glass | null>(null);
  room = $state.raw<Room>(PAPER);
  song = $state.raw<Tint>(PEARL);
  page = $state.raw<Cast>({});
  /** The glass of the large player and of the full screen. Each has a place of its own: one still fades away while the
   *  other already stands there, and the one that leaves must not take away what belongs to the one that came. */
  held = $state.raw<{ player?: Cast; full?: Cast }>({});
  hold(which: 'player' | 'full', cast: Cast | undefined) { this.held = { ...this.held, [which]: cast }; }
  /** What the pointer is on. One pane of glass goes from one to the next. */
  focus = $state.raw<HTMLElement | null>(null);
  stands = false;
  /** Where somebody pressed last. The next page opens from there. */
  pressed = { x: innerWidth / 2, y: innerHeight / 2, when: 0 };
  /** The lens through which a page opens: where, and how large it is now. */
  opening: (() => { x: number; y: number; r: number } | null) | null = null;
  soil = (ms?: number) => this.glass?.soil(ms);
  wake = (ms?: number) => this.glass?.wake(ms);
}
export const look = new Look();
export const still = () => app.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
export const number = (s: string) => { let n = 7; for (const c of s) n = (n * 31 + c.codePointAt(0)!) >>> 0; return n; };
/** Drops that hang together. Each is a place in the element and a radius, as parts of its width and height. */
export const drops = (el: HTMLElement, all: [x: number, y: number, r: number][], melt = 0.075, ride = 0) => {
  const r = el.getBoundingClientRect();
  if (!r.width || r.bottom < -80) return null;
  // In a narrow place they are as small as the place asks for.
  const unit = Math.min(r.height, r.width * 0.9);
  return all.map(([x, y, s]) => ({ x: r.left + r.width * x, y: r.top + r.height * y, w: 0, h: 0, r: s * unit, melt: melt * unit, drift: 3 + s * 60, ride, quick: 0.62 }));
};
