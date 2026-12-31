import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Item, Page } from '../../shared';
import { design, hash, isDesign } from '../src/media/design';
import { Designs, Recent } from '../src/media/memory';
import { contrast, ink, lightness, palette, readable, strength } from '../src/media/palette';
import { candidates, choose, nearest, sift, type Candidate, distinct, ofEra, print64, scans } from '../src/media/photos';
import { who } from '../src/media/who';
import { phase, Spring } from '../src/media/objects/common';
import { leaves } from '../src/media/paint';
import { completed, formatFor, labelIn, progress, releaseOf, trackOf, sides, yearIn } from '../src/media/release';

const song = (id: string, extra: Partial<Item> = {}): Item => ({
  id, kind: 'track', title: `Song ${id}`, subtitle: '', artists: [{ name: 'Ann', id: 'a1' }], album: { id: 'b1', name: 'Record' }, artwork: 'https://x/c.jpg', duration: 200,
  explicit: false, quality: null, play: {}, open: null, saved: null, save: null, entry: null, editable: false, ...extra,
});
const page = (tracks: Item[], facts: string[], subtitle = ''): Page => ({
  header: song('b1', { kind: 'album', title: 'Record', subtitle }), description: '', facts, filters: [], more: null, message: null,
  sections: [{ title: '', layout: 'list', items: tracks, all: null }],
});

describe('releases', () => {
  it('gives songs of one album the same key, on one service only', () => {
    expect(releaseOf('tidal', song('1')).key).toBe(releaseOf('tidal', song('2')).key);
    expect(releaseOf('tidal', song('1')).key).not.toBe(releaseOf('youtube-music', song('1')).key);
    expect(releaseOf('tidal', song('1', { album: null })).key).not.toBe(releaseOf('tidal', song('2', { album: null })).key);
  });
  it('copes with singles, long mixes and nothing at all', () => {
    expect(releaseOf('youtube-music', song('1', { album: null }))).toMatchObject({ kind: 'single', title: 'Song 1', complete: true });
    const mix = releaseOf('youtube-music', song('1', { album: null, duration: 5400, kind: 'video', artists: [], subtitle: 'Radio show' }));
    expect(mix).toMatchObject({ kind: 'mix', artist: 'Radio show' });
    expect(formatFor(mix, 'auto')).toBe('cassette');
    expect(releaseOf('tidal', song('1', { artwork: null, artists: [] }))).toMatchObject({ cover: null, artist: '', artistId: null });
  });
  it('reads year and label only where the service gives them', () => {
    const r = releaseOf('tidal', song('1')), many = ['1', '2', '3', '4'].map((i) => song(i));
    const full = completed(r, page(many, ['4 tracks, 13 min', '1997-01-20', '℗ 1996 Daft Life Limited, under exclusive licence to Others']));
    expect(full).toMatchObject({ year: 1997, label: 'Daft Life Limited', kind: 'album', complete: true });
    expect(formatFor(full, 'auto')).toBe('cd');
    expect(formatFor(full, 'vinyl')).toBe('vinyl');
    expect(completed(r, page([song('1')], []))).toMatchObject({ year: null, label: null, kind: 'single' });
    expect([yearIn('1:58 min', '20250 plays', 'Album • 2013'), yearIn('3000 plays'), labelIn('© 2020'), labelIn(null)]).toEqual([2013, null, null, null]);
  });
  it('splits sides and follows the music across them', () => {
    const t = [100, 100, 100, 100, 100, 100].map((duration, n) => song(String(n), { duration }));
    expect(sides(t).map((s) => s.length)).toEqual([3, 3]);
    expect(progress(t, '1', 50, 100)).toEqual({ side: 0, at: 0.5, index: 1 });
    expect(progress(t, '3', 0, 100)).toEqual({ side: 1, at: 0, index: 3 });
    expect(progress(t, 'other', 30, 60)).toEqual({ side: 0, at: 0.5, index: -1 });
    expect(sides([song('1')]).map((s) => s.length)).toEqual([1, 0]);
    expect(sides([]).map((s) => s.length)).toEqual([0, 0]);
  });
});

