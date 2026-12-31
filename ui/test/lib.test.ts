import { readdirSync, readFileSync } from 'node:fs';
import { typed } from '../src/lib/searchbox.svelte';
import { check } from '../src/lib/check';
import { pick, type Entry } from '../src/lib/lrclib';
import { parseLrc } from '../../shared/lrc';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Covers, tiles } from '../src/lib/covers.svelte';
import type { Item, Playback, Queue, Reply, Request } from '../../shared';
import { clock, sized } from '../src/lib/format';
import { spring } from '../src/lib/stage';

it('formats times', () => {
  expect([clock(0), clock(65.9), clock(3723), clock(null), clock(NaN)]).toEqual(['0:00', '1:05', '1:02:03', '', '']);
});

it('asks image hosts for a sensible size and leaves others alone', () => {
  expect(sized('https://lh3.googleusercontent.com/x=w544-h544-l90', 120)).toBe('https://lh3.googleusercontent.com/x=w120-h120-l90');
  expect(sized('https://resources.tidal.com/images/a/b/640x640.jpg', 200)).toBe('https://resources.tidal.com/images/a/b/320x320.jpg');
  expect(sized('https://i.ytimg.com/vi/x/hq720.jpg', 120)).toBe('https://i.ytimg.com/vi/x/hq720.jpg');
  expect(sized(null, 100)).toBeNull();
  // A wide picture in a square place needs enough height.
  const wide = 'https://is1-ssl.mzstatic.com/image/thumb/a/1200x600bb.webp';
  expect([sized(wide, 300), sized(wide, 300, true)].map((u) => u!.split('/').at(-1))).toEqual(['300x150bb.webp', '600x300bb.webp']);
});

it('settles within the time a layout change may take', () => {
  for (const motion of [{ stiffness: 190, damping: 25 }, { stiffness: 260, damping: 27 }]) {
    const s = spring(motion);
    expect(s.duration).toBeGreaterThan(300);
    expect(s.duration).toBeLessThan(1600);
    expect(s.easing).toMatch(/^linear\(0, .*, 1\)$/);
  }
});

describe('timed lyrics from LRCLIB', () => {
  const song = { title: 'Café (feat. Someone)', artists: [{ name: 'The Band', id: null }], subtitle: '', duration: 200 } as unknown as Item;
  const entry = (o: Partial<Entry>): Entry => ({ trackName: 'Cafe', artistName: 'The Band', duration: 201, instrumental: false, syncedLyrics: '[00:01.00] x', plainLyrics: null, ...o });
  it('takes the closest recording of the same song', () => {
    expect(pick([entry({ duration: 203 }), entry({ duration: 200 })], song)?.duration).toBe(200);
  });
  it('refuses another version, another artist, a nameless entry and one without times', () => {
    for (const o of [{ duration: 230 }, { artistName: 'Others' }, { artistName: '' }, { trackName: 'Cafe Noir' }, { syncedLyrics: null, plainLyrics: null }]) expect(pick([entry(o)], song)).toBeNull();
    expect(pick([entry({})], { ...song, duration: null })).toBeNull();
  });
  it('takes words without times only when no timed entry fits', () => {
    const words = entry({ syncedLyrics: null, plainLyrics: 'x', duration: 200 });
    expect(pick([words], song)).toBe(words);
    expect(pick([words, entry({ duration: 202 })], song)?.syncedLyrics).toBeTruthy();
  });
  it('reads times, repeated times and an empty line', () => {
    expect(parseLrc('[ar:X]\n[00:02.50][00:10.05]Hello\n[00:05.00]').map((l) => [l.at, l.text])).toEqual([[2.5, 'Hello'], [5, ''], [10.05, 'Hello']]);
  });
});

describe('the service check', () => {
  it('tests everything on the stand-in service and changes only its own playlist', async () => {
    const asked: Request[] = [];
    const song = (id: string) => ({ kind: 'track', id, title: id, artists: [], play: {}, saved: true }) as unknown as Item;
    const page = (items: Item[]) => ({ type: 'page', page: { sections: [{ items, all: null }], more: null, header: null, message: null } }) as unknown as Reply;
    const mine = { kind: 'playlist', id: 'new', title: 'TAORUS test' } as unknown as Item;
    const steps = await check({
      ask: async (r) => { asked.push(r); if (r.op === 'search') return page([]); if (r.op === 'createPlaylist') return { type: 'created', item: mine }; if (r.op === 'deletePlaylist' || r.op === 'inspect') return { type: 'done' }; return page([song('a')]); },
      playback: () => ({}) as Playback, queue: () => ({ items: [], index: null }) as unknown as Queue, signedIn: () => true,
    }, false, () => {});
    expect(steps.some((s) => s.result === 'skipped' && s.name === 'Saving and playlists')).toBe(true);
    expect(asked.map((r) => r.op).filter((o) => /save|playlist/i.test(o))).toEqual([]);
  });
});

