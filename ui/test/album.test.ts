import { describe, expect, it } from 'vitest';
import type { Compilation, Item, Page } from '../../shared';
import { albumView, formOf, released, span } from '../src/lib/album';
import { mayBeVirtual, pageOf, partAt, partIs, partOf, partsOf, plainly, VIRTUAL } from '../src/lib/virtual';
import { fromWeb, MOST, printable, type WebPhoto } from '../src/media/photos';
import { PARTS, perPage } from '../src/media/paint';
import { formatFor, releaseOf, virtually } from '../src/media/release';
import { leads, short } from '../src/media/story';

const song = (id: string, extra: Partial<Item> = {}): Item => ({ id, kind: 'track', title: `Song ${id}`, subtitle: 'Ann', artists: [{ name: 'Ann', id: 'a1' }], album: { id: 'b1', name: 'Record' }, artwork: null, motion: null, duration: 200, explicit: false, quality: null, plays: null, tint: null, play: {}, open: null, saved: null, save: null, entry: null, editable: false, ...extra });
const page = (album: Page['album'], items: Item[], more: unknown = null): Page => ({ header: song('b1', { kind: 'album', title: 'Record', subtitle: 'Album 2004' }), banner: null, description: '', facts: [], filters: [], more, album, message: null, sections: [{ title: '', layout: 'list', items, all: null }] });
const info = { form: null, released: null, genre: null, label: null, copyright: null, count: null, duration: null, video: null };

describe('one view of an album for every service', () => {
  it('says what the service said, in one style', () => {
    expect(albumView(page({ ...info, form: 'EP', released: '2004-03-09', genre: 'Jazz', copyright: '(P) 2004 Example Records\n(C) 2004 Someone' }, [song('1'), song('2')]))).toEqual({
      form: 'EP', virtual: false, about: ['Jazz', '2004'], released: 'March 9, 2004', size: '2 songs, 7 min', rights: ['℗ 2004 Example Records', '© 2004 Someone'],
    });
  });
  it('leaves out what is missing instead of guessing', () => {
    expect(albumView(page(null, []))).toEqual({ form: 'Album', virtual: false, about: ['2004'], released: '', size: '', rights: [] });
    // A list that is not whole is not added up.
    expect(albumView(page(info, [song('1')], { next: 1 }))!.size).toBe('');
    expect(albumView(page({ ...info, count: 30 }, [song('1')]))!.size).toBe('30 songs');
    expect(albumView(page(info, [song('1', { duration: null })]))!.size).toBe('1 song');
  });
  it('is only for albums, and dates and lengths are in English', () => {
    expect(albumView({ ...page(info, []), header: song('p', { kind: 'playlist' }) })).toBeNull();
    expect([released('1997'), released(null), span(0), span(59 * 60), span(3600), span(5076)]).toEqual(['1997', '', '', '59 min', '1 hr', '1 hr 25 min']);
  });
});

const video = song('v1', { kind: 'video', album: null, duration: 5076, title: 'Night mix', artwork: 'https://x/v.jpg' });
const mix: Compilation = { video: 'v1', title: 'Night mix', channel: { name: 'Harbour', id: 'c1' }, description: 'Made at night.\n0:00 One\n4:00 Two\nhttps://example.org\n#mix #night', published: 'Apr 20, 2025', artwork: 'https://x/v.jpg', duration: 5076, source: 'chapters', chapters: [{ title: 'One', artist: 'Ann', start: 0, end: 240 }, { title: 'Two', artist: null, start: 240, end: 5076 }] };

