import { describe, expect, it } from 'vitest';
import { contrast } from '../src/media/palette';
import { EXPLORE, HOME, issue, LIBRARY, night, pair, SEARCH } from '../src/profiles/y2k/colour';
import { letters } from '../src/profiles/y2k/lettering';
import { MAKE, PIECE, RIM, SIDE } from '../src/profiles/y2k/stage/objects';

const made = Array.from({ length: 200 }, (_, n) => Array.from({ length: 4 }, (_, k) => '#' + ((n * 7919 + k * 104729 + 12345) * 2654435761 % 16777216).toString(16).padStart(6, '0').slice(-6)));

describe('Y2K Chrome', () => {
  it('can be read on the colours of any cover', () => {
    for (const p of [HOME, LIBRARY, SEARCH, EXPLORE, ...made.map(issue), ...made.map(night), ...['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((n) => pair(n).poster), issue([]), issue(['#000000']), issue(['#ffffff'])]) {
      expect(contrast(p.words, p.ground)).toBeGreaterThanOrEqual(6.9);
      expect(contrast(p.soft, p.ground)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.ink, p.accent)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('writes every letter once and the same way each time', () => {
    for (const w of ['Radio', 'été', '東京', '👩‍🚀x', '2004']) { const l = letters(w, w); expect(l.map((x) => x.char).join('')).toBe(w); expect(letters(w, w)).toEqual(l); }
  });
  it('leaves the record and the cover free inside their metal', () => {
    for (const [name, near] of [['crown', (x: number, y: number) => Math.hypot(x, y) - RIM], ['frame', (x: number, y: number) => Math.max(Math.abs(x), Math.abs(y)) - SIDE]] as const) {
      const { position: p } = MAKE[name]();
      let least = Infinity;
      for (let i = 0; i < p.length; i += 3) least = Math.min(least, near(p[i]!, p[i + 1]!));
      expect(least, name).toBeGreaterThan(-0.45);
      expect(p.length).toBeGreaterThan(3000);
    }
  });
  it('has pieces of the spine that fit onto each other', () => {
    const s = MAKE.spine(), use = new Map<string, number>();
    for (let i = 0; i < s.index.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const k = [s.index[i + a], s.index[i + b]].sort((x, y) => x - y).join(' '); use.set(k, (use.get(k) ?? 0) + 1); }
    // An edge that only one triangle has is open. Each of its points needs a partner one piece higher or lower, at most two pixels away.
    const open = [...new Set([...use].filter(([, n]) => n === 1).flatMap(([k]) => k.split(' ').map(Number)))].map((v) => [0, 1, 2].map((j) => s.position[v * 3 + j]));
    expect(open.length).toBeGreaterThan(50);
    for (const p of open) expect(Math.min(...open.flatMap((q) => [PIECE, -PIECE].map((up) => Math.hypot(p[0] - q[0], p[1] + up - q[1], p[2] - q[2]))))).toBeLessThan(0.02);
  });
});