describe('colours and designs', () => {
  const pixels = (...blocks: [number, number, number, number][]) => blocks.flatMap(([r, g, b, n]) => Array.from({ length: n }, () => [r, g, b, 255]).flat());
  it('finds the main colours and ignores a stray pixel', () => {
    const c = palette(pixels([200, 30, 30, 400], [20, 40, 160, 300], [240, 240, 235, 200], [0, 255, 0, 2]));
    expect(c).toHaveLength(4);
    expect(c.slice(0, 3).sort()).toEqual(['#1428a0', '#c81e1e', '#f0f0eb']);
    expect(c).not.toContain('#00ff00');
  });
  it('always gives four different colours, even for a grey or empty picture', () => {
    for (const p of [pixels([90, 90, 90, 50]), pixels([0, 0, 0, 50]), pixels([255, 255, 255, 50]), []]) expect(new Set(palette(p)).size).toBe(4);
  });
  it('is the same for the same seed, readable, and different for others', () => {
    for (const base of [['#c81e1e', '#1428a0', '#f0f0eb', '#222222'], ['#f5e9c8', '#e0b040', '#ffffff', '#a07040'], ['#000000', '#101010', '#202020', '#303030']]) {
      for (let s = 0; s < 60; s++) {
        const d = design(s, base);
        expect(design(s, base)).toEqual(d);
        expect(isDesign(JSON.parse(JSON.stringify(d)))).toBe(true);
        expect(contrast(d.ground, d.ink)).toBeGreaterThan(4.5);
        expect(contrast(d.ground, d.accent)).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(hash('tidal:album:1')).not.toBe(hash('tidal:album:2'));
    expect([ink('#ffffff'), ink('#000000'), contrast(readable('#777777', '#808080'), '#808080') >= 4.5]).toEqual(['#12100f', '#ffffff', true]);
  });
});

describe('the song in its album', () => {
  it('is found by number, or by a name that only one track has', () => {
    const l = [song('a'), song('b'), song('c'), song('d')];
    l[0].title = 'Intro'; l[1].title = 'Love of My Life'; l[2].title = l[3].title = 'Reprise';
    const other = (title: string) => ({ ...song('elsewhere'), title });
    expect([trackOf(l, l[2])?.id, trackOf(l, other('Love Of My Life'))?.id, trackOf(l, other('Reprise')), trackOf(l, other('Another'))]).toEqual(['c', 'b', null, null]);
  });
  it('is found when only one place names the guest, but never another version', () => {
    const l = [{ ...song('a'), title: 'Copper (feat. Ines Calloway)', duration: 200 }, { ...song('b'), title: 'Copper - Live', duration: 260 }];
    const other = (title: string, duration: number) => ({ ...song('x'), title, duration });
    expect([trackOf(l, other('Copper', 201))?.id, trackOf(l, other('Copper', 260)), trackOf(l, other('Copper - Live', 260))?.id]).toEqual(['a', null, 'b']);
  });
});

describe('memory', () => {
  it('keeps ten albums, frees the oldest, and never the one in use', () => {
    const freed: string[] = [], r = new Recent<number>((_, k) => freed.push(k));
    for (let i = 0; i < 12; i++) { r.set(`a${i}`, i); r.get('a0'); }
    expect(r.size).toBe(10);
    expect(freed).toEqual(['a1', 'a2']);
    expect(r.get('a0')).toBe(0);
  });
  it('lets go of what has not been used for a while', () => {
    let now = 0;
    const freed: string[] = [], r = new Recent<number>((_, k) => freed.push(k), 10, 1000, () => now);
    r.set('old', 1); now = 900; r.set('new', 2); now = 1500; r.sweep();
    expect(freed).toEqual(['old']);
    r.set('new', 3);
    r.clear();
    expect(freed).toEqual(['old', 'new', 'new']);
  });

  let store: Record<string, string>;
  beforeEach(() => {
    store = {};
    vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; } });
  });
  it('stores designs in little space, and rejects damaged ones', () => {
    const d = design(1, ['#c81e1e', '#1428a0', '#f0f0eb', '#222222']);
    new Designs().keep('k', d);
    expect(new Designs().get('k')).toEqual(d);
    expect(JSON.stringify(store).length).toBeLessThan(500);
    store['taorus.designs.v1'] = JSON.stringify({ k: d, bad: { ...d, colours: ['red'] }, worse: null });
    expect(new Designs().size).toBe(1);
    store['taorus.designs.v1'] = 'oops';
    expect(new Designs().size).toBe(0);
    new Designs().clear();
    expect(store).toEqual({});
  });
});

