// Colour themes: words must stay readable whatever two colours are picked.
import { describe, expect, it } from 'vitest';
import { contrast } from '../src/media/palette';
import { PROFILES } from '../src/profiles';
import { advice, coloursOf, custom, CUSTOM, paletteOf, THEMES, tokens } from '../src/lib/theme';

const check = (background: string, accent: string) => {
  const p = paletteOf({ background, accent });
  // Panels, rows that are pointed at, and menus carry words up to the fifth step.
  for (const s of p.steps.slice(0, 5)) {
    expect(contrast(p.ink, s), `ink on ${s} for ${background}`).toBeGreaterThanOrEqual(7);
    expect(contrast(p.soft, s), `soft on ${s} for ${background}`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.accent, s), `accent on ${s} for ${background}`).toBeGreaterThanOrEqual(4.45);
  }
  expect(contrast(p.fill, p.steps[0])).toBeGreaterThanOrEqual(3);
  expect(contrast(p.fill, p.onFill)).toBeGreaterThanOrEqual(4.4);
};

describe('colour themes', () => {
  it('keeps the five palettes as they are, readable and without advice', () => {
    expect(THEMES.map((t) => t.name)).toEqual(['Clair', 'Noir', 'Cosmos', 'Violet', 'Sakura']);
    for (const { colours: c } of THEMES) { check(c.background, c.accent); expect(paletteOf(c).steps[0]).toBe(c.background); expect(advice(c)).toBeNull(); }
  });
  it('stays readable for any pair', () => {
    const some = ['#000000', '#ffffff', '#808080', '#5a5a5a', '#ff0000', '#ffff00', '#0000ff', '#00ff66', '#7a4b2a', '#c0b090', '#103050', '#f7c6d4'];
    for (const b of some) for (const a of some) check(b, a);
  });
  it('says what it changes in a picked pair', () => {
    expect(advice({ background: '#808080', accent: '#ffffff' })).toContain('middle brightness');
    expect(advice({ background: '#101010', accent: '#141414' })).toContain('hard to tell apart');
    expect(advice({ background: '#ffffff', accent: '#ffd400' })).toContain('darker');
    expect(advice(CUSTOM)).toBeNull();
  });
  it('uses nothing for the original colours, and keeps own colours while another theme is worn', () => {
    expect(coloursOf(undefined)).toBeNull();
    expect(coloursOf({ id: 'own', background: null, accent: null })).toBeNull();
    expect(coloursOf({ id: 'gone', background: null, accent: null })).toBeNull();
    const kept = { id: 'noir', background: '#112233', accent: '#ffcc00' };
    expect(coloursOf(kept)).toBe(THEMES[1].colours);
    expect(custom(kept)).toEqual({ background: '#112233', accent: '#ffcc00' });
    expect(PROFILES.filter((p) => p.preview.length === 5)).toHaveLength(5);
    expect(tokens(THEMES[0].colours)['--t0']).toBe('#f7f8fa');
  });
});
