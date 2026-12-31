// The ten vinyl finishes: which one an album gets, in which colours, and what is painted.
import { describe, expect, it } from 'vitest';
import type { MediaSettings, VinylFinish } from '../../shared';
import { design, isDesign } from '../src/media/design';
import { choose, coloursFor, dress, EVERY, FINISHES, labelFor, modeOf, pigments } from '../src/media/finishes';
import { apart, contrast, lightness } from '../src/media/palette';
import { noise, sectors } from '../src/media/pressing';
import { kin } from '../src/media/release';

const COVERS = { night: ['#141828', '#283c5a', '#e6aa3c', '#5d616f'], red: ['#0e0e12', '#c81e1e', '#3a3a40', '#808088'], pale: ['#f5e9c8', '#e0b040', '#ffffff', '#a07040'], green: ['#3c783c', '#5abed2', '#e6dcc8', '#236571'], onetone: ['#6a1b1f', '#7a2327', '#5c1518', '#83282c'], grey: ['#2b2b2b', '#8c8c8c', '#d8d8d8', '#565656'], neon: ['#ff0080', '#00e5ff', '#fff200', '#5b00ff'] };
const wish = (change: Partial<MediaSettings> = {}) => ({ custom: false, finish: 'artwork' as const, colour: null, finishes: [...EVERY], always: null, ...change });
const each = (run: (d: ReturnType<typeof design>, name: string) => void, seeds = 60) => { for (const [name, c] of Object.entries(COVERS)) for (let s = 0; s < seeds; s++) run(design(s * 7919, c), name); };

describe('which finish', () => {
  it('knows ten, each with a name', () => { expect(EVERY).toHaveLength(10); expect(new Set(FINISHES.map((f) => f.name)).size).toBe(10); });
  it('gives the same record for the same design and settings', () => each((d) => expect(dress(d, wish(), true)).toEqual(dress(JSON.parse(JSON.stringify(d)), wish(), true))));
  it('uses every finish somewhere, and none of them most of the time', () => {
    const seen = new Map<string, number>(); let all = 0;
    each((d) => { const f = dress(d, wish(), true)!.finish; seen.set(f, (seen.get(f) ?? 0) + 1); all++; });
    expect(seen.size).toBe(10);
    for (const n of seen.values()) expect(n / all).toBeLessThan(0.3);
  });
  it('never chooses one that is switched off, and leaves the other albums as they were', () => {
    for (const off of EVERY) each((d) => {
      const before = choose(d, EVERY, true), after = choose(d, EVERY.filter((f) => f !== off), true);
      expect(after).not.toBe(off);
      if (before !== off) expect(after).toBe(before);
    }, 15);
  });
  it('takes the only one that is left', () => { for (const f of EVERY) each((d) => expect(dress(d, wish({ finishes: [f] }), true)!.finish).toBe(f), 6); });
  it('falls back to one plain colour when all are off', () => each((d) => {
    expect(dress(d, wish({ finishes: [] }), true)).toEqual(dress(d, wish({ custom: true }), true));
    expect(dress(d, wish({ finishes: [], colour: '#123456' }), true)).toMatchObject({ finish: 'solid', colours: ['#123456'] });
  }, 10));
  it('makes no picture disc without a picture', () => each((d) => {
    expect(dress(d, wish(), false)!.finish).not.toBe('picture');
    expect(dress(d, wish({ finishes: ['picture'] }), false)!.finish).toBe('solid');
    expect(dress(d, wish({ always: 'picture' }), false)!.finish).toBe('solid');
  }, 10));
  it('does what the listener insists on, even when that one is off', () => { for (const f of EVERY) expect(dress(design(3, COVERS.night), wish({ always: f, finishes: [] }), true)!.finish).toBe(f); });
  it('knows the three modes, and what 0.13 had saved', () => {
    expect(modeOf(wish({ custom: true, finish: 'black' }))).toBe('custom');
    expect(modeOf(wish())).toBe('album');
    expect(dress(design(1, COVERS.red), wish({ finish: 'black' }), true)).toBeNull();
    expect(isDesign({ ...design(1, COVERS.red), pattern: 'dots' })).toBe(true);
  });
  it('takes the listener’s own colour as it is, and no other text', () => {
    expect(dress(design(1, COVERS.red), wish({ custom: true, colour: '#0A0B0C' }), true)!.colours).toEqual(['#0a0b0c']);
    expect(dress(design(1, COVERS.red), wish({ custom: true, colour: 'url(x)' }), true)!.colours).toEqual([pigments(design(1, COVERS.red))[0]]);
  });
});

