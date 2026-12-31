// The ten ways a record can be pressed, which of them an album gets, and in which
// colours. Only numbers and colours are decided here. `pressing.ts` paints them,
// and `objects/shaders.ts` gives them grooves, light, depth and glitter.
//
//   album -> palette -> what the listener allows -> seed -> finish -> colours
//
// The same design and the same settings always give the same record.
import type { MediaSettings, VinylFinish } from '../../../shared';
import { random, type Design } from './design';
import { apart, blend, ink, lightness, shade, strength, tint } from './palette';

export const FINISHES: { id: VinylFinish; name: string; about: string }[] = [
  { id: 'solid', name: 'Solid Color', about: 'One opaque color' },
  { id: 'translucent', name: 'Translucent', about: 'Tinted, and light passes through' },
  { id: 'smoke', name: 'Smoke', about: 'Clouds inside clear vinyl' },
  { id: 'marble', name: 'Marble', about: 'Colors that flowed together' },
  { id: 'splatter', name: 'Splatter', about: 'Splashes on a plain color' },
  { id: 'split', name: 'Split', about: 'Two halves' },
  { id: 'pinwheel', name: 'Pinwheel', about: 'Sectors around the middle' },
  { id: 'picture', name: 'Picture Disc', about: 'The album cover, printed' },
  { id: 'glitter', name: 'Glitter', about: 'Flakes that catch the light' },
  { id: 'tricolor', name: 'Tri-Color', about: 'Three large fields' },
];
export const EVERY = FINISHES.map((f) => f.id);

/** What a record is made of. The ground comes first, and each finish says below how many colours it uses. */
export interface Dress { finish: VinylFinish; colours: string[]; seed: number }

const GREY = 0.035;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const within = (c: string, a: number, b: number) => { const l = lightness(c); return l < a || l > b ? tint(c, clamp(l, a, b)) : c; };

/** How well a colour of the cover does as the colour of a whole record. The most common one is not always it. */
function carries(colour: string, rank: number): number {
  const l = lightness(colour);
  return [1, 0.8, 0.62, 0.5][rank] * (0.2 + Math.min(strength(colour), 0.16) * 6) * (l < 0.32 ? 0.45 : l > 0.93 ? 0.7 : 1);
}
/** The colours of a cover as pigments, the best one for a whole record first. */
export function pigments(d: Design): string[] {
  const [first, ...rest] = d.colours.map((colour, n) => ({ colour, score: carries(colour, n) })).sort((x, y) => y.score - x.score).map((x) => x.colour);
  // The grooves take some light away, so a dark ground starts a little lighter. A grey one stays grey.
  return [lightness(first) < 0.5 ? tint(first, strength(first) > GREY ? 0.5 : 0.44) : first, ...rest];
}

/** This colour, or the lighter or darker relative of it that stands out most from the others. */
function clear(colour: string, from: string[], gap: number): string {
  const off = (c: string) => Math.min(...from.map((x) => apart(c, x)));
  if (off(colour) >= gap) return colour;
  return [0.93, 0.8, 0.66, 0.52, 0.38, 0.25].map((l) => tint(colour, l)).reduce((a, b) => (off(b) > off(a) ? b : a));
}
/** A colour that the cover really has, as long as it can be told from the others. Only then a relative of one. */
function next(rest: string[], from: string[], gap: number): string {
  const off = (c: string) => Math.min(...from.map((x) => apart(c, x))), far = rest.reduce((a, b) => (off(b) > off(a) ? b : a));
  return rest.find((c) => off(c) >= gap) ?? (off(far) >= gap * 0.55 ? far : clear(rest[0], from, gap));
}

/** The colours of one finish, moved apart where the cover's own ones are too alike to be told from each other. */
export function coloursFor(finish: VinylFinish, all: string[], seed: number): string[] {
  const [a, ...rest] = all, pick = random(seed ^ 0x2b7e15);
  const more = (ground: string, count: number, gap: number) => { const out = [ground]; while (out.length <= count) out.push(next(rest.filter((c) => !out.includes(c)).concat(rest[0]), out, gap)); return out; };
  switch (finish) {
    case 'solid': case 'picture': return [a];
    case 'translucent': return [within(a, 0.52, 0.8)];
    case 'smoke': {
      // Clear vinyl with a hint of the colour, and the pigment that hangs in it.
      const base = within(a, 0.66, 0.84), cloud = next(rest, [base], 0.26);
      return [base, Math.abs(lightness(cloud) - lightness(base)) > 0.2 ? cloud : tint(cloud, lightness(base) > 0.72 ? 0.36 : 0.95), tint(a, 0.4)];
    }
    case 'marble': return more(a, 2, 0.17);
    case 'splatter': {
      const base = within(a, 0.56, 1), out = more(base, 3, 0.2);
      // A splash the ground's own brightness flickers at its edge instead of standing out.
      return [base, ...out.slice(1).map((c) => (Math.abs(lightness(c) - lightness(base)) > 0.16 ? c : tint(c, lightness(base) > 0.72 ? 0.42 : 0.94)))];
    }
    case 'split': return more(a, 1, 0.24);
    case 'pinwheel': return more(a, 2, 0.2);
    case 'tricolor': return more(a, 2, 0.24);
    case 'glitter': {
      // Silver, gold, a lighter relative of the record itself, or all of them.
      const own = clear(tint(a, 0.86), [a], 0.25), kinds = [['#e4e6ea', '#c2c7cf', '#ffffff'], ['#f0cf7a', '#d9a842', '#fff0c0'], [own, tint(a, 0.95), '#f2f2f4'], [own, '#f0cf7a', next(rest, [a], 0.25)]];
      return [within(a, 0.34, 0.62), ...kinds[Math.floor(pick() * kinds.length)]];
    }
  }
}

