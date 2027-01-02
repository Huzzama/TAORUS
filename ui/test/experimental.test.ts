import { describe, expect, it } from 'vitest';
import { contrast } from '../src/media/palette';
import { DARK, lot, onBlack, PAIRS, PALE, wear } from '../src/profiles/experimental/colour';
import { bars, number, sign, writes } from '../src/profiles/experimental/sign';

const box = { width: 350, height: 154 };
/** Every place that a path goes to, without the sizes of its arcs. */
const points = (d: string) => { const out: [number, number][] = []; let x = 0, y = 0; for (const [, c, a] of d.matchAll(/([MLHVAhvzZ])([^MLHVAhvzZ]*)/g)) { const n = a.trim().split(/[\s,]+/).map(Number); if (c === 'M' || c === 'L') [x, y] = n; else if (c === 'H') x = n[0]; else if (c === 'V') y = n[0]; else if (c === 'A') [x, y] = n.slice(5); else if (c === 'h') x += n[0]; else if (c === 'v') y += n[0]; else continue; out.push([x, y]); } return out; };

describe('Experimental', () => {
  it('has a shape for every letter, number, sign and accent', () => {
    for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&') { const s = sign(`${c}A`, box, { disc: false })!; expect(s.lines[0].path.length, c).toBeGreaterThan(sign('A', box)!.lines[0].path.length); }
    for (const t of ['Beyoncé', 'Sigur Rós', 'Mötley Crüe', 'Ça va, garçon?', 'Łódź', 'Señorita', 'Håkan Hellström', 'Øya', 'Dvořák', 'İstanbul', 'Őrült nők', 'Ștefan', 'Æther', '(What’s the Story) Morning Glory?', 'AC/DC', 'P!nk', '#1', '“Heroes”', 'Straße', 'Wait…']) expect(writes(t), t).toBe(true);
  });
  it('draws an accent and never leaves one out', () => {
    for (const [a, b] of [['é', 'e'], ['ñ', 'n'], ['ü', 'u'], ['ç', 'c'], ['ø', 'o'], ['ł', 'l'], ['ą', 'a']]) expect(sign(`x${a}x`, box, { disc: false })!.lines[0].path, a).not.toBe(sign(`x${b}x`, box, { disc: false })!.lines[0].path);
  });
  it('says so when it cannot write a name', () => { for (const t of ['東京', 'Тихая', 'أغاني', '서울', 'Night 東京', '', '   ', '★', '???']) expect(sign(t, box), t).toBeNull(); });
  it('stays inside its box, in both sets of corners', () => {
    for (const t of ['X', 'Ágætis byrjun'.replace('æ', 'ae'), 'Low Tide Radio', '1999', 'Donaudampfschifffahrt', 'The Extraordinary Account of a Winter Beside the Harbour', 'Çınar']) for (const cut of [false, true]) {
      if (!writes(t)) continue;
      const s = sign(t, box, { cut })!;
      expect(s.width).toBeLessThanOrEqual(350.1); expect(s.height).toBeLessThanOrEqual(154.1);
      for (const l of s.lines) { expect(l.path).not.toContain('NaN'); for (const [x, y] of points(l.path)) { expect(x).toBeGreaterThan(-0.6); expect(x).toBeLessThan(s.width + 0.6); expect(y).toBeGreaterThan(-0.6); expect(y).toBeLessThan(s.height + 0.6); } }
    }
  });
  it('is the same each time, has one record at most, and gives up when letters get too thin', () => {
    expect(sign('Low Tide Radio', box)).toEqual(sign('Low Tide Radio', box));
    expect(sign('Zoo Loop Room', box)!.lines.filter((l) => l.disc).length).toBe(1);
    expect(sign('Donaudampfschifffahrtsgesellschaft', box, { least: 14 })).toBeNull();
    expect(number('a')).toBe(number('a')); expect(bars('Paper Boats')).toBe(bars('Paper Boats')); expect(bars('Paper Boats')).not.toBe(bars('Paper Boat'));
  });
  it('can be read in every pair of colours, whatever the cover', () => {
    for (const p of [...PAIRS, PALE, DARK]) { expect(contrast(p.ink, p.field), p.name).toBeGreaterThanOrEqual(4.5); expect(contrast(p.on, p.spot), p.name).toBeGreaterThanOrEqual(4.5); expect(contrast(onBlack(p), '#09090a'), p.name).toBeGreaterThanOrEqual(4.5); }
    expect(wear([]).name).toBe('bone'); expect(wear(['#101010', '#222222']).name).toBe('black'); expect(wear(['#c01818']).name).toMatch(/orange|pink/); expect(wear(['#1b3f9c']).name).toBe('blue'); expect(wear(['#2f7a3c']).name).toMatch(/green|lime/); expect(wear(['#d8b52a']).name).toMatch(/lime|orange/);
    expect(lot(5)).toBe(lot(5));
  });
});
