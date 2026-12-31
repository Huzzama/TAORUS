import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { byArtist, image, isArtistPage, parseAlbumCredits, parseEntity, parseFeed, parseLibrary, parseModules, parseSearch } from '../src/tidal/parse';

// Trimmed copies of what tidal.com loaded for its own page on 2026-12-27, signed out.
const load = (n: string) => JSON.parse(readFileSync(new URL(`./fixtures/${n}.json`, import.meta.url), 'utf8'));

describe('TIDAL pages', () => {
  it('reads an album, its tracks and its credits', () => {
    const p = parseModules(load('tidal-album'));
    expect(p.header).toMatchObject({ kind: 'album', title: 'Discovery', quality: 'High', id: '1550545' });
    expect(p.facts[0]).toBe('14 tracks, 1 hr 1 min');
    const t = p.sections[0].items[0];
    expect(p.sections[0].layout).toBe('list');
    expect(t).toMatchObject({ kind: 'track', title: 'One More Time', duration: 320, play: { trackId: '1550546' } });
    expect(parseAlbumCredits(load('tidal-album'))[0].role).toBe('Producer');
  });

  it('reads search groups', () => {
    const p = parseSearch(load('tidal-search'));
    expect(p.sections.map((s) => s.title)).toEqual(['Top results', 'Tracks', 'Albums', 'Artists', 'Playlists', 'Videos']);
    expect(p.sections[2].items[0].kind).toBe('album');
    expect(p.sections[4].items[0].kind).toBe('playlist');
  });

  it('reads the home feed and an artist', () => {
    const home = parseFeed(load('tidal-home'));
    expect(home.sections[0]).toMatchObject({ title: 'The Hits', layout: 'shelf' });
    expect(home.sections[0].items[0].kind).toBe('playlist');
    const artist = parseFeed(load('tidal-artist'));
    expect(artist.header).toMatchObject({ kind: 'artist', title: 'Daft Punk' });
    expect(artist.sections.length).toBeGreaterThan(0);
  });

  it('collects library entries of any shape, without duplicates', () => {
    const album = { id: 1, title: 'A', numberOfTracks: 2, cover: null };
    const p = parseLibrary([{ items: [{ item: album }, { item: album }] }, { items: [{ data: { uuid: 'u', title: 'P' } }] }]);
    expect(p.sections.map((s) => [s.title, s.items.length])).toEqual([['Playlists', 1], ['Albums', 1]]);
    expect(parseLibrary([{}]).message).toBeTruthy();
  });

  it('only builds image addresses from real ids', () => {
    expect(image('../../x')).toBeNull();
    expect(image('7d3b9810-5634-400c-ad89-50609e0ce800')).toContain('/7d3b9810/5634/400c/ad89/50609e0ce800/');
  });
});

describe('TIDAL pictures and videos', () => {
  const id = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', at = (size: string) => `https://resources.tidal.com/images/aaaaaaaa/bbbb/cccc/dddd/eeeeeeeeeeee/${size}.jpg`;
  const list = (extra: object) => parseEntity({ uuid: 'p', title: 'P', ...extra })?.artwork;
  it('uses the picture a playlist has, and none when it has none', () => {
    expect(list({ customImageUrl: 'https://images.tidal.com/x.jpg', squareImage: id })).toBe('https://images.tidal.com/x.jpg');
    expect(list({ customImageUrl: 'https://elsewhere.example/x.jpg', squareImage: id, image: id })).toBe(at('750x750'));
    expect(list({ squareImage: null, image: id })).toBe(at('1080x720'));
    expect(list({ squareImage: null, image: null, customImageUrl: null })).toBeNull();
  });
  it('tells a video from a track and gives it a wide thumbnail', () => {
    const film = { id: 7, title: 'Film', duration: 200, imageId: id, quality: 'MP4_1080P', artists: [{ id: 1, name: 'A' }], album: null };
    for (const raw of [film, { type: 'video', item: film }, { type: 'VIDEOS', value: null, item: { ...film, type: 'Music Video' } }]) {
      expect(parseEntity(raw)).toMatchObject({ kind: 'video', title: 'Film', artwork: at('1080x720'), quality: null, play: { path: '/video/7', trackId: '7' }, save: { type: 'video' }, artists: [{ name: 'A' }] });
    }
    expect(parseEntity({ type: 'track', item: { id: 8, title: 'Song', duration: 100, album: { id: 1, title: 'X', cover: id } } })).toMatchObject({ kind: 'track', artwork: at('640x640') });
  });
});

describe('the several answers for one artist', () => {
  // Shapes that TIDAL's page really received on 2026-12-30, names invented.
  const short = { data: { id: '77', type: 'artists', attributes: { name: 'Ines Calloway', popularity: 0.5, externalLinks: [] }, relationships: { profileArt: { data: [] } } }, links: { self: '/artists/77' }, included: [] };
  it('takes the whole page and never the short record', () => {
    expect(isArtistPage(load('tidal-artist'))).toBe(true);
    for (const x of [short, { data: null }, { type: 'ARTIST', items: [] }, {}, null, 'x', []]) expect(isArtistPage(x)).toBe(false);
  });
  it('keeps only music by exactly this artist when it has to search', () => {
    const page = parseSearch(load('tidal-search')), one = page.sections.flatMap((s) => s.items).find((i) => i.artists.length)!, id = one.artists[0].id!;
    const own = byArtist(page, id).sections.flatMap((s) => s.items);
    expect(own.length).toBeGreaterThan(0);
    expect(own.every((i) => i.artists.some((a) => a.id === id))).toBe(true);
    expect(byArtist(page, 'nobody').sections).toEqual([]);
  });
});
