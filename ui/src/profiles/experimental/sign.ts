// Constructed lettering: a name becomes one shape that fills a box. Every letter is cut from a block
// with thin slits, on a grid of three by five, and stretches until its line is full.
// It only counts, so it can be tested without a window. `Sign.svelte` shows the result.
// What it cannot write it says at once (`null`), and the name is set in ordinary heavy letters instead.
import { lines, pieces } from '../../lib/title';

const GRID: Record<string, string> = {
  A: '111/101/111/101/101', B: '111/101/111/101/111', C: '111/100/100/100/111', D: '111/101/101/101/111', E: '111/100/111/100/111', F: '111/100/111/100/100',
  G: '111/100/101/101/111', H: '101/101/111/101/101', I: '1/1/1/1/1', J: '001/001/001/101/111', K: '101/101/111/101/101', L: '100/100/100/100/111',
  M: '11111/10101/10101/10101/10101', N: '111/101/101/101/101', O: '111/101/101/101/111', P: '111/101/111/100/100', R: '111/101/111/101/101', S: '111/100/111/001/111',
  T: '111/010/010/010/010', U: '101/101/101/101/111', W: '10101/10101/10101/10101/11111', X: '101/101/111/101/101', Y: '101/101/111/010/010',
  '0': '111/101/101/101/111', '1': '11/01/01/01/01', '2': '111/001/111/100/111', '3': '111/001/111/001/111', '4': '101/101/111/001/001', '5': '111/100/111/001/111',
  '6': '111/100/111/101/111', '7': '111/001/001/001/001', '8': '111/101/111/101/111', '9': '111/101/111/001/111',
};
/** Which outer corners are shaped: top left, top right, bottom right, bottom left. */
const CORNERS: Record<string, string> = {
  A: '1100', B: '0110', C: '1001', D: '0110', E: '1001', F: '1000', G: '1001', J: '0001', N: '0100', O: '1111', P: '0110', R: '0100', S: '1010', U: '0001',
  Y: '0000', L: '0001', M: '1100', W: '0011', '0': '1111', '2': '0101', '3': '0110', '5': '0010', '6': '1011', '8': '1111', '9': '1100',
};
const COLUMNS: Record<string, number[]> = { T: [0.3, 0.4, 0.3], Y: [0.36, 0.34, 0.36], '1': [0.42, 0.58] };
/** Letters made of slanted pieces, as points in a box of 1 by 1. */
const CUT: Record<string, number[][]> = {
  V: [[0, 0, 0.44, 0, 0.44, 0.62, 0.56, 0.62, 0.56, 0, 1, 0, 1, 0.55, 0.68, 1, 0.32, 1, 0, 0.55]],
  Z: [[0, 0, 1, 0, 1, 0.34, 0.52, 0.75, 1, 0.75, 1, 1, 0, 1, 0, 0.66, 0.48, 0.25, 0, 0.25]],
  Q: [[0.16, 0, 0.84, 0, 1, 0.14, 1, 0.84, 0.94, 0.84, 1, 1, 0.6, 1, 0.54, 0.84, 0.16, 0.84, 0, 0.7, 0, 0.14], [0.45, 0.22, 0.45, 0.62, 0.55, 0.62, 0.55, 0.22]],
  '&': [[0.14, 0, 0.7, 0, 0.82, 0.12, 0.82, 0.34, 0.68, 0.46, 0.76, 0.58, 1, 0.58, 1, 0.74, 0.88, 0.74, 1, 1, 0.14, 1, 0, 0.86, 0, 0.56, 0.1, 0.46, 0, 0.36, 0, 0.14], [0.36, 0.2, 0.36, 0.32, 0.46, 0.32, 0.46, 0.2], [0.36, 0.62, 0.36, 0.8, 0.52, 0.8, 0.44, 0.62]],
  '+': [[0.34, 0.24, 0.66, 0.24, 0.66, 0.4, 1, 0.4, 1, 0.62, 0.66, 0.62, 0.66, 0.78, 0.34, 0.78, 0.34, 0.62, 0, 0.62, 0, 0.4, 0.34, 0.4]],
  '-': [[0, 0.41, 1, 0.41, 1, 0.61, 0, 0.61]], '/': [[0.55, 0, 1, 0, 0.45, 1, 0, 1]], '.': [[0, 0.79, 1, 0.79, 1, 1, 0, 1]], ',': [[0, 0.74, 1, 0.74, 1, 0.9, 0.5, 1, 0, 1]],
  ':': [[0, 0.16, 1, 0.16, 1, 0.4, 0, 0.4], [0, 0.66, 1, 0.66, 1, 0.9, 0, 0.9]], "'": [[0, 0, 1, 0, 1, 0.16, 0.6, 0.3, 0, 0.3]], '"': [[0, 0, 0.4, 0, 0.4, 0.28, 0, 0.28], [0.6, 0, 1, 0, 1, 0.28, 0.6, 0.28]],
  '!': [[0, 0, 1, 0, 0.9, 0.7, 0.1, 0.7], [0, 0.79, 1, 0.79, 1, 1, 0, 1]], '?': [[0, 0, 0.84, 0, 1, 0.13, 1, 0.5, 0.7, 0.5, 0.7, 0.7, 0.25, 0.7, 0.25, 0.34, 0.55, 0.34, 0.55, 0.25, 0, 0.25], [0.25, 0.79, 0.7, 0.79, 0.7, 1, 0.25, 1]],
  '(': [[0.5, 0, 1, 0, 1, 0.2, 0.7, 0.3, 0.7, 0.7, 1, 0.8, 1, 1, 0.5, 1, 0, 0.8, 0, 0.2]], ')': [[0.5, 0, 0, 0, 0, 0.2, 0.3, 0.3, 0.3, 0.7, 0, 0.8, 0, 1, 0.5, 1, 1, 0.8, 1, 0.2]],
  '#': [[0.14, 0, 0.42, 0, 0.42, 0.22, 0.58, 0.22, 0.58, 0, 0.86, 0, 0.86, 0.22, 1, 0.22, 1, 0.42, 0.86, 0.42, 0.86, 0.58, 1, 0.58, 1, 0.78, 0.86, 0.78, 0.86, 1, 0.58, 1, 0.58, 0.78, 0.42, 0.78, 0.42, 1, 0.14, 1, 0.14, 0.78, 0, 0.78, 0, 0.58, 0.14, 0.58, 0.14, 0.42, 0, 0.42, 0, 0.22, 0.14, 0.22], [0.42, 0.42, 0.42, 0.58, 0.58, 0.58, 0.58, 0.42]],
};
/** What stands above a letter, in a small box of 1 by 1, and what hangs below it. */
const ABOVE: Record<string, number[][]> = {
  '\u0300': [[0.1, 0, 0.5, 0, 0.9, 1, 0.5, 1]], '\u0301': [[0.5, 0, 0.9, 0, 0.5, 1, 0.1, 1]], '\u0302': [[0.5, 0, 1, 1, 0, 1]], '\u030c': [[0, 0, 1, 0, 0.5, 1]], '\u0304': [[0, 0.2, 1, 0.2, 1, 1, 0, 1]],
  '\u0303': [[0, 0.3, 0.55, 0.3, 0.55, 0, 1, 0, 1, 0.7, 0.45, 0.7, 0.45, 1, 0, 1]], '\u0308': [[0, 0, 0.4, 0, 0.4, 1, 0, 1], [0.6, 0, 1, 0, 1, 1, 0.6, 1]], '\u0307': [[0.3, 0, 0.7, 0, 0.7, 1, 0.3, 1]],
  '\u030a': [[0.35, 0, 0.65, 0, 0.8, 0.5, 0.65, 1, 0.35, 1, 0.2, 0.5], [0.44, 0.3, 0.44, 0.7, 0.56, 0.7, 0.56, 0.3]], '\u0306': [[0, 0, 0.25, 0, 0.25, 0.45, 0.75, 0.45, 0.75, 0, 1, 0, 1, 1, 0, 1]], '\u030b': [[0.25, 0, 0.5, 0, 0.3, 1, 0.05, 1], [0.7, 0, 0.95, 0, 0.75, 1, 0.5, 1]],
};
const BELOW: Record<string, number[][]> = { '\u0327': [[0.35, 0, 0.7, 0, 0.7, 0.55, 0.45, 1, 0.15, 1, 0.35, 0.5]], '\u0328': [[0.55, 0, 0.9, 0, 0.75, 0.6, 1, 0.6, 1, 1, 0.55, 1]], '\u0326': [[0.3, 0.3, 0.7, 0.3, 0.5, 1, 0.2, 1]], '\u0323': [[0.3, 0.3, 0.7, 0.3, 0.7, 1, 0.3, 1]] };
const OTHER: Record<string, string> = { '\u2019': "'", '\u2018': "'", '\u201c': '"', '\u201d': '"', '\u2013': '-', '\u2014': '-', '\u2010': '-', '\u2011': '-', '\u2026': '...', '\u00c6': 'AE', '\u0152': 'OE', '\u00a0': ' ', '[': '(', ']': ')' };
const WIDTH: Record<string, number> = { I: 0.42, '1': 0.62, M: 1.5, W: 1.5, ' ': 0.3, '-': 0.55, '/': 0.8, '.': 0.3, ',': 0.3, ':': 0.3, "'": 0.3, '"': 0.6, '!': 0.36, '?': 0.9, '(': 0.45, ')': 0.45, '+': 0.8, '&': 1.15, V: 1.05 };
/** Letters with a stroke through them. */
const STRUCK: Record<string, string> = { '\u00d8': 'O', '\u0141': 'L' };

