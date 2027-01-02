// The shapes of Material 3 Expressive, drawn here anew from simple functions: how far the edge is from the middle in
// each direction. All of them have the same number of points, so one turns into any other by itself.
const POINTS = 144, TURN = Math.PI * 2;
type Edge = (a: number) => number;
const wavy = (n: number, deep: number, turn = 0): Edge => (a) => 1 - deep + deep * Math.cos(n * (a + turn));
/** Any figure that can be described by what lies inside it. */
const solid = (inside: (x: number, y: number) => boolean): Edge => (a) => {
  let lo = 0, hi = 1.5;
  for (let i = 0; i < 22; i++) { const r = (lo + hi) / 2; if (inside(Math.cos(a) * r, Math.sin(a) * r)) lo = r; else hi = r; }
  return lo;
};
const box = (x: number, y: number, w: number, h: number, r: number) => { const dx = Math.max(0, Math.abs(x) - w + r), dy = Math.max(0, Math.abs(y) - h + r); return Math.hypot(dx, dy) <= r && Math.abs(x) <= w && Math.abs(y) <= h; };
const FIGURES = {
  circle: () => 1,
  square: solid((x, y) => box(x, y, 1, 1, 0.3)),
  cookie4: wavy(4, 0.11, Math.PI / 4), cookie6: wavy(6, 0.07, Math.PI / 6), cookie9: wavy(9, 0.05), cookie12: wavy(12, 0.035),
  sunny: (a: number) => 0.86 + 0.14 * Math.cos(8 * a) ** 3,
  clover: (a: number) => 0.66 + 0.34 * Math.abs(Math.cos(2 * (a + Math.PI / 4))) ** 0.55,
  flower: (a: number) => 0.78 + 0.22 * Math.abs(Math.cos(4 * a)) ** 0.7,
  burst: (a: number) => { const t = Math.abs(((((a * 12) / TURN) % 1) + 1) % 1 * 2 - 1); return 0.8 + 0.2 * t; },
  arch: solid((x, y) => (y < 0 ? Math.hypot(x, y) <= 1 : box(x, y, 1, 1, 0.3))),
  slant: solid((x, y) => box(x + y * 0.2, y, 0.8, 1, 0.26)),
  pill: solid((x, y) => { const u = (x + y) / Math.SQRT2, v = (x - y) / Math.SQRT2; return Math.hypot(Math.max(0, Math.abs(v) - 0.36), u) <= 0.72; }),
  gem: solid((x, y) => [0, 1, 2].every((k) => Math.abs(x * Math.cos((k * Math.PI) / 3) + y * Math.sin((k * Math.PI) / 3)) < 0.9) && Math.hypot(x, y) < 0.985),
} satisfies Record<string, Edge>;
export type ShapeName = keyof typeof FIGURES;
export const SHAPES = Object.keys(FIGURES) as ShapeName[];

/** As points around the middle, each between -1 and 1. */
export const points = (name: ShapeName): [number, number][] => Array.from({ length: POINTS }, (_, i) => { const a = (i / POINTS) * TURN - Math.PI / 2, r = FIGURES[name](a); return [Math.cos(a) * r, Math.sin(a) * r]; });
const ready = new Map<ShapeName, string>();
/** For `clip-path`. */
export function shape(name: ShapeName): string {
  let s = ready.get(name);
  if (!s) ready.set(name, (s = `polygon(${points(name).map(([x, y]) => `${(50 + x * 50).toFixed(2)}% ${(50 + y * 50).toFixed(2)}%`).join(',')})`));
  return s;
}
/** The line around a round thing with waves in it, for a field of 200 by 200. It begins at the top. */
export function ring(waves: number, radius: number, deep: number): string {
  const n = waves * 16;
  return Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TURN, r = radius + deep * Math.cos(waves * a); return `${i ? 'L' : 'M'}${(100 + Math.sin(a) * r).toFixed(2)} ${(100 - Math.cos(a) * r).toFixed(2)}`; }).join('');
}
/** The same shape for the same name, each time. */
export const pick = <T>(text: string, from: readonly T[]): T => { let n = 11; for (const c of text) n = (n * 33 + c.codePointAt(0)!) >>> 0; return from[n % from.length]; };
/** Shapes that leave a face in their middle alone. */
export const PORTRAITS: ShapeName[] = ['cookie9', 'square', 'circle', 'arch', 'cookie12', 'cookie4', 'gem', 'cookie6'];
