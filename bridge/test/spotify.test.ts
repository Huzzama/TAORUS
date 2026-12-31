// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { nameOf } from '../src/spotify/answers';
import { parseAlbum, parseArtist, parseBrowse, parseEntity, parseFeed, parseLyrics, parsePlaylist, parseSearch, picture } from '../src/spotify/parse';
// Real answers of Spotify's page, signed out, 2026-12-30, cut to a few rows.
import real from './fixtures/spotify.json';

const titles = (p: { sections: { title: string }[] }) => p.sections.map((x) => x.title);

describe('Spotify', () => {
  it('reads an album page, and says when it is only a part', () => {
    const { page: p, extent } = parseAlbum(real.album)!;
    expect(p.header).toMatchObject({ id: '4yP0hdKOZPNshxUOjY0cZj', kind: 'album', title: 'After Hours', subtitle: 'The Weeknd \u2022 2020', play: { context: 'spotify:album:4yP0hdKOZPNshxUOjY0cZj' } });
    expect(p.facts.slice(0, 2)).toEqual(['Album', '14 songs']);
    expect(p.facts.join()).toContain('2020 The Weeknd XO');
    expect(p.sections[0].items[0]).toMatchObject({ title: 'Alone Again', explicit: true, duration: 250.053, plays: 237090507, album: { name: 'After Hours' }, play: { context: 'spotify:album:4yP0hdKOZPNshxUOjY0cZj', uri: 'spotify:track:6b5P51m8xx2XA6U7sdNZ5E', uid: '0329cf1fa404f40b5159' } });
    expect(p.sections[0].items[0].artwork).toBe(p.header!.artwork);
    expect(extent).toEqual({ uri: 'spotify:album:4yP0hdKOZPNshxUOjY0cZj', read: 3, total: 14 });
    expect(titles(p)).toEqual(['', 'More by The Weeknd']);
  });
  it('reads an artist page with its own wide picture', () => {
    const p = parseArtist(real.artist)!;
    expect(p.header).toMatchObject({ kind: 'artist', title: 'Post Malone', subtitle: '60,183,071 monthly listeners' });
    expect(p.banner).toMatch(/^https:\/\/image-cdn-\w+\.spotifycdn\.com\//);
    expect(titles(p).slice(0, 5)).toEqual(['Popular', 'Popular releases', 'Albums', 'Singles and EPs', 'Compilations']);
    expect(p.sections[0].items[0]).toMatchObject({ title: 'Sunflower - Spider-Man: Into the Spider-Verse', plays: 4617545239 });
  });
  it('reads a playlist, whose rows keep their own ids', () => {
    const { page: p, extent } = parsePlaylist(real.playlist)!;
    expect(p).toMatchObject({ header: { kind: 'playlist', subtitle: 'By Spotify', editable: false }, description: 'The hottest 50. Cover: Karol G' });
    expect(p.sections[0].items[0]).toMatchObject({ entry: '526e6338483751544d4338', album: { name: 'NO ME ARREPIENTO DE SENTIR TANTO' }, play: { uid: '526e6338483751544d4338' } });
    expect(extent).toMatchObject({ read: 3, total: 50 });
  });
  it('reads search, home, a genre and Browse all', () => {
    expect(titles(parseSearch(real.search))).toEqual(['Top result', 'Songs', 'Artists', 'Albums', 'Playlists']);
    const home = parseFeed(real.home);
    expect(titles(home)).toEqual(['Trending songs', 'Popular artists', 'Popular albums and singles', 'Popular radio', 'Featured Charts']);
    expect(home.sections[0].layout).toBe('shelf');
    expect(titles(parseFeed(real.genre))[0]).toBe('Discover new music');
    expect(parseBrowse(real.browse).sections[0].items[0]).toMatchObject({ title: 'Music', tint: '#dc148c', open: { path: '/genre/0JQ5DAqbMKFSi39LMRT0Cy' } });
  });
  it('reads the shape the page\u2019s own services use', () => {
    const uri = 'spotify:track:0DiWol3AO6WpXZgp0goxAV', images = [{ url: 'https://i.scdn.co/image/a', width: 64 }, { url: 'https://i.scdn.co/image/b', width: 640 }];
    expect(parseEntity({ type: 'track', uri, name: 'One More Time', isPlayable: true, isExplicit: false, duration: { milliseconds: 320357 }, album: { uri: 'spotify:album:2noRn2Aes5aoNVsU6iWThc', name: 'Discovery', images }, artists: [{ uri: 'spotify:artist:4tZwfgrHOc3mvqYlEYSvVi', name: 'Daft Punk' }] }))
      .toMatchObject({ kind: 'track', artwork: 'https://i.scdn.co/image/b', duration: 320.357, subtitle: 'Daft Punk' });
    expect(parseEntity({ type: 'playlist', uri: 'spotify:playlist:2jTy5QwqWJ1ZUv2XeJPYbn', name: 'Mine', images: [], owner: { displayName: 'Someone' }, canAddTo: true })).toMatchObject({ editable: true, subtitle: 'By Someone', artwork: null });
  });
  it('leaves out what it cannot play or does not know', () => {
    const track = real.search.searchV2.tracksV2.items[0].item.data;
    expect(parseEntity({ ...track, playability: { playable: false } })!.play).toBeNull();
    expect(parseEntity({ ...track, mediaType: 'VIDEO' })).toBeNull();
    for (const bad of [null, 3, {}, { uri: 'spotify:episode:61lFljZo00mXmbYkMt9Pmr', name: 'x' }, { uri: 'javascript:1', name: 'x' }, { data: { __typename: 'GenericError' } }]) expect(parseEntity(bad)).toBeNull();
    for (const p of [parseAlbum({}), parseArtist({}), parsePlaylist({ playlistV2: { __typename: 'NotFound' } })]) expect(p).toBeNull();
    expect(parseFeed({}).message).toBeTruthy();
    expect(picture([{ url: 'https://evil.example/scdn.co/', width: 640 }, { url: 'http://i.scdn.co/image/x' }])).toBeNull();
  });
  it('reads lyrics, and invents no times', () => {
    const lines = [{ startTimeMs: '960', words: 'One' }, { startTimeMs: '4020', words: '\u266a' }];
    expect(parseLyrics({ syncType: 'LINE_SYNCED', lines, providerDisplayName: 'Musixmatch' })).toEqual({ source: 'Lyrics provided by Musixmatch', lines: [{ at: 0.96, text: 'One' }, { at: 4.02, text: '' }] });
    expect(parseLyrics({ syncType: 'UNSYNCED', lines })!.lines[0].at).toBeNull();
    expect(parseLyrics({ lines: [] })).toBeNull();
  });
  it('listens only to named questions, and to no later part', () => {
    const at = 'https://api-partner.spotify.com/pathfinder/v2/query', ask = (operationName: string, variables = {}) => JSON.stringify({ operationName, variables });
    expect(nameOf(at, ask('getAlbum', { uri: 'spotify:album:x', offset: 0 }))).toMatchObject({ kind: 'album', about: 'spotify:album:x' });
    expect(nameOf(at, ask('getAlbum', { uri: 'spotify:album:x', offset: 50 }))).toBeNull();
    expect(nameOf('https://spclient.wg.spotify.com/color-lyrics/v2/track/0DiWol3AO6WpXZgp0goxAV/image/x', undefined)).toMatchObject({ kind: 'lyrics', about: '0DiWol3AO6WpXZgp0goxAV' });
    for (const no of [ask('profileAttributes'), ask('accountAttributes'), ask('constructor'), 'not json']) expect(nameOf(at, no)).toBeNull();
    expect(nameOf('https://open.spotify.com/api/token', undefined)).toBeNull();
    expect(nameOf('https://evil.example/pathfinder/v2/query', ask('getAlbum'))).toBeNull();
  });
});