/** How readily these colours take each finish. Never 0: a finish that is the only one allowed is always possible. */
function suits(finish: VinylFinish, all: string[], cover: boolean): number {
  const [a, b, c] = all, clean = (x: string, y: string) => strength(blend(x, y)) > 0.5 * Math.min(strength(x), strength(y)) || Math.min(strength(x), strength(y)) < GREY;
  switch (finish) {
    case 'picture': return cover ? 0.8 : 0;
    case 'translucent': return strength(a) > 0.06 ? 1.2 : 0.4;
    // Melted together, opposite colours turn to mud between them.
    case 'marble': return clean(a, b) ? 1.2 : 0.4;
    case 'split': return apart(a, b) > 0.24 ? 1 : 0.5;
    case 'pinwheel': return apart(a, b) > 0.2 ? 0.9 : 0.4;
    case 'tricolor': return Math.min(apart(a, b), apart(a, c), apart(b, c)) > 0.2 ? 1.1 : 0.3;
    case 'splatter': return lightness(a) > 0.55 ? 1.1 : 0.7;
    default: return 1;
  }
}

/**
 * Chooses among the finishes that are switched on. Each one draws a number of its
 * own from the album's seed and the highest wins. So switching off a finish only
 * changes the albums that had it, and no other record in the collection.
 */
export function choose(d: Design, on: VinylFinish[], cover: boolean): VinylFinish | null {
  const all = pigments(d);
  let best: VinylFinish | null = null, most = -1;
  for (const f of EVERY) {
    if (!on.includes(f)) continue;
    const w = suits(f, all, cover), n = w && random(d.seed ^ Math.imul(EVERY.indexOf(f) + 1, 0x9e3779b1))() ** (1 / w);
    if (n > most) { most = n; best = f; }
  }
  // A picture disc without a picture is no picture disc.
  return best === 'picture' && !cover ? null : best;
}

const COLOUR = /^#[0-9a-f]{6}$/i;
export type Mode = 'custom' | 'album' | 'black';
type Wish = Pick<MediaSettings, 'custom' | 'finish' | 'colour' | 'finishes' | 'always'>;
export const modeOf = (m: Wish): Mode => (m.custom ? 'custom' : m.finish === 'black' ? 'black' : 'album');

/** What the listener's settings make of this album. Null is a plain black record. */
export function dress(d: Design, m: Wish, cover: boolean): Dress | null {
  const mode = modeOf(m), all = pigments(d), make = (finish: VinylFinish): Dress => ({ finish, colours: coloursFor(finish, all, d.seed), seed: d.seed });
  if (mode === 'black') return null;
  const plain = (): Dress => (m.colour && COLOUR.test(m.colour) ? { finish: 'solid', colours: [m.colour.toLowerCase()], seed: d.seed } : make('solid'));
  if (mode === 'custom') return plain();
  // One that the listener insists on counts even when it is not among the others.
  if (m.always) return m.always === 'picture' && !cover ? plain() : make(m.always);
  const f = choose(d, m.finishes, cover);
  return f ? make(f) : plain();
}

/** Paper for the round label: the sleeve's own, or one of the cover's other colours when it would not stand out from the record. */
export function labelFor(d: Design, worn: Dress | null): { ground: string; ink: string } {
  const near = worn ? worn.colours.slice(0, worn.finish === 'glitter' || worn.finish === 'splatter' ? 1 : undefined) : ['#141416'];
  const off = (c: string) => Math.min(...near.map((x) => apart(c, x)));
  if (off(d.ground) >= 0.2) return { ground: d.ground, ink: d.ink };
  const papers = d.colours.flatMap((c) => [0.92, 0.27, 0.7, 0.5, 0.97, 0.14].map((l) => shade(c, l))), ground = papers.find((c) => off(c) >= 0.24) ?? papers.reduce((a, b) => (off(b) > off(a) ? b : a));
  return { ground, ink: ink(ground) };
}
