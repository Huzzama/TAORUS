import { describe, expect, it, vi } from 'vitest';

// The tests have no page, so this is the little of one that resting touches.
function page() {
  const video = (muted: boolean, loop: boolean, boxed = false) => ({ paused: false, muted, loop, isConnected: true, closest: () => (boxed ? {} : null), pause() { this.paused = true; }, async play() { this.paused = false; } });
  const banner = video(true, true), song = video(false, false), film = video(true, true, true), marks = new Map<string, string>();
  const document = { getElementById: () => ({}), querySelectorAll: () => [banner, song, film], documentElement: { setAttribute: (k: string, v: string) => marks.set(k, v), removeAttribute: (k: string) => marks.delete(k) } };
  vi.stubGlobal('document', document);
  vi.stubGlobal('dispatchEvent', () => true);
  return { banner, song, film, marks };
}

describe('a page that nobody sees', () => {
  it('stops its decoration, never the music, and starts it again when it is shown', async () => {
    const { rest, rests, settle } = await import('../src/rest');
    const p = page();
    settle();
    expect(p.banner.paused).toBe(false);
    rests(true);
    rest(true);
    expect([p.banner.paused, p.song.paused, p.film.paused]).toEqual([true, false, false]);
    expect(p.marks.get('data-taorus-rest')).toBe('deep');
    // The page starts its banner again, and the next report stops it again.
    p.banner.paused = false;
    settle();
    expect(p.banner.paused).toBe(true);
    rest(false);
    expect(p.banner.paused).toBe(false);
    expect(p.marks.size).toBe(0);
  });
});
