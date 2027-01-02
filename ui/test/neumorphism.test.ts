import { describe, expect, it } from 'vitest';
import { contrast } from '../src/media/palette';
import { GRAPHITE, PLAIN, PORCELAIN, tinted } from '../src/profiles/neu/colour';

describe('the colours of Neumorphism', () => {
  const covers = [['#111111'], ['#f4f4f4', '#eeeeee'], ['#0b1f5c', '#f6e04a'], ['#ffe600', '#101010'], ['#e0003c'], ['#35c759', '#1b2a1e'], ['#c9f2ff', '#8fd3e8'], ['#5b00ff', '#ff00aa']];
  it('can be read on every cover, by day and by night', () => {
    for (const c of covers) {
      const t = tinted(c);
      expect(contrast(t.room.ink, t.room.ground), c.join()).toBeGreaterThan(9);
      expect(contrast(t.room.soft, t.room.ground), c.join()).toBeGreaterThan(4.5);
      expect(contrast(t.live[0], t.room.ground), c.join()).toBeGreaterThan(4.3);
      expect(contrast(t.live[1], GRAPHITE.ground), c.join()).toBeGreaterThan(4.3);
      expect(contrast(t.on, t.lamp), c.join()).toBeGreaterThan(3);
    }
    expect(contrast(PORCELAIN.soft, PORCELAIN.ground)).toBeGreaterThan(4.5);
    expect(contrast(GRAPHITE.soft, GRAPHITE.ground)).toBeGreaterThan(7);
  });
  it('keeps its own lamp for a cover without colour', () => expect(tinted(['#808080', '#111111'])).toBe(PLAIN));
});
