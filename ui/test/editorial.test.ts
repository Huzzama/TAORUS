import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { apart, contrast, strength } from '../src/media/palette';
import { issue } from '../src/profiles/editorial/colour';
import { once } from '../src/lib/facts';
import { fit, lines, parts, pieces } from '../src/lib/title';

/** Every letter is half as wide as it is high. */
const width = (s: string) => s.length * 0.5;

it('takes what stands beside the name out of a title', () => {
  expect(parts('Night Ferry (Deluxe Edition) [Remastered]')).toEqual({ main: 'Night Ferry', aside: '(Deluxe Edition) [Remastered]' });
  expect(parts('Night Ferry - Live at the Harbour')).toEqual({ main: 'Night Ferry', aside: 'Live at the Harbour' });
  // Only what is known to stand beside a name. Everything else belongs to it.
  for (const t of ['Night - Ferry', '(What) A Night', '(Untitled)', '1984', 'X']) expect(parts(t)).toEqual({ main: t, aside: '' });
});
it('breaks lines where they read well', () => {
  expect(lines('Lady in Satin'.split(' '), 2, width)).toEqual(['Lady', 'in Satin']);
  expect(lines('Songs for the Night Ferry'.split(' '), 2, width)).toEqual(['Songs for', 'the Night Ferry']);
  expect(lines(['a', 'b', 'c'], 3, width)).toEqual(['a', 'b', 'c']);
});
it('keeps every word, whatever the script', () => {
  for (const t of ['夜の港で待っている灯台の歌', 'Тихая гавань', 'أغاني الميناء الهادئ', 'One two three four five six seven eight']) {
    const { list, join } = pieces(t);
    for (let n = 1; n <= Math.min(4, list.length); n++) expect(lines(list, n, width, join).join(join)).toBe(t);
  }
});
it('makes a title as large as its place allows, and no larger', () => {
  for (const t of ['X', 'Low Tide Radio', 'Donaudampfschifffahrtsgesellschaft', 'The Extraordinary Account of a Winter Spent Beside the Harbour']) {
    const s = fit(t, { width: 900, height: 400 }, width, { leading: 0.9, min: 1 });
    expect(Math.max(...s.lines.map(width)) * s.size).toBeLessThanOrEqual(900);
    expect(s.lines.length * 0.9 * s.size).toBeLessThanOrEqual(400);
    expect(s.size).toBeGreaterThan(40);
  }
  expect(fit('', { width: 900, height: 400 }, width).lines).toEqual(['']);
});

it('can be read on any cover', () => {
  const steps = ['00', '40', '80', 'c0', 'ff'], all = steps.flatMap((r) => steps.flatMap((g) => steps.map((b) => `#${r}${g}${b}`)));
  for (const [n, a] of all.entries()) for (const b of [all[(n * 37 + 11) % all.length], '#ffffff', '#000000']) {
    const i = issue([a, b, all[(n * 53 + 5) % all.length], '#808080']), say = `${a} ${b} ${JSON.stringify(i)}`;
    expect(contrast(i.words, i.field), say).toBeGreaterThanOrEqual(6.9);
    expect(contrast(i.soft, i.field), say).toBeGreaterThanOrEqual(4.5);
  }
});
it('takes the colour people would remember', () => {
  // A black cover with skin in it stays dark. One with a real red turns red.
  expect(strength(issue(['#0d0c0b', '#7a5f4e', '#3a2a22', '#a88a74']).field)).toBeLessThan(0.04);
  expect(apart(issue(['#0d0c0b', '#c01810', '#3a2a22', '#e8e0d8']).field, '#b02e1e')).toBeLessThan(0.12);
  // Without a cover there is only paper.
  expect(issue([]).field).toMatch(/^#e/);
});
it('never leaves a sign alone on a line', () => {
  expect(pieces('Night +').list).toEqual(['Night\u00a0+']);
  expect(pieces('Salt & Water !').list).toEqual(['Salt', '&', 'Water\u00a0!']);
});
it('says each fact once', () => {
  expect(once(['Album, 2013', '13 songs, 74 minutes', '2013', ''])).toEqual(['Album, 2013', '13 songs, 74 minutes']);
  expect(once(['Playlist', 'Playlist \u2022 2026', '100 songs'])).toEqual(['Playlist \u2022 2026', '100 songs']);
  expect(once(['EP', 'EP', '5 songs'])).toEqual(['EP', '5 songs']);
  expect(once(['1 song', '11 songs'])).toEqual(['1 song', '11 songs']);
});
it('takes the width of a typeface from a variable, because the build breaks one that stands beside `font`', () => {
  const at = new URL('../src/profiles/editorial/', import.meta.url);
  for (const f of readdirSync(at)) if (f.endsWith('.svelte')) expect(readFileSync(new URL(f, at), 'utf8'), f).not.toMatch(/font-stretch:\s*[\w.]+%?;|font: [^}]*settings: /);
});
