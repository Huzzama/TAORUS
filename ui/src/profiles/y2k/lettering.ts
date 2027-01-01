// Mixed lettering: one word from letters of several worlds. It stays text, and the same words always look the same.
import { hash } from './colour';

export interface Cut { family: string; weight: number; /** Compared with the others at the same size. */ size: number }
export const CUTS = {
  fraktur: { family: 'UnifrakturCook', weight: 700, size: 1.3 }, block: { family: 'Stalinist One', weight: 400, size: 0.74 }, serif: { family: 'Bodoni Moda Variable', weight: 800, size: 1.08 },
  pixel: { family: 'Silkscreen', weight: 400, size: 0.98 }, wide: { family: 'Michroma', weight: 400, size: 0.94 }, plain: { family: 'Saira Variable', weight: 800, size: 1.05 },
} satisfies Record<string, Cut>;
type Kind = keyof typeof CUTS;
export interface Letter { char: string; cut: Cut }

/** All of these letters are in every one of the fonts. */
const KNOWN = /^[A-Za-z0-9]$/;
/** Signs and letters with accents are only in the two quiet ones. */
const LATIN = /^[\u0020-\u024f\u1e00-\u1eff\u2010-\u2026]$/u;
const SHARE: [Kind, number][] = [['serif', 0.4], ['wide', 0.66], ['block', 0.8], ['fraktur', 0.91], ['pixel', 1]];
/** Above this, a name is read and not looked at, so only the first letters are wild. */
const LONG = 26;

/** A word of letters, or a whole piece that must not be cut, such as Arabic. */
export function letters(word: string, text: string): Letter[] {
  if (![...word].every((c) => LATIN.test(c))) return [{ char: word, cut: CUTS.plain }];
  const all: Letter[] = [], long = text.length > LONG;
  let h = hash(`${text}/${word}`), before: Kind | '' = '';
  const next = () => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; return (h % 1000) / 1000; };
  [...word].forEach((char, n) => {
    let kind: Kind = 'serif';
    if (KNOWN.test(char)) {
      if (n === 0) kind = next() < 0.6 ? 'fraktur' : 'block';
      else if (!long) { const at = next(); kind = SHARE.find(([, to]) => at < to)![0]; }
      // A capital inside a word cannot be read in blackletter, and the pixel font has no small letters.
      if (n > 0 && kind === 'fraktur' && /[A-Z0-9]/.test(char)) kind = 'block';
      if (kind === 'pixel' && /[il1IoO0]/.test(char)) kind = 'wide';
      if (kind === before && !long && kind !== 'serif') kind = 'serif';
    }
    before = kind;
    all.push({ char, cut: CUTS[kind] });
  });
  return all;
}