describe('search box', () => {
  it('splits a proposal at what was typed, accents or not', () => {
    expect(typed('carín león', 'carin')).toEqual(['carín', ' león']);
    expect(typed('carin leon', 'CARIN ')).toEqual(['carin', ' leon']);
    expect(typed('best of carin', 'carin')).toEqual(['', 'best of carin']);
    expect(typed('carin', '')).toEqual(['', 'carin']);
  });
});

it('asks TIDAL for the sizes that playlists and videos exist in', () => {
  const at = (size: string) => `https://resources.tidal.com/images/a/b/${size}.jpg`;
  expect([100, 200, 700, 2000].map((px) => sized(at('750x750'), px))).toEqual([at('160x160'), at('320x320'), at('750x750'), at('1080x1080')]);
  expect([100, 400, 700, 2000].map((px) => sized(at('1080x720'), px))).toEqual([at('160x107'), at('480x320'), at('750x500'), at('1080x720')]);
});

describe('covers for playlists without their own', () => {
  const list = (id: string) => ({ id, kind: 'playlist', title: id, artwork: null }) as Item;
  const row = (artwork: string | null) => ({ id: 'x', kind: 'track', title: '', artwork }) as Item;
  const u = (n: number) => `https://a.tidal.com/${n}`;
  let store: Record<string, string>;
  beforeEach(() => {
    store = {};
    vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } });
  });
  const settle = () => new Promise((r) => setTimeout(r, 5));

  it('uses four covers, and does what it can with fewer', () => {
    expect(tiles([])).toEqual([]);
    expect(tiles(['a'])).toEqual(['a']);
    expect(tiles(['a', 'b'])).toEqual(['a', 'b', 'b', 'a']);
    expect(tiles(['a', 'b', 'c'])).toEqual(['a', 'b', 'c', 'a']);
    expect(tiles(['a', 'b', 'c', 'd', 'e'])).toEqual(['a', 'b', 'c', 'd']);
    expect(tiles(['a', 'a', 'a', 'a'])).toEqual(['a']);
    expect(tiles(['a', 'a', 'b', 'b'])).toEqual(['a', 'a', 'b', 'b']);
  });

  it('looks a playlist up once and remembers it after a restart', async () => {
    const look = vi.fn(async () => [u(1), u(2)]);
    const c = new Covers(look);
    c.want(list('p')); c.want(list('p'));
    await settle();
    c.want(list('p'));
    const later = new Covers(look);
    later.want(list('p'));
    await settle();
    expect(look).toHaveBeenCalledTimes(1);
    expect(later.of(list('p'))).toEqual([u(1), u(2)]);
  });

  it('remembers an empty playlist, but not a failed lookup', async () => {
    const empty = vi.fn(async () => []);
    const c = new Covers(empty);
    c.want(list('p')); await settle(); c.want(list('p')); await settle();
    expect(empty).toHaveBeenCalledTimes(1);
    const fails = vi.fn(async () => { throw new Error(); });
    const d = new Covers(fails);
    d.want(list('q')); await settle(); d.want(list('q')); await settle();
    expect(fails).toHaveBeenCalledTimes(2);
  });

  it('learns from an opened playlist, skips tracks without a cover, and looks again after a change', async () => {
    const look = vi.fn(async () => [u(9)]);
    const c = new Covers(look);
    c.learn(list('p'), [row(null), row(u(1)), row(u(2))]);
    c.want(list('p')); await settle();
    expect(look).not.toHaveBeenCalled();
    expect(c.of(list('p'))).toEqual([u(1), u(2)]);
    c.forget('p');
    expect(c.of(list('p'))).toEqual([u(1), u(2)]);
    c.want(list('p')); await settle();
    expect(c.of(list('p'))).toEqual([u(9)]);
  });

  it('ignores a damaged or unsafe store', () => {
    store['taorus.covers.v1'] = '{oops';
    expect(new Covers(async () => []).of(list('p'))).toEqual([]);
    store['taorus.covers.v1'] = JSON.stringify({ p: { at: Date.now(), images: ['http://elsewhere/x'] } });
    expect(new Covers(async () => []).of(list('p'))).toEqual([]);
  });
});

describe('search fields', () => {
  // Enter in a form presses its first submit button, and a button without a type is one.
  // In 0.8.0.0 to 0.10.0.0, Enter in Spotify Default's search saved the first proposal.
  it('hold no button that Enter could press', () => {
    for (const p of readdirSync('ui/src/profiles')) {
      if (p.includes('.')) continue;
      const search = readFileSync(`ui/src/profiles/${p}/Search.svelte`, 'utf8');
      const inside = [...search.matchAll(/import \w+ from '\.\.\/\.\.\/kit\/(\w+)\.svelte'/g)].map((m) => readFileSync(`ui/src/kit/${m[1]}.svelte`, 'utf8'));
      for (const source of [search, ...inside]) for (const [tag] of source.matchAll(/<button\b[^>]{0,80}/g)) expect(tag, p).toContain('type="button"');
    }
  });
});
