// The colours of a poster: one loud ground, words that can be read on it, and one accent that shouts.
import { apart, contrast, lightness, readable, strength, tint, vivid } from '../../media/palette';

export interface Poster {
  ground: string; words: string;
  /** Small facts. At least 4.5 to 1. */
  soft: string;
  accent: string;
  /** Words on the accent. */
  ink: string;
}
const INK = '#08080c', WHITE = '#ffffff', PALE = '#eef1f6';
const inkOn = (c: string) => (contrast(INK, c) >= contrast(WHITE, c) ? INK : WHITE);
const poster = (ground: string, words: string, accent: string): Poster => ({ ground, words, soft: readable(apart(words, WHITE) < 0.1 ? '#c9cede' : '#3a3d4a', ground, 4.6), accent, ink: inkOn(accent) });

export const HOME = poster(PALE, '#0a0a14', '#1638ff'), LIBRARY = poster('#ff6a2b', INK, '#0a0a14'), SEARCH = poster('#0a0a10', WHITE, '#dfff3a'), EXPLORE = poster('#cdb8ff', INK, '#1a22e0'), NIGHT = poster('#07030e', WHITE, '#c77dff');
const LOUD = ['#dfff3a', '#7bff2e', '#ff5a1f', '#35e0ff', '#ff7af0', '#cdb8ff', '#1a22e0', '#e0102f', '#0a0a14'];
/** The accent is the one farthest from the ground that still stands out on it. */
const loud = (ground: string) => LOUD.filter((c) => contrast(c, ground) >= 4.5).sort((a, b) => apart(b, ground) + strength(b) - apart(a, ground) - strength(a))[0] ?? WHITE;

/** `colours`: the main colours of a cover, most typical first. */
export function issue(colours: string[]): Poster {
  const [typical = PALE] = colours, real = [...colours].sort((a, b) => strength(b) - strength(a))[0] ?? PALE;
  // A black or white cover keeps its silence. The accent is loud enough.
  if (strength(real) < 0.06) return lightness(typical) > 0.6 ? poster(PALE, '#0a0a14', '#e0102f') : poster('#0a0a10', WHITE, '#dfff3a');
  const light = lightness(real) > 0.72, words = light ? INK : WHITE;
  let l = light ? Math.max(0.78, Math.min(0.88, lightness(real))) : Math.max(0.3, Math.min(0.5, lightness(real))), ground = vivid(tint(real, l), 0.26);
  while (contrast(words, ground) < 7 && l > 0.1 && l < 0.97) { l += light ? 0.015 : -0.015; ground = vivid(tint(real, l), 0.26); }
  return poster(ground, words, loud(ground));
}
/** For large player: always night, with the accent of the record. */
export function night(colours: string[]): Poster {
  const real = [...colours].sort((a, b) => strength(b) - strength(a))[0] ?? '#c77dff';
  return poster(NIGHT.ground, WHITE, strength(real) < 0.06 ? '#dfff3a' : vivid(tint(real, 0.78), 0.24));
}
export const hash = (t: string) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return h >>> 0; };
/** A picture of a person in two colours: ink, and one that belongs to this artist each time. */
const PAIRS: [string, string][] = [['#ff4a14', '#cdb8ff'], ['#3d55ff', '#dfff3a'], ['#ff2f7d', '#8dff4a'], ['#17b4ff', '#ff7a3d'], ['#b9f01c', '#ff8af2']];
export const pair = (name: string) => { const [tone, accent] = PAIRS[hash(name) % PAIRS.length]; return { tone, poster: poster('#0a0408', WHITE, accent) }; };
