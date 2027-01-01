// The liquid objects of Y2K Chrome. All of them are made here, from a few lines of numbers.
import { Forge, type P3, type Shape } from './forge';

export type Name = 'creature' | 'spine' | 'wingRight' | 'wingLeft' | 'web' | 'crown' | 'frame';
/** How high one piece of the spine is. One piece belongs to one song. */
export const PIECE = 0.72;
/** Where the time runs along the blade of the player: from, pulled towards, to. In pixels from the middle of its large ring, y down. */
export const BLADE = { from: [128, 8], by: [350, -80], to: [580, 30] } as const;
/** The places between the strands of the web, where records are held: middle and size, in pixels from its own middle. */
export const HOLES = [[-88, -198, 255], [194, -92, 205], [212, 119, 150], [-107, 51, 142], [32, 322, 160]] as const;

function creature() {
  const f = new Forge(0.045, [-3.1, -1.7, 6.3, 1.9], 0.8);
  f.ring(0, 0, 0.56, 0.115, 0.35, 2, 0.12).ring(-0.98, -0.08, 0.33, 0.075, 0.35, 2, 0.1).ring(0.98, -0.08, 0.33, 0.075, 0.3, 3, 0.1);
  f.thorn([-1.28, -0.08], [-2.48, 0.27, 0.1], 0.13, -0.1).thorn([-1.18, -0.33], [-1.93, -0.7, 0.1], 0.09).thorn([-0.25, 0.5], [-0.75, 1.25, 0.1], 0.13, -0.2).thorn([0.28, -0.5], [0.95, -1.05, 0.1], 0.11, 0.2);
  f.curve([1.28, -0.08], [3.5, 0.8, 0.1], [5.8, -0.3], 0.17, 0.012, { melt: 0.24, power: 1.15, steps: 40, flat: 0.8 });
  for (const t of [0.1, 0.3]) { const u = 1 - t, q = [u * u * 1.28 + 2 * u * t * 3.5 + t * t * 5.8, u * u * -0.08 + 2 * u * t * 0.8 + t * t * -0.3] as const; f.thorn([q[0], q[1]], [q[0] + 0.75, q[1] + 0.5, 0.1], 0.1, -0.15); }
  return f.shape();
}
/** One piece, with the ends of its neighbours melted in, so that pieces stand on each other without a seam. */
function spine() {
  const f = new Forge(0.048, [-3.3, -2.16, 2.1, 2.16], 1.3), N = 90;
  f.chain(Array.from({ length: N + 1 }, (_, i) => { const y = -2.5 + (i / N) * 5; return [0, y, 0.08 * Math.sin((y / PIECE) * Math.PI * 2), 0.31 + 0.075 * Math.cos((y / PIECE) * Math.PI * 2)]; }), { melt: 0.25 });
  for (let n = -4; n <= 4; n++) {
    const y = n * PIECE, next = y - PIECE;
    f.curve([0, y], [0.75, y + 0.3, 0.35], [1.62, y, 0.1], 0.3, 0.004, { melt: 0.4, power: 0.85, flat: 0.72 });
    f.curve([0, y], [-1.05, y + 0.35, 0.4], [-2.3, y - 0.62, 0.1], 0.33, 0.004, { melt: 0.42, power: 0.8, flat: 0.72 });
    f.curve([-0.84, y + 0.1, 0.28], [-1.05, (y + next) / 2, 0.35], [-0.66, next, 0.25], 0.13, 0.14, { melt: 0.26 });
    f.curve([0.5, y + 0.08, 0.2], [0.76, (y + next) / 2, 0.3], [0.46, next, 0.2], 0.09, 0.1, { melt: 0.22 });
    f.curve([0, y, 0.25], [0.05, y - 0.1, 0.9], [-0.05, y - 0.45, 1.15], 0.17, 0.004, { melt: 0.25 });
  }
  // The cut follows the thorns, so that each thorn belongs to one piece as a whole and can be as long as its song.
  const along = (b: number[], c: number[]) => (x: number) => { for (let t = 0; t <= 1; t += 0.02) { const u = 2 * t * (1 - t); if (b[0] * u + c[0] * t * t >= x) return b[1] * u + c[1] * t * t; } return c[1]; };
  const right = along([0.75, 0.3], [1.62, 0]), left = along([1.05, 0.35], [2.3, -0.62]);
  return f.shape([-0.336, 0.384], (x) => (x > 0 ? right(x) : left(-x)));
}
type Blade = [number, number, number, number, number, number, number, number, number?];
/** Blades that grow in from an edge. Zero is the edge, and the upper end of the window. */
function wing(side: 1 | -1, blades: Blade[], box: [number, number, number, number]) {
  const f = new Forge(0.055, box, 1.2);
  for (const [ax, ay, bx, by, cx, cy, thick, z, flat] of blades) {
    const at = (x: number, y: number, d: number): P3 => [(x * side) / 100, -y / 100, d];
    f.curve(at(ax, ay, z - 0.2), at(bx, by, z + 0.5), at(cx, cy, z), thick, 0.004, { melt: 0.16, flat: flat ?? 0.5, belly: true, steps: 30 });
  }
  return f.shape();
}
function web() {
  const f = new Forge(0.055, [-6.9, -6.4, 7.3, 6.4], 1.1), at = (x: number, y: number): P3 => [(x - 1080) / 100, (540 - y) / 100];
  const H: Record<string, [number, number]> = { a: [1080, -60], b: [880, 170], c: [1210, 250], d: [820, 470], e: [1160, 560], f: [980, 760], g: [1310, 780], h: [1130, 1000], i: [1480, 600] };
  const pairs: [string, string, number][] = [['a', 'b', 0.15], ['a', 'c', -0.1], ['b', 'c', 0.16], ['b', 'd', 0.12], ['c', 'e', -0.1], ['d', 'e', 0.14], ['d', 'f', 0.12], ['e', 'f', -0.1], ['e', 'g', -0.14], ['f', 'h', 0.12], ['g', 'h', -0.14], ['f', 'g', 0.1], ['c', 'i', 0.12], ['i', 'g', 0.12], ['i', 'e', 0.1]];
  for (const [p, q, bend] of pairs) f.strand(at(...H[p]), at(...H[q]), 0.36, 0.11, bend, 0.4, { melt: 0.38 });
  const thorns: [string, number, number, number][] = [['b', 610, 70, 0.3], ['b', 600, 240, 0.24], ['d', 420, 420, 0.32], ['d', 560, 610, 0.2], ['c', 1480, 120, 0.26], ['i', 1790, 520, 0.28], ['i', 1700, 720, 0.2], ['g', 1660, 930, 0.28], ['h', 1290, 1180, 0.28], ['h', 880, 1100, 0.24], ['f', 790, 900, 0.22], ['a', 1290, 40, 0.22]];
  for (const [p, x, y, thick] of thorns) f.thorn(at(...H[p]), [at(x, y)[0], at(x, y)[1], 0.3], thick, 0.1);
  return f.shape();
}
/** How far the middle of the crown's rim is from its own middle. What it surrounds fits just inside. */
export const RIM = 3.3;
/** Two strands of liquid that chase each other around a record, and the drops that they throw off. */
function crown() {
  const f = new Forge(0.05, [-5.2, -5.2, 5.2, 5.2], 1), N = 120, W = Math.PI * 2;
  const q = (a: number, r: number, z = 0): P3 => [Math.cos(a) * r, Math.sin(a) * r, z];
  const loop = (r: (a: number) => number, z: (a: number) => number, thick: (a: number) => number, melt: number) => f.chain(Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * W, [x, y] = q(a, r(a)); return [x, y, z(a), thick(a)]; }), { melt });
  loop((a) => RIM + 0.05 * Math.sin(3 * a + 0.6), (a) => 0.12 * Math.sin(5 * a), (a) => 0.15 + 0.09 * Math.sin(2 * a + 0.4) + 0.05 * Math.sin(5 * a), 0.2);
  loop((a) => RIM + 0.34 + 0.24 * Math.sin(5 * a + 1.2), (a) => 0.3 * Math.cos(5 * a + 1.2), (a) => 0.085 + 0.035 * Math.sin(3 * a), 0.26);
  // Flames that lean the way the record turns. No two are alike.
  const flames = [[0.15, 1.5, 0.75, 0.3], [0.62, 0.8, 0.5, 0.2], [1.02, 1.15, 0.62, 0.24], [1.62, 0.55, 0.4, 0.17], [2.0, 1.6, 0.85, 0.32], [2.62, 0.9, 0.5, 0.2], [3.02, 1.2, 0.7, 0.25], [3.62, 0.6, 0.42, 0.17], [3.98, 1.45, 0.8, 0.31], [4.55, 0.85, 0.5, 0.2], [4.95, 1.25, 0.66, 0.25], [5.62, 0.7, 0.45, 0.19]];
  for (const [a, far, lean, thick] of flames) {
    f.curve(q(a, RIM + 0.05), q(a - lean * 0.28, RIM + 0.1 + far * 0.75, 0.25), q(a - lean, RIM + 0.15 + far, 0.1), thick, 0.01, { melt: 0.42, power: 0.9, flat: 0.85, steps: 26 });
    if (thick > 0.24) f.curve(q(a + 0.1, RIM + 0.1), q(a + 0.16, RIM + 0.55, 0.3), q(a - 0.06, RIM + 0.5 + far * 0.36, 0.3), thick * 0.55, 0.01, { melt: 0.3, flat: 0.85, steps: 20 });
  }
  return f.shape();
}
/** The same liquid around something with corners: a cassette, or a cover that is closed. Its sides can be pulled longer. */
export const SIDE = 2;
function frame() {
  const f = new Forge(0.05, [-4.2, -4.2, 4.2, 4.2], 1), R = SIDE + 0.24, C = 0.5, k: [number, number][] = [];
  for (let c = 0; c < 4; c++) for (let i = 0; i <= 10; i++) { const a = (c + i / 10) * (Math.PI / 2), sx = [1, -1, -1, 1][c], sy = [1, 1, -1, -1][c]; k.push([sx * (R - C) + Math.cos(a) * C, sy * (R - C) + Math.sin(a) * C]); }
  k.push(k[0]);
  const far = (i: number) => (i / (k.length - 1)) * Math.PI * 2;
  f.chain(k.map(([x, y], i) => [x, y, 0.1 * Math.sin(3 * far(i)), 0.13 + 0.05 * Math.sin(2 * far(i) + 0.5)]), { melt: 0.2 });
  f.chain(k.map(([x, y], i) => { const o = 1 + 0.075 + 0.05 * Math.sin(4 * far(i) + 1); return [x * o, y * o, 0.28 * Math.cos(4 * far(i)), 0.08 + 0.03 * Math.sin(3 * far(i))]; }), { melt: 0.26 });
  // Every corner throws two long flames and a short one.
  for (let c = 0; c < 4; c++) {
    const sx = [1, -1, -1, 1][c], sy = [1, 1, -1, -1][c], t = c % 2 ? [1, 0.7] : [0.75, 1.1], at = (x: number, y: number, z = 0.1): P3 => [sx * x, sy * y, z];
    f.curve(at(R - 0.15, R - 0.1), at(R + 0.15, R + 0.75 * t[0], 0.35), at(R - 0.9 * t[0], R + 1.15 * t[0]), 0.28, 0.01, { melt: 0.42, flat: 0.85, steps: 24 });
    f.curve(at(R - 0.1, R - 0.15), at(R + 0.8 * t[1], R + 0.1, 0.35), at(R + 1.2 * t[1], R - 1.0 * t[1]), 0.28, 0.01, { melt: 0.42, flat: 0.85, steps: 24 });
    f.curve(at(R - 0.1, R - 0.1), at(R + 0.3, R + 0.2, 0.4), at(R + 0.95, R + 0.8), 0.2, 0.01, { melt: 0.36, flat: 0.85 });
  }
  return f.shape();
}

const RIGHT: Blade[] = [[-60, 1180, 330, 760, 90, 120, 0.42, 0], [-60, 1000, 250, 700, 250, 250, 0.34, 0.35], [-40, 900, 420, 800, 420, 470, 0.27, 0.1], [-60, 1120, 420, 960, 620, 640, 0.3, 0.4], [-60, 700, 160, 420, 190, -60, 0.3, 0.1], [-60, 420, 110, 240, 60, -70, 0.25, 0.5]];
const LEFT: Blade[] = [[-80, 420, 230, 330, 520, -70, 0.36, 0.2], [-80, 520, 330, 430, 690, 90, 0.25, 0.5], [-80, 300, 120, 160, 300, -90, 0.28, 0], [-80, 640, 140, 560, 300, 330, 0.2, 0.4]];
export const MAKE: Record<Name, () => Shape> = {
  creature, spine, web, crown, frame,
  wingRight: () => wing(-1, RIGHT, [-6.6, -11.9, 0.7, 0.9]),
  wingLeft: () => wing(1, LEFT, [-0.9, -6.6, 7.2, 1.1]),
};