describe('photographs', () => {
  const c = (title: string, extra: Partial<Candidate> = {}): Candidate => ({ title, url: 'https://upload.wikimedia.org/x', author: 'Bo', licence: 'CC BY-SA 4.0', page: '', year: null, width: 1200, height: 900, mime: 'image/jpeg', ...extra });
  it('drops logos, small files, unclear licences and near copies', () => {
    const kept = sift([
      c('File:Ann live 2019 (12).jpg'), c('File:Ann live 2019 (13).jpg'), c('File:Ann logo.png'), c('File:Ann small.jpg', { width: 300 }), c('File:Ann.svg', { mime: 'image/svg+xml' }),
      c('File:Ann fair use.jpg', { licence: 'Fair use' }), c('File:Ann unknown.jpg', { author: '' }), c('File:Ann in Paris.jpg', { licence: 'Public domain' }), c('File:Ann clip.webm', { mime: 'video/webm' }),
    ]);
    expect(kept.map((k) => k.title)).toEqual(['File:Ann live 2019 (12).jpg', 'File:Ann in Paris.jpg']);
  });
  it('chooses at random without repeating, the same way for the same seed', () => {
    const l = Array.from({ length: 30 }, (_, i) => i);
    expect(choose(l, 5, 3)).toEqual(choose(l, 5, 3));
    expect(new Set(choose(l, 10, 9)).size).toBe(10);
    expect(choose([1, 2], 5, 1)).toHaveLength(2);
  });
  it('asks for one artist exactly, stops at the limit, and gives up when unsure', async () => {
    const asked: URL[] = [];
    const web = (names: string[]) => async (u: string) => {
      const url = new URL(u); asked.push(url);
      const p = url.searchParams;
      if (p.get('list') === 'search') return { query: { search: p.get('srsearch')!.startsWith('haswbstatement:P4576') ? [] : names.map((_, n) => ({ title: `Q${n}` })) } };
      if (p.get('action') === 'wbgetentities') return { entities: Object.fromEntries(names.map((n, i) => [`Q${i}`, { labels: { en: { value: n } }, claims: { P373: [{ mainsnak: { datavalue: { value: 'Ann (singer)' } } }] } }])) };
      return { query: { pages: Array.from({ length: 60 }, (_, n) => ({ title: `File:${n}.jpg`, imageinfo: [{ thumburl: n === 0 ? 'http://elsewhere/x.jpg' : 'https://upload.wikimedia.org/x.jpg', width: 900, height: 900, mime: 'image/jpeg', extmetadata: { Artist: { value: '<a href="x">Bo &amp; Co</a>' }, LicenseShortName: { value: 'CC BY 2.0' } } }] })) } };
    };
    const look = async (id: string | null, name: string, of: string[]) => candidates(await who('tidal', id, name, web(of)), 50, null, web(of));
    const found = await look('5', 'Ann', ['Ann', 'Ann Other']);
    expect(found).toHaveLength(49);
    expect(found[0].author).toBe('Bo & Co');
    expect(found[0].url).toBe('https://upload.wikimedia.org/x.jpg');
    expect(asked.at(-1)!.searchParams.get('gsrlimit')).toBe('50');
    expect(await look('5', 'Ann', ['Ann', 'Ann'])).toEqual([]);
    expect(await look('5', 'Ann', ['Anne'])).toEqual([]);
    expect(await look(null, '', ['Ann'])).toEqual([]);
  });
});

