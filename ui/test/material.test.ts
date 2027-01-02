import { describe, expect, it } from 'vitest';
import { contrast } from '../src/media/palette';
import profile from '../src/profiles/material/profile';
import { schemeOf, seedOf, type Role } from '../src/profiles/material/scheme';
import { points, SHAPES } from '../src/profiles/material/shapes';

describe('the colours of Material 3', () => {
  const PAIRS: [Role, Role, number][] = [['on-sur', 'sur', 7], ['on-sur', 'c4', 7], ['on-var', 'c4', 4.5], ['on-pri', 'pri', 4.5], ['on-pri-c', 'pri-c', 4.5], ['on-sec-c', 'sec-c', 4.5], ['on-ter', 'ter', 4.5], ['on-ter-c', 'ter-c', 4.5], ['on-inv', 'inv', 4.5]];
  const accents = profile.options.flatMap((o) => (o.kind === 'colour' ? o.from : []));
  it('can be read with every accent and with any cover, by day and by night', () => {
    for (const seed of [...accents, '#000000', '#ffffff', '#ffe600', '#00ff66', '#0b1f5c', '#6b4a2f', '#c9f2ff']) for (const dark of [false, true]) {
      const s = schemeOf(seed, dark);
      for (const [word, ground, least] of PAIRS) expect(contrast(s[word], s[ground]), `${seed} ${dark ? 'dark' : 'light'} ${word} on ${ground}`).toBeGreaterThanOrEqual(least - 0.05);
    }
  });
  it('takes the strongest colour of a cover, and grey only from a grey one', () => {
    expect(seedOf(['#22211f', '#d01030', '#eeeeee', '#8a8580'])).toBe('#d01030');
    expect(seedOf(['#111111', '#808080', '#f4f4f4', '#3a3a3a'])).toBe('#77747a');
  });
});
it('the shapes can all turn into each other and stay in their place', () => {
  const many = points(SHAPES[0]).length;
  for (const s of SHAPES) { const p = points(s); expect(p.length, s).toBe(many); for (const [x, y] of p) { expect(Number.isFinite(x + y), s).toBe(true); expect(Math.max(Math.abs(x), Math.abs(y)), s).toBeLessThanOrEqual(1.001); } }
});
