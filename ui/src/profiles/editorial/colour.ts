// The colours of one record: a field for the whole page, and words on it.
// Everything is measured against the field, so it stays readable whatever the cover brings.
import { calm, contrast, lightness, readable, shade, strength, tint } from '../../media/palette';

export interface Issue {
  field: string;
  /** Titles and text. At least 7 to 1, because the thin strokes of a large title need more than its size suggests. */
  words: string;
  /** Years, labels and other small facts. At least 4.5 to 1. */
  soft: string;
}
export const PAPER = '#ecebe7', INK = '#141312';
/** Below this, a colour looks grey. */
const GREY = 0.035;
/** From here on a colour is what people would remember of the cover. */
const REAL = 0.085;

/** `colours`: the main colours of the cover, most typical first. */
export function issue(colours: string[]): Issue {
  const [typical = PAPER, ...rest] = colours, all = [typical, ...rest];
  // The most typical colour leads, unless it is grey and the cover has a real colour to offer.
  // A pale brown from skin or wood is no reason to turn a black or white cover brown: it only tints it.
  const typicalGrey = strength(typical) < GREY * 1.6, real = [...all].sort((a, b) => strength(b) - strength(a))[0];
  let field = !typicalGrey ? typical : strength(real) < REAL && strength(typical) >= GREY / 2 ? typical : strength(real) >= REAL ? real : tint(calm(real, GREY * 0.7), lightness(typical));
  // Neither glaring nor a hole: a whole window of it has to be looked at for an hour.
  const l = lightness(field), grey = strength(field) < GREY;
  field = tint(field, Math.min(grey ? 0.93 : 0.86, Math.max(grey ? 0.2 : 0.27, l)));
  // A strong colour over a whole window tires the eyes, and a light one sooner than a dark one.
  field = calm(field, lightness(field) > 0.62 ? 0.125 : 0.165);
  // Light words suit most fields. Those of middle brightness move until light words can be read.
  const light = lightness(field) < 0.63;
  const near = shade(field, light ? 0.965 : 0.17);
  while (light && contrast(near, field) < 7) field = tint(field, lightness(field) - 0.02);
  while (!light && contrast(near, field) < 7 && lightness(field) < 0.9) field = tint(field, lightness(field) + 0.02);
  const words = readable(near, field, 7);
  const soft = readable(shade(field, light ? 0.87 : 0.32), field, 4.6);
  return { field, words, soft };
}