describe('its colours', () => {
  const COUNT: Record<VinylFinish, number> = { solid: 1, picture: 1, translucent: 1, smoke: 3, marble: 3, splatter: 4, split: 2, pinwheel: 3, tricolor: 3, glitter: 4 };
  it('are as many as the finish needs, and valid', () => { for (const f of EVERY) each((d) => { const c = coloursFor(f, pigments(d), d.seed); expect(c).toHaveLength(COUNT[f]); for (const x of c) expect(x).toMatch(/^#[0-9a-f]{6}$/); }, 8); });
  it('can be told from each other, even when the cover has only one', () => { for (const f of ['split', 'pinwheel', 'tricolor', 'marble', 'splatter'] as const) each((d, name) => { const c = coloursFor(f, pigments(d), d.seed); for (let i = 1; i < c.length; i++) expect(apart(c[0], c[i]), `${f} ${name} ${c}`).toBeGreaterThan(0.09); }, 2); });
  it('never start nearly black', () => each((d) => expect(lightness(pigments(d)[0])).toBeGreaterThan(0.4), 2));
  it('leave the label readable and apart from the record', () => { for (const f of EVERY) each((d, name) => { const worn = { finish: f, colours: coloursFor(f, pigments(d), d.seed), seed: d.seed }, l = labelFor(d, worn); expect(contrast(l.ground, l.ink)).toBeGreaterThan(4.4); expect(apart(l.ground, worn.colours[0]), `${f} ${name}`).toBeGreaterThan(0.12); }, 6); });
});

describe('its pattern', () => {
  it('comes from the seed alone', () => { const a = noise(5), b = noise(5), c = noise(6); expect([a(1.3, 2.7), a(-4.2, 9.1)]).toEqual([b(1.3, 2.7), b(-4.2, 9.1)]); expect(a(1.3, 2.7)).not.toBe(c(1.3, 2.7)); });
  it('has a few wide sectors that go round exactly once', () => {
    for (let s = 0; s < 200; s++) {
      const all = sectors(s, 3), sum = all.reduce((n, x) => n + x.to - x.from, 0);
      expect(sum).toBeCloseTo(Math.PI * 2, 6);
      expect(all.length).toBeGreaterThanOrEqual(6); expect(all.length).toBeLessThanOrEqual(12);
      expect(Math.min(...all.map((x) => x.to - x.from))).toBeGreaterThan(0.24);
      expect(all[0].colour).not.toBe(all.at(-1)!.colour);
    }
  });
});

describe('the same album on another service', () => {
  it('has the same name', () => {
    const same = (...all: [string, string][]) => expect(new Set(all.map(([title, artist]) => kin({ title, artist }))).size).toBe(1);
    same(['UTOPIA', 'Travis Scott'], ['Utopia (Explicit)', 'Travis Scott'], ['utopia', 'Travis Scott, Future']);
    same(['Lemonade', 'Beyoncé'], ['Lemonade', 'Beyonce']);
    same(['Song (feat. Somebody)', 'A'], ['Song', 'A']);
    same(['Bookends', 'Simon & Garfunkel'], ['Bookends (2001 Remastered)', 'Simon & Garfunkel']);
    same(['Sunflower - Single', 'Post Malone, Swae Lee'], ['Sunflower', 'Post Malone']);
  });
  it('is told from another album, another edition and a title in any script', () => {
    const all = [['Thriller', 'Michael Jackson'], ['Bad', 'Michael Jackson'], ['Thriller', 'Other'], ['Thriller (Deluxe)', 'Michael Jackson'], ['사랑', 'IU'], ['밤편지', 'IU'], ['÷', 'Ed Sheeran'], ['=', 'Ed Sheeran']].map(([title, artist]) => kin({ title, artist }));
    expect(new Set(all).size).toBe(all.length);
  });
});
