// Which lyrics are shown when two places answer at different speeds.
import { describe, expect, it, vi } from 'vitest';
import type { Lyrics } from '../../shared';
import { firstWords } from '../src/lib/words';

const timed = (source: string): Lyrics => ({ source, lines: [{ at: 1, text: 'a' }] }), plain = (source: string): Lyrics => ({ source, lines: [{ at: null, text: 'a' }] });
const after = <T>(ms: number, v: T | Error) => () => new Promise<T>((yes, no) => setTimeout(() => (v instanceof Error ? no(v) : yes(v)), ms));
const none = new Error('No lyrics here.');

describe('lyrics from two places', () => {
  it('does not ask the open database when the service is quick', async () => {
    const open = vi.fn(after(1, timed('open')));
    expect((await firstWords(after(5, timed('own')), open, 30)).source).toBe('own');
    await new Promise((r) => setTimeout(r, 50));
    expect(open).not.toHaveBeenCalled();
  });
  it('does not wait for a slow service', async () => {
    const start = performance.now();
    expect((await firstWords(after(2000, timed('own')), after(10, timed('open')), 20)).source).toBe('open');
    expect(performance.now() - start).toBeLessThan(500);
  });
  it('asks at once when the service has none, or none with times', async () => {
    const start = performance.now();
    expect((await firstWords(after(1, none), after(5, timed('open')), 5000)).source).toBe('open');
    expect((await firstWords(after(1, plain('own')), after(5, timed('open')), 5000)).source).toBe('open');
    expect(performance.now() - start).toBeLessThan(500);
  });
  it('prefers the words of the service when nobody has times, and passes on its reason when there are none', async () => {
    expect((await firstWords(after(30, plain('own')), after(1, plain('open')), 5)).source).toBe('own');
    expect((await firstWords(after(1, none), after(1, plain('open')), 5)).source).toBe('open');
    await expect(firstWords(after(1, none), after(1, null), 5)).rejects.toBe(none);
    await expect(firstWords(after(1, none), after(1, new Error('busy')), 5)).rejects.toBe(none);
    await expect(firstWords(after(1, none), null)).rejects.toBe(none);
    await expect(firstWords(after(1, plain('') && { source: '', lines: [] } as Lyrics), null)).rejects.toContain('no lyrics');
  });
});