describe('the right photographs', () => {
  it('come from the time of the release', () => {
    const at = (year: number | null) => ({ year });
    expect(ofEra([at(1997), at(1999), at(2000), at(2016), at(null)], 1997)).toEqual([at(1997), at(1999)]);
    expect(ofEra([at(1997), at(null)], null)).toHaveLength(2);
    expect(nearest([at(null), at(2016), at(1990)], 1997)).toEqual([at(1990), at(2016), at(null)]);
  });
  it('do not repeat, even as a crop with another name', () => {
    const shot = (f: (n: number) => number) => print64(Array.from({ length: 72 * 4 }, (_, n) => f(Math.floor(n / 4))));
    const a = shot((n) => (n * 37) % 255), b = shot((n) => (n * 37) % 255 + (n === 5 ? 9 : 0)), c = shot((n) => (n * 91 + 40) % 251);
    expect(distinct([{ item: 'a', print: a }, { item: 'b', print: b }, { item: 'c', print: c }, { item: 'unread', print: null }], 5)).toEqual(['a', 'c', 'unread']);
    expect(distinct([{ item: 1, print: null }, { item: 2, print: null }], 1)).toEqual([1]);
  });
  it('scans leave out the front and everything unapproved', async () => {
    const i = (types: string[], extra = {}) => ({ types, approved: true, front: false, thumbnails: { large: 'http://coverartarchive.org/release/x/1-500.jpg' }, ...extra });
    const got = await scans('x', async () => ({ images: [i(['Front', 'Booklet'], { front: true }), i(['Booklet']), i(['Medium'], { approved: false }), i(['Sticker'])] }));
    expect(got.map((g) => [g.scan, g.url.slice(0, 8)])).toEqual([['Booklet', 'https://']]);
    expect(await scans('x', async () => { throw new Error('404'); })).toEqual([]);
  });
});

describe('movement', () => {
  it('can be turned around at any moment and still arrives', () => {
    const s = new Spring(0);
    s.target = 1;
    for (let i = 0; i < 12; i++) s.step(1 / 60);
    expect(s.value).toBeGreaterThan(0.1);
    s.target = 0;
    let steps = 0;
    while (s.step(1 / 60) && steps < 600) steps++;
    expect(s.value).toBe(0);
    expect(steps).toBeLessThan(200);
  });
  it('stays calm after a long pause between two pictures', () => { const s = new Spring(0); s.target = 1; s.step(5); expect(Math.abs(s.value)).toBeLessThan(1.5); });
  it('jumps when motion is reduced', () => { const s = new Spring(0); s.target = 1; s.step(1 / 60, true); expect(s.value).toBe(1); });
  it('phases start, end and never leave their range', () => { expect([phase(0.1, 0.2, 0.6), phase(0.9, 0.2, 0.6)]).toEqual([0, 1]); expect(phase(0.4, 0.2, 0.6)).toBeCloseTo(0.5); });
});

describe('the booklet', () => {
  const lines = (n: number) => ({ lines: Array.from({ length: n }, (_, i) => ({ at: null, text: `line ${i}` })), source: null });
  const base = { key: 'x', kind: 'album' as const, title: 'T', artist: 'A', artistId: null, year: null, label: null, copyright: null, about: '', cover: null, complete: true };
  const songs = [song('a'), song('b')];
  it('has a page only for what there is', () => {
    const none = leaves({ ...base, tracks: songs }, [], new Map([['a', null], ['b', null]]));
    expect(none.map((l) => l.kind)).toEqual(['cover', 'art', 'tracks', 'end']);
  });
  it('gives long lyrics more pages and always closes on an even count', () => {
    const l = leaves({ ...base, about: 'x', tracks: songs }, [{ role: 'r', names: ['n'] }], new Map([['a', lines(60)], ['b', lines(3)]]));
    expect(l.filter((x) => x.kind === 'lyrics')).toHaveLength(4);
    expect(l.length % 2).toBe(0);
    expect(l.at(-1)!.kind).toBe('end');
  });
});
