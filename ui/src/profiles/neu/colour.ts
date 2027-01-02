// One lamp, two materials: porcelain by day and graphite for the full screen. Colour is never painted on. It is a
// light below the surface, taken from the cover of a record, and it is seen where the surface opens.
import { apart, calm, contrast, lightness, readable, strength, tint, vivid } from '../../media/palette';

export interface Room { ground: string; ink: string; soft: string; dark: boolean }
export const PORCELAIN: Room = { ground: '#e4e7ee', ink: '#222a37', soft: '#4f596b', dark: false }, GRAPHITE: Room = { ground: '#23262e', ink: '#f1f3f8', soft: '#b4bbc9', dark: true };
/** `lamp`: the light itself. `on`: what can be read on it. `live`: the same colour for small signs, on porcelain and on graphite. */
export interface Tint { lamp: string; on: string; live: [day: string, night: string]; room: Room }
const made = (lamp: string, ground: string): Tint => ({ lamp, on: contrast(lamp, '#ffffff') > 3.6 ? '#ffffff' : '#12161f', live: [readable(lamp, ground, 4.6), readable(lamp, GRAPHITE.ground, 4.6)], room: { ...PORCELAIN, ground } });
export const PLAIN = made('#ff7a1a', PORCELAIN.ground);

export function tinted(colours: string[]): Tint {
  const real = [...colours].sort((a, b) => strength(b) - strength(a))[0];
  if (!real || strength(real) < 0.045) return PLAIN;
  const lamp = vivid(tint(real, Math.min(0.7, Math.max(0.58, lightness(real)))), 0.19), main = colours.find((c) => strength(c) > 0.05 && apart(c, '#ffffff') > 0.05) ?? real;
  return made(lamp, tint(calm(main, 0.014), 0.925));
}