interface Letter { base: string; above: string[]; below: string[]; struck: boolean }
/** The letters of a line, or null if one of them is not in this lettering. */
function letters(text: string): Letter[] | null {
  const out: Letter[] = [];
  for (const c of [...text.toUpperCase().normalize('NFC')].map((x) => OTHER[x] ?? x).join('').normalize('NFD')) {
    const last = out.at(-1);
    if (ABOVE[c] && last) last.above.push(c);
    else if (BELOW[c] && last) last.below.push(c);
    else if (STRUCK[c]) out.push({ base: STRUCK[c], above: [], below: [], struck: true });
    else if (c === ' ' || GRID[c] || CUT[c]) out.push({ base: c, above: [], below: [], struck: false });
    else return null;
  }
  return out;
}
/** Whether the whole name can be written. */
export const writes = (text: string) => !!text.trim() && !!letters(text) && /[\p{L}\p{N}]/u.test(text);
const widthOf = (l: Letter) => WIDTH[l.base] ?? 1;

const r = (v: number) => Math.round(v * 10) / 10;
function shape(polygons: number[][], x: number, y: number, w: number, h: number): string {
  return polygons.map((p) => { let d = ''; for (let i = 0; i < p.length; i += 2) d += `${i ? 'L' : 'M'}${r(x + p[i] * w)} ${r(y + p[i + 1] * h)}`; return d + 'Z'; }).join('');
}
/** One letter from the grid. `t`: how thick its strokes are. */
function block(c: string, x: number, y: number, w: number, h: number, t: number, cut: boolean): string {
  const rows = GRID[c].split('/'), n = rows[0].length, slit = Math.max(t * 0.3, 1.5), corners = CORNERS[c] ?? '0000';
  let columns: number[];
  if (COLUMNS[c]) columns = COLUMNS[c].map((v) => (v / COLUMNS[c].reduce((a, b) => a + b)) * w);
  else if (n === 1) columns = [w];
  else if (n === 5) { const s = (w - 2 * slit) / 3; columns = [s, slit, s, slit, s]; }
  else { const gap = slit * (w > t * 3.2 ? 2 : 1), s = (w - gap) / 2; columns = [s, gap, s]; }
  const bar = Math.min(t, h / 4.2), rest = h - 3 * bar, high = [bar, rest * 0.42, bar, rest * 0.58, bar], X = [x], Y = [y];
  columns.forEach((v, i) => X.push(X[i] + v)); high.forEach((v, i) => Y.push(Y[i] + v));
  const on = (row: number, k: number) => rows[row]?.[k] === '1';
  const turn = (q: number, a: number, b: number) => (q ? (cut ? `L${r(a)} ${r(b)}` : `A${r(q)} ${r(q)} 0 0 1 ${r(a)} ${r(b)}`) : '');
  let d = '';
  for (let row = 0; row < 5; row++) for (let k = 0; k < n; k++) {
    if (!on(row, k)) continue;
    let a = X[k], b = X[k + 1], q = Y[row + 1];
    const p = Y[row], bite = (b - a) * (c === 'K' || c === 'X' ? 0.5 : 0.32);
    if (row === 2 && k === n - 1 && 'BRKX'.includes(c)) b -= bite;
    if (row === 2 && k === 0 && c === 'X') a += bite;
    const big = Math.min(t, b - a, bar) * 0.98;
    const tl = row === 0 && k === 0 && corners[0] === '1' ? big : 0, tr = row === 0 && k === n - 1 && corners[1] === '1' ? big : 0;
    const br = row === 4 && k === n - 1 && corners[2] === '1' ? big : 0, bl = row === 4 && k === 0 && corners[3] === '1' ? big : 0;
    // Neighbours overlap a little, so that no hair line shows between them.
    if (on(row, k + 1)) b += 0.4;
    if (on(row + 1, k)) q += 0.4;
    d += `M${r(a + tl)} ${r(p)}H${r(b - tr)}${turn(tr, b, p + tr)}V${r(q - br)}${turn(br, b - br, q)}H${r(a + bl)}${turn(bl, a, q - bl)}V${r(p + tl)}${turn(tl, a + tl, p)}Z`;
  }
  return d;
}