describe('virtual albums', () => {
  it('asks only about long music without an album', () => {
    expect(mayBeVirtual(video)).toBe(true);
    for (const no of [null, song('1', { duration: 5076 }), { ...video, duration: 200 }, { ...video, duration: null }, partsOf(mix, video)[0]]) expect(mayBeVirtual(no)).toBe(false);
  });
  it('makes tracks that belong to the video and begin where they are', () => {
    const [one, two] = partsOf(mix, video);
    expect([one.id, one.duration, one.artists, two.artists, two.duration]).toEqual(['v1@0', 240, [{ name: 'Ann', id: null }], [], 4836]);
    expect(partOf(two)).toEqual({ video, start: 240 });
    expect([partIs(two), partIs(pageOf(mix, video).header!)]).toEqual([true, false]);
    expect([partAt(mix, 0), partAt(mix, 239), partAt(mix, 240), partAt(mix, 9999), partAt(null, 5)]).toEqual([0, 0, 1, 1, -1]);
    expect(partAt({ ...mix, chapters: mix.chapters.slice(1) }, 10)).toBe(-1);
  });
  it('never looks like an official release', () => {
    const p = pageOf(mix, video), v = albumView(p)!;
    expect([v.form, v.virtual, v.rights, formOf(p, p.header!)]).toEqual([VIRTUAL, true, [], VIRTUAL]);
    expect(p.album!.released).toBeNull();
    expect([v.released, v.size]).toEqual(['Published Apr 20, 2025', '2 songs, 1 hr 25 min']);
    expect(p.header!.album).toBeNull();
    expect(plainly(mix)).toBe('Made at night.');
  });
  it('invents no tracks when the video names none', () => {
    const p = pageOf({ ...mix, chapters: [], source: 'none' }, video);
    expect(p.sections).toEqual([]);
    expect(p.message).toContain('names no tracks');
  });
  it('gives the object on the table its parts', () => {
    const r = virtually(releaseOf('youtube-music', video), mix, partsOf(mix, video));
    expect(r).toMatchObject({ kind: 'mix', title: 'Night mix', artist: 'Harbour', year: 2025, complete: true });
    expect(r.tracks).toHaveLength(2);
    expect(formatFor(r, 'auto')).toBe('cassette');
    expect(virtually(releaseOf('youtube-music', video), { ...mix, chapters: [] }, []).tracks.map((t) => t.id)).toEqual(['v1']);
  });
});

describe('lyrics in the booklet', () => {
  it('fills its pages evenly', () => {
    expect([0, 1, 26, 28, 52, 53, 80].map((n) => [perPage(n), n && Math.ceil(n / perPage(n))])).toEqual([[1, 0], [1, 1], [26, 1], [14, 2], [26, 2], [18, 3], [20, 4]]);
    for (let n = 1; n < 300; n++) { const last = n - perPage(n) * (Math.ceil(n / perPage(n)) - 1); expect(perPage(n) <= PARTS && Math.ceil(n / perPage(n)) === Math.ceil(n / PARTS) && last > perPage(n) / 2 - 3, `${n} ${last}`).toBe(true); }
  });
});

describe('research and photographs', () => {
  it('asks for a song without its guests and the film it is from', () => {
    for (const [from, to] of [
      ['Flower in the Wind (feat. Somebody, Some One & the Others) [From "A Film"]', 'Flower in the Wind'], ['Song - 2011 Remaster', 'Song'], ['Record (Deluxe Edition)', 'Record'], ['Song feat. Bob', 'Song'],
      ['Saccharine', 'Saccharine'], ['(With You)', '(With You)'], ['F-1 Trillion', 'F-1 Trillion'], ['Letters from Home', 'Letters from Home'],
    ]) expect(short(from)).toBe(to);
    expect(leads('Ann, Bob & Carl').at(-1)).toBe('Ann');
  });
  it('takes ten photographs at most, each with its page', () => {
    const list: WebPhoto[] = Array.from({ length: 14 }, (_, n) => ({ url: `https://i.example/${n}.jpg`, page: `https://p.example/${n}`, host: 'p.example', title: 't', text: '', relation: 'era', kind: 'promo' }));
    const got = fromWeb(list);
    expect(got).toHaveLength(MOST);
    expect(got[3]).toMatchObject({ page: 'https://p.example/3', web: { host: 'p.example' }, licence: '', author: '' });
    expect([printable(1200, 900), printable(479, 900), printable(2400, 600), printable(600, 1500)]).toEqual([true, false, false, false]);
  });
});
