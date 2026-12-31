// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { clock, inside, moving, parse, parseArtist, parseCredits, parseGrouping, parseLyrics, parseRecommendations, parseSearch, parseSet, picture, PLACE } from '../src/apple/parse';
import { sized } from '../../ui/src/lib/format';

// Real answers from 2026-12-30, shortened. Texts by Apple's editors are replaced.
const real = JSON.parse(readFileSync('bridge/test/fixtures/apple.json', 'utf8'));

describe("Apple Music's answers", () => {
  it('reads an album, whose songs play inside it', () => {
    const p = parseSet(real.album.data[0])!;
    expect(p.header).toMatchObject({ id: '617154241', kind: 'album', title: 'Random Access Memories', artists: [{ name: 'Daft Punk', id: '5468295' }], play: { set: { album: '617154241' } }, save: { type: 'albums', id: '617154241' } });
    expect(p.sections[0].items[2]).toMatchObject({ kind: 'track', title: 'Giorgio by Moroder', play: { set: { album: '617154241' }, at: 2 } });
    expect(p.description).toBe('Invented notes & more.');
    expect(p.facts[0]).toContain('2013');
  });
  it('takes a moving cover only from where Apple keeps them', () => {
    const film = (video: unknown, key = 'motionDetailSquare') => ({ attributes: { editorialVideo: { [key]: { video } } } });
    const good = 'https://mvod.itunes.apple.com/itunes-assets/HLSMusic126/v4/0e/66/P1_default.m3u8';
    expect(moving(film(good))).toBe(good);
    expect(moving(film(good, 'motionSquareVideo1x1'))).toBe(good);
    expect(moving({ relationships: { catalog: { data: [film(good)] } } })).toBe(good);
    for (const bad of ['https://example.org/a.m3u8', `${good}?x=1`, 'http://mvod.itunes.apple.com/a.m3u8', 5, null]) expect(moving(film(bad))).toBeNull();
    expect(moving(film(good, 'motionDetailTall'))).toBeNull();
    expect(parseSet({ ...real.album.data[0], attributes: { ...real.album.data[0].attributes, ...film(good).attributes } })!.header!.motion).toBe(good);
    expect(parse(real.album.data[0])!.motion).toBeNull();
  });
  it('reads an artist with a wide picture and rows that lead further', () => {
    const p = parseArtist(real.artist.data[0])!;
    expect(p.banner).toMatch(/^https:\/\/is\d-ssl\.mzstatic\.com\/.+webp$/);
    expect(p.header!.play).toBeTruthy();
    expect(p.sections.find((s) => s.title === 'Singles & EPs')!.all!.open).toEqual({ list: '/v1/catalog/us/artists/5468295/view/singles', title: 'Singles & EPs' });
  });
  it('reads the pages of the editors', () => {
    const p = parseGrouping(real.new.data[0]);
    expect(p.sections.map((s) => s.layout)).toContain('list');
    expect(p.sections.some((s) => (s.all?.open as { room?: string })?.room)).toBe(true);
    const [cards] = parseRecommendations(real.landing);
    expect(cards).toMatchObject({ layout: 'links', title: 'Browse Categories' });
    expect(cards.items[0].tint).toMatch(/^#/);
  });
  it('reads a search and lets its songs play on', () => {
    const songs = parseSearch(real.search, '').sections.find((s) => s.title === 'Songs')!.items;
    expect(songs[0].play).toEqual({ set: { songs: songs.map((s) => s.id) } });
    const one = parseSearch(real.search, 'albums');
    expect([one.sections.length, JSON.parse(one.more!).next]).toEqual([1, '/v1/catalog/us/search?offset=5&term=daft+punk&types=albums']);
  });
  it('gathers credits by role', () => {
    const c = parseCredits(real.credits);
    expect(c.length).toBeGreaterThan(1);
    expect(new Set(c.map((x) => x.role)).size).toBe(c.length);
  });
  it('knows a song of the listener by its number in the catalogue', () => {
    const mine = { id: 'i.abc', type: 'library-songs', attributes: { name: 'Song', artistName: 'Someone', playParams: { id: 'i.abc', kind: 'song', isLibrary: true, catalogId: '12' } } };
    expect(parse(mine)).toMatchObject({ id: '12', saved: true, play: { set: { song: 'i.abc' } }, save: { type: 'library-songs', id: 'i.abc' } });
    expect(inside({ playlist: 'p.1' }, [mine], 100)[0]).toMatchObject({ entry: 'i.abc', play: { set: { playlist: 'p.1' }, at: 100 } });
    expect(parse({ ...mine, attributes: { name: 'Upload' } })).toMatchObject({ id: 'i.abc', play: null });
    expect(parse({ id: '../me', type: 'songs', attributes: { name: 'x' } })).toBeNull();
  });
  it('reads lyrics by line, by word and without times', () => {
    const ttml = (timing: string, body: string) => `<tt xmlns="http://www.w3.org/ns/ttml" xmlns:itunes="http://music.apple.com/lyric-ttml-internal" itunes:timing="${timing}"><body><div>${body}</div></body></tt>`;
    expect(parseLyrics(ttml('Line', '<p begin="9.5" end="12">Hello</p><p begin="1:02.25" end="1:05">there</p>'))!.lines).toEqual([{ at: 9.5, text: 'Hello' }, { at: 62.25, text: 'there' }]);
    expect(parseLyrics(ttml('Word', '<p begin="3" end="5"><span begin="3" end="4">One</span> <span begin="4" end="5">two</span></p>'))!.lines).toEqual([{ at: 3, text: 'One two', words: [{ at: 3, end: 4, text: 'One ' }, { at: 4, end: 5, text: 'two' }] }]);
    // A line whose words do not add up to it is shown whole, without invented times.
    expect(parseLyrics(ttml('Word', '<p begin="3" end="5">One <span begin="4" end="5">two</span></p>'))!.lines).toEqual([{ at: 3, text: 'One two' }]);
    expect(parseLyrics(ttml('None', '<p>Plain</p>'))!.lines).toEqual([{ at: null, text: 'Plain' }]);
    expect(parseLyrics('')).toBeNull();
    expect([clock('1:00:01'), clock('x')]).toEqual([3601, null]);
  });
  it('asks for pictures in the size that is needed, and only from Apple', () => {
    const url = picture({ url: 'https://is1-ssl.mzstatic.com/image/thumb/A/b.jpg/{w}x{h}bb.jpg', width: 3000 })!;
    expect(url).toBe('https://is1-ssl.mzstatic.com/image/thumb/A/b.jpg/600x600bb.webp');
    expect(sized(url, 100)).toBe('https://is1-ssl.mzstatic.com/image/thumb/A/b.jpg/120x120bb.webp');
    expect(picture({ url: 'https://evil.example/image/thumb/{w}x{h}.jpg' })).toBeNull();
  });
  it('goes only to known places', () => {
    for (const good of ['/v1/me/library/songs?offset=100', '/v1/catalog/us/artists/5468295/view/singles?offset=10', '/v1/editorial/mx/rooms/12']) expect(PLACE.test(good), good).toBe(true);
    for (const bad of ['https://evil.example/', '//evil.example', '/v1/account', '/v1/me/../../x y', '/v2/me/x']) expect(PLACE.test(bad), bad).toBe(false);
  });
});
