import { describe, expect, it } from 'vitest';
import { candidates, sift } from '../src/media/photos';
import { leads, wider } from '../src/media/story';
import { who, work } from '../src/media/who';

/* eslint-disable @typescript-eslint/no-explicit-any */
const claim = (value: unknown) => [{ mainsnak: { datavalue: { value } } }];
const ANN = { labels: { es: { value: 'Ánn León' } }, claims: { P18: claim('Ann.jpg') }, sitelinks: { commonswiki: { title: 'Category:Ann León' }, eswiki: { title: 'Ann León' } } };
const picture = (title: string, year: number) => ({ title, imageinfo: [{ thumburl: `https://thumb.wikimedia.org/${title}?utm_source=x`, width: 2000, height: 1500, mime: 'image/jpeg', extmetadata: { Artist: { value: 'Bo' }, LicenseShortName: { value: 'CC BY-SA 4.0' }, DateTimeOriginal: { value: `${year}-06-04` } } }] });
/** A small invented Wikimedia. `works` are the artist's records and songs. */
function web(artist: any, works: Record<string, any> = {}, files: Record<string, any[]> = {}) {
  const asked: string[] = [];
  return { asked, ask: async (u: string) => {
    const url = new URL(u), p = url.searchParams, q = p.get('srsearch') ?? p.get('gsrsearch') ?? p.get('titles') ?? p.get('ids') ?? p.get('page') ?? '';
    asked.push(`${url.host} ${q}`);
    if (p.get('list') === 'search') return { query: { search: (q.includes('P175') ? Object.keys(works) : q.includes('P434') ? ['Q9'] : []).map((title) => ({ title })) } };
    if (p.get('action') === 'wbgetentities') return { entities: { Q9: artist, ...works } };
    if (p.get('prop') === 'extracts') return { query: { pages: [{ extract: `${q} (Hermosillo, 1989) is an invented singer who has made four records so far. The rest of the article goes on.` }] } };
    return { query: { pages: Object.entries(files).find(([k]) => q.startsWith(k))?.[1] ?? [] } };
  } };
}

describe('an artist in Wikidata', () => {
  it('keeps the pictures that are only linked, not named', async () => {
    const w = web(ANN), a = (await who('tidal', '5', 'Ann Leon', w.ask))!;
    expect(a).toEqual({ id: 'Q9', name: 'Ann Leon', category: 'Ann León', picture: 'Ann.jpg', articles: [{ language: 'es', title: 'Ann León' }] });
    expect(await who('tidal', '5', 'Another', w.ask)).toBeNull();
    expect((await who('youtube-music', null, 'Ann León, Bo Other', w.ask))?.name).toBe('Ann León');
    expect(await who('tidal', null, 'Ann León & Garfunkel', w.ask)).toBeNull();
    expect(leads('Tyler, The Creator')).toEqual(['Tyler, The Creator', 'Tyler']);
  });
  it('finds photographs by who is shown, then by collection, then the one of the entry', async () => {
    const a = (await who('tidal', '5', 'Ann León', web(ANN).ask))!;
    const both = await candidates(a, 10, 2026, web(ANN, {}, { haswbstatement: [picture('a.jpg', 2026)], deepcategory: [picture('a.jpg', 2026), picture('b.jpg', 2025), picture('Ann at Comic-Con.jpg', 2025)] }).ask);
    expect(sift(both).map((c) => c.title)).toEqual(['a.jpg', 'b.jpg']);
    const last = web(ANN, {}, { 'File:Ann.jpg': [picture('Ann.jpg', 2020)] });
    expect((await candidates(a, 10, null, last.ask)).map((c) => c.title)).toEqual(['Ann.jpg']);
    expect(await candidates(null, 10, null, last.ask)).toEqual([]);
  });
  it('does not take a record for the song of the same name, nor choose between two', async () => {
    const a = { id: 'Q9', name: 'Ann', category: null, picture: null, articles: [] }, make = (kind: string, title: string) => ({ labels: { en: { value: 'Muda' } }, claims: { P31: claim({ id: kind }) }, sitelinks: { enwiki: { title } } });
    const w = web(ANN, { Q1: make('Q482994', 'Muda (album)'), Q2: make('Q134556', 'Muda (song)') });
    expect((await work(a, 'MUDA', false, w.ask))?.[0].title).toBe('Muda (album)');
    expect((await work(a, 'Muda', true, w.ask))?.[0].title).toBe('Muda (song)');
    expect((await work(a, 'Muda', false, web(ANN, { Q1: { ...make('Q482994', 'x'), labels: { en: { value: 'Muda (10th Anniversary Edition)' } } }, Q2: make('Q482994', 'y') }).ask))?.[0].title).toBe('y');
    expect(await work(a, 'Muda', true, web(ANN, { Q1: make('Q134556', 'x'), Q2: make('Q134556', 'y') }).ask)).toBeNull();
  });
});

describe('without a story in MusicBrainz', () => {
  const ask = web(ANN).ask, of = { title: 'Muda', song: null, who: () => who('tidal', '5', 'Ann León', ask) };
  it('a page tells about the artist, and says so', async () => {
    const { pages: [p] } = await wider({ ...of, life: true }, ask);
    expect(p).toMatchObject({ heading: 'About Ann León', url: 'https://es.wikipedia.org/wiki/Ann_Le%C3%B3n', from: 'From the Spanish Wikipedia article “Ann León”, CC BY-SA 4.0, shortened' });
    expect(p.text).toMatch(/^Ann León is an invented singer/);
  });
  it('a song of an album does not repeat the artist', async () => { expect((await wider({ ...of, life: false }, ask)).pages).toEqual([]); });
});
