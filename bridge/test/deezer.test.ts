// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { Section } from '../../shared';
import { Answers, nameOf } from '../src/deezer/answers';
import { image, parseCredits, parseEntity, parseFeed, parseLyrics, parseSearch, parseState } from '../src/deezer/parse';
// Real answers of Deezer's page, signed out, 2026-12-29, cut to a few rows, without tokens.
import real from './fixtures/deezer.json';

const titles = (s: Section[]) => s.map((x) => x.title);

describe('Deezer', () => {
  it('reads an album page', () => {
    const p = parseState(real.album)!;
    expect(p.header).toMatchObject({ id: '302127', kind: 'album', title: 'Discovery', artists: [{ name: 'Daft Punk', id: '27' }], subtitle: 'Daft Punk \u2022 2001' });
    expect(p.facts).toContain('14 tracks');
    expect(p.facts.join()).toContain('2001 Daft Life Limited');
    expect(p.sections[0].items[0]).toMatchObject({ id: '3135553', title: 'One More Time', duration: 320, album: { name: 'Discovery', id: '302127' }, play: { type: 'album', id: '302127', index: 0, trackId: '3135553' } });
    expect(p.sections[0].items[0].artwork).toBe(image('cover', '5718f7c81c27e0b2417e2a4c45224f8a'));
  });
  it('reads an artist page', () => {
    const p = parseState(real.artist)!;
    expect(p.header).toMatchObject({ kind: 'artist', title: 'Daft Punk' });
    expect(p.description).toMatch(/^Schoolmates Thomas/);
    expect(p.description).not.toContain('<');
    expect(titles(p.sections)).toEqual(['Top tracks', 'Most popular release', 'Discography', 'Playlists', 'Similar artists']);
  });
  it('reads a playlist page with versions in titles', () => {
    const p = parseState(real.playlist)!;
    expect(p.header).toMatchObject({ kind: 'playlist', title: 'En mode 60', id: '908622995' });
    expect(p.sections[0].items[0].title).toBe('Hey Jude (Remastered 2015)');
  });
  it('reads search in Deezer\u2019s own order and leaves out what is not music', () => {
    const p = parseSearch(real.search);
    expect(titles(p.sections)).toEqual(['Best result', '', 'Artists', 'Tracks', 'Albums', 'Playlists']);
    expect(p.sections[0].items[0]).toMatchObject({ kind: 'artist', id: '27' });
    const songs = p.sections[3].items;
    expect(songs[0]).toMatchObject({ title: 'Starboy', explicit: true, album: { name: 'Starboy' } });
    expect(songs[0].artists.map((a) => a.name)).toContain('The Weeknd');
  });
  it('reads Explore as links', () => {
    const p = parseFeed(real.explore);
    expect(p.sections[0]).toMatchObject({ title: 'Categories', layout: 'links' });
    expect(p.sections[0].items[0].open).toMatchObject({ path: expect.stringMatching(/^\/channels\//) });
    expect(p.sections[0].items[0].artwork).toMatch(/^https:\/\/cdn-images\.dzcdn\.net\/images\/playlist\//);
  });
  it('copies no stream token from a song', () => {
    const song = { ...(real.album.SONGS.data[0] as object), TRACK_TOKEN: 'secret', MEDIA: [{ HREF: 'https://x/secret' }] };
    expect(JSON.stringify(parseEntity(song))).not.toContain('secret');
  });
  it('reads credits and lyrics, and invents no times', () => {
    expect(parseCredits(real.album.SONGS.data[0])).toContainEqual({ role: 'Mastered by', names: ['Nilesh Patel'] });
    expect(parseLyrics({ LYRICS_SYNC_JSON: [{ milliseconds: '1500', line: 'a' }, { line: '' }] })?.lines).toEqual([{ at: 1.5, text: 'a' }]);
    expect(parseLyrics({ LYRICS_TEXT: 'a\r\nb' })?.lines).toEqual([{ at: null, text: 'a' }, { at: null, text: 'b' }]);
    expect(parseLyrics({})).toBeNull();
    const words = [{ start: 1500, end: 2000, words: [{ start: 1500, end: 1700, word: 'One ' }, { start: 1700, end: 2000, word: 'two' }] }];
    expect(parseLyrics({ LYRICS_SYNC_JSON: [{ milliseconds: '1500', line: 'One two' }], WORDS: words })?.lines).toEqual([{ at: 1.5, text: 'One two', words: [{ at: 1.5, end: 1.7, text: 'One ' }, { at: 1.7, end: 2, text: 'two' }] }]);
    // Words for only a part of the song would lose lines, so the lines are kept as they are.
    expect(parseLyrics({ LYRICS_SYNC_JSON: [1, 2, 3].map((n) => ({ milliseconds: `${n}500`, line: 'x' })), WORDS: words })?.lines).toHaveLength(3);
  });
  it('ignores what it does not know', () => {
    for (const x of [null, {}, { __typename: 'Podcast', id: '1' }, { __TYPE__: 'song', SNG_ID: '../x', SNG_TITLE: 'a' }, { node: null }]) expect(parseEntity(x)).toBeNull();
    expect(parseState({ DATA: {} })).toBeNull();
  });
  it('names a question without keeping its address or body', () => {
    expect(nameOf('https://www.deezer.com/ajax/gw-light.php?method=deezer.pageAlbum&api_token=secret', null)).toBe('deezer.pageAlbum');
    expect(nameOf('https://pipe.deezer.com/api', '{"operationName":"SearchFull","variables":{"query":"x"}}')).toBe('SearchFull');
    expect(nameOf('https://auth.deezer.com/login', '{"operationName":"SearchFull"}')).toBeNull();
  });
  it('keeps only known answers, and of the account only whether there is one', () => {
    const a = new Answers(), heard: string[] = [], stop = a.listen((kind) => heard.push(kind));
    expect(a.signedIn).toBeNull();
    a.take('Me', { data: { me: { id: '5', email: 'x@example.com' } } });
    expect(a.signedIn).toBe(true);
    expect(JSON.stringify(a)).not.toContain('example');
    a.take('Me', { data: { me: null }, errors: [{}] });
    expect(a.signedIn).toBe(false);
    a.take('deezer.getUserData', { results: { checkForm: 'secret' } });
    a.take('page.get', { results: { sections: [] } });
    a.take('deezer.pageAlbum', { results: null, error: { x: 1 } });
    stop();
    a.take('page.get', { results: { sections: [] } });
    expect(heard).toEqual(['feed']);
  });
  it('hands the page its own answer untouched', async () => {
    const a = new Answers(), heard: unknown[] = [], reply = new Response('{"results":{"sections":[1]}}');
    const place = { fetch: (() => Promise.resolve(reply)) as unknown as typeof fetch };
    a.listen((_, data) => heard.push(data));
    a.attach(place);
    const got = await place.fetch('https://www.deezer.com/ajax/gw-light.php?method=page.get', { method: 'POST' });
    expect(got).toBe(reply);
    expect(await got.json()).toEqual({ results: { sections: [1] } });
    await new Promise((r) => setTimeout(r));
    expect(heard).toEqual([{ sections: [1] }]);
  });
});
