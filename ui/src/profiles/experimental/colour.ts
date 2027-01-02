// The colours of this profile. Each record wears one of eight sets, the one nearest to its cover.
// The cover decides, but the colours stay ours, so every pair of ground and words is known to be readable.
import { apart, contrast, lightness, strength, tint, vivid } from '../../media/palette';

export interface Pair {
  name: string;
  field: string;
  /** Words and signs on the field. At least 4.5 to 1. */
  ink: string;
  /** The second signal: play, the record in a sign, the line that is sung. */
  spot: string;
  /** What stands on the spot. */
  on: string;
}
const INK = '#151517', BONE = '#d9d9d7';
export const PAIRS: Pair[] = [
  { name: 'lime', field: '#bfff33', ink: '#2e1246', spot: '#f75026', on: INK },
  { name: 'orange', field: '#f75026', ink: INK, spot: BONE, on: INK },
  { name: 'violet', field: '#a08bf5', ink: '#1c1c2c', spot: '#f75026', on: INK },
  { name: 'pink', field: '#f1416b', ink: INK, spot: BONE, on: INK },
  { name: 'blue', field: '#5b78f5', ink: INK, spot: '#bfff33', on: INK },
  { name: 'green', field: '#47ff8a', ink: INK, spot: '#8f9dff', on: INK },
];
export const PALE: Pair = { name: 'bone', field: BONE, ink: INK, spot: '#f75026', on: INK };
export const DARK: Pair = { name: 'black', field: '#09090a', ink: '#f4f2cc', spot: '#f75026', on: INK };
const pure = (h: string) => vivid(tint(h, 0.7), 0.12);

/** `colours`: the main colours of the cover, most typical first. */
export function wear(colours: string[]): Pair {
  const [typical = BONE] = colours, real = [...colours].sort((a, b) => strength(b) - strength(a))[0] ?? typical;
  if (strength(real) < 0.06) return lightness(typical) > 0.55 ? PALE : DARK;
  // Only which colour it is counts here. How light or strong the cover made it does not.
  const c = pure(strength(typical) > 0.075 ? typical : real);
  return [...PAIRS].sort((a, b) => apart(pure(a.field), c) - apart(pure(b.field), c))[0];
}
/** For what has no cover: always the same one for the same name. */
export const lot = (n: number): Pair => PAIRS[n % PAIRS.length];
/** The colour of a sign that stands on black. */
export const onBlack = (p: Pair) => (contrast(p.field, '#09090a') > 4 ? p.field : p.ink);
