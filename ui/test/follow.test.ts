// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { ease, Follow, REST } from '../src/lib/follow';

const stage = (still = true) => {
  const pane = document.createElement('div'), line = document.createElement('p');
  let top = 1000;
  Object.defineProperties(pane, { clientHeight: { value: 500 }, clientWidth: { value: 300 }, scrollHeight: { value: 3000 } });
  pane.getBoundingClientRect = () => ({ top: 0 }) as DOMRect;
  line.getBoundingClientRect = () => ({ top: top - pane.scrollTop, height: 40 }) as DOMRect;
  const left = vi.fn();
  return { pane, left, move: (t: number) => { top = t; }, f: new Follow(pane, () => line, left, () => still) };
};
it('puts the middle of the line at its place, and stays inside the text', () => {
  const s = stage();
  s.f.go(); expect(s.pane.scrollTop).toBe(1020 - 500 * REST);
  s.move(10); s.f.go(); expect(s.pane.scrollTop).toBe(0);
  s.move(2990); s.f.go(); expect(s.pane.scrollTop).toBe(2500);
});
it('is left by scrolling, not by other keys or by a click on a line', () => {
  const s = stage();
  for (const e of [new Event('wheel'), new Event('touchmove'), new KeyboardEvent('keydown', { key: 'PageDown' })]) s.pane.dispatchEvent(e);
  expect(s.left).toHaveBeenCalledTimes(3);
  for (const e of [new KeyboardEvent('keydown', { key: 'l' }), new Event('scroll'), new MouseEvent('click')]) s.pane.dispatchEvent(e);
  expect(s.left).toHaveBeenCalledTimes(3);
  s.f.dispose(); s.pane.dispatchEvent(new Event('wheel'));
  expect(s.left).toHaveBeenCalledTimes(3);
});
it('starts quickly and settles', () => { expect([ease(0), ease(1), ease(2)]).toEqual([0, 1, 1]); expect(ease(0.5)).toBeGreaterThan(0.9); });
it('goes to the beginning when a timed song has no line yet, and stays where it is without times', () => {
  const s = stage(), f = new Follow(s.pane, () => null, s.left, () => true);
  s.pane.scrollTop = 900;
  f.go(); expect(s.pane.scrollTop).toBe(900);
  f.start = true; f.go(); expect(s.pane.scrollTop).toBe(0);
});