export interface Disc { x: number; y: number; r: number }
export interface Line { path: string; disc: Disc | null }
export interface Sign { width: number; height: number; lines: Line[] }
/** A letter wider or narrower than this looks broken, so the sign becomes smaller than its box instead. */
const WIDEST = 1.55, NARROWEST = 0.2, GOOD = 0.62;

/**
 * `cut`: corners cut at 45 degrees instead of round ones. `disc`: one round letter becomes a record.
 * `least`: the narrowest letter that can still be read, in the units of the box. `rows`: so many lines, if it can have them.
 */
export function sign(text: string, box: { width: number; height: number }, { cut = false, disc = true, least = 0, most = 4, rows = 0 } = {}): Sign | null {
  if (!writes(text)) return null;
  const { list, join } = pieces(text.trim()), units = (l: string) => letters(l)!.reduce((s, c) => s + widthOf(c), 0);
  const { width: W, height: H } = box, gap = (n: number) => Math.max(1.5, (H / n) * 0.07);
  let best: { set: string[]; off: number } | null = null;
  const counts = rows ? [Math.min(rows, list.length)] : Array.from({ length: Math.min(most, list.length) }, (_, i) => i + 1);
  for (const n of counts) {
    const set = lines(list, n, units, join), high = (H - gap(n) * (n - 1)) / n;
    // Every line wants letters of about the same build.
    const off = set.reduce((s, l) => s + Math.abs(Math.log(W / units(l) / high / GOOD)), 0) / n + n * 0.04;
    if (!best || off < best.off) best = { set, off };
  }
  const { set } = best!, n = set.length, between = gap(n);
  const width = Math.min(W, Math.max(...set.map(units)) * ((H - between * (n - 1)) / n) * WIDEST);
  const high = Math.min((H - between * (n - 1)) / n, width / Math.max(...set.map(units)) / NARROWEST);
  if (width / Math.max(...set.map(units)) < least) return null;
  let used = !disc;
  const out = set.map((l, i): Line => {
    const all = letters(l)!, space = between * 0.75, unit = (width - space * (all.length - 1)) / units(l), t = Math.min(unit * 0.42, high * 0.25), y = i * (high + between);
    let x = 0, path = '', record: Disc | null = null;
    for (const c of all) {
      const w = widthOf(c) * unit;
      if (c.base !== ' ') {
        const up = c.above.length ? high * 0.2 : 0, down = c.below.length ? high * 0.15 : 0, top = y + up, h = high - up - down;
        if (!used && 'O0'.includes(c.base) && !up && !down && !c.struck && w / high > 0.45) {
          used = true;
          path += `M${r(x)} ${r(y)}h${r(w)}v${r(high)}h${r(-w)}z`;
          record = { x: r(x + w / 2), y: r(y + high / 2), r: r((Math.min(w, high) / 2) * 0.78) };
        } else path += CUT[c.base] ? shape(CUT[c.base], x, top, w, h) : block(c.base, x, top, w, h, Math.min(t, h * 0.25), cut);
        if (c.struck) path += c.base === 'O' ? shape([[0.62, 0.2, 0.8, 0.2, 0.38, 0.8, 0.2, 0.8]], x, top, w, h) : shape([[0.3, 0.44, 0.85, 0.3, 0.85, 0.46, 0.3, 0.6]], x, top, w, h);
        for (const a of c.above) path += shape(ABOVE[a], x, y, w, up - between * 0.6);
        for (const b of c.below) path += shape(BELOW[b], x, y + high - down, w, down);
      }
      x += w + space;
    }
    return { path, disc: record };
  });
  return { width: r(width), height: r(high * n + between * (n - 1)), lines: out };
}

/** The same number for the same words, always. */
export const number = (s: string) => { let a = 7; for (const c of s) a = (Math.imul(a, 31) + c.codePointAt(0)!) | 0; return a >>> 0; };

/** The bars of a song, in a strip 1000 wide and 10 high. They come from its name and are no product code. */
export function bars(name: string): string {
  let a = number(name) || 1, x = 0, d = '';
  const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  while (x < 1000) { const w = [4, 6, 8, 13, 19][Math.floor(next() * 5)], g = [5, 7, 10, 13][Math.floor(next() * 4)], end = Math.min(1000, x + w); d += `M${x} 0H${end}V10H${x}Z`; x += w + g; }
  return d;
}
