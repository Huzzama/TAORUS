// Finding an artist's page by numbers only, and reading it. The page is a small
// part of a real one, read on 2026-12-30. MusicBrainz and Wikidata are stand-ins.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { coming, match, motionFile, read, sized, when } from '../src/media/artist';

/* eslint-disable @typescript-eslint/no-explicit-any */
const DATA = readFileSync('ui/test/artist-page.json', 'utf8');
const html = (data = DATA) => `<html><script type="application/json" id="serialized-server-data">${data}</script></html>`;
const me = { id: '966309175', names: ['Post Malone'] };
const world = (o: { mb?: string[]; links?: string[]; aliases?: string[]; wiki?: Record<string, string[]> }) => {
  const asked: string[] = [];
  const ask = async (u: string): Promise<any> => {
    asked.push(u);
    const q = new URL(u).searchParams;
    if (u.includes('/ws/2/url')) return { relations: (o.mb ?? []).map((id) => ({ artist: { id } })) };
    if (u.includes('/ws/2/artist/')) return { name: 'Main Name', aliases: (o.aliases ?? []).map((name) => ({ name })), relations: (o.links ?? []).map((resource) => ({ url: { resource } })) };
    if (q.get('action') === 'query') return { query: { search: Object.keys(o.wiki ?? {}).map((title) => ({ title })) } };
    if (u.startsWith('https://itunes.apple.com/')) return {};
    const id = q.get('ids')!;
    return { entities: { [id]: { labels: { en: { value: 'Main Name' } }, claims: { P2850: o.wiki![id].map((value) => ({ mainsnak: { datavalue: { value } } })) } } } };
  };
  return { ask, asked };
};

describe('matching an artist', () => {
  it('goes from the service number to the number of the page, with every known spelling', async () => {
    const w = world({ mb: ['m1'], links: ['https://itunes.apple.com/us/artist/id55', 'https://music.apple.com/gb/artist/55', 'https://music.apple.com/us/artist/main-name/55', 'https://www.deezer.com/artist/1'], aliases: ['포스트 말론'] });
    expect(await match('spotify', 'abc', 'Name', w.ask)).toEqual({ id: '55', names: ['Name', 'Main Name', '포스트 말론'] });
    expect(w.asked.filter((u) => u.includes('musicbrainz'))).toHaveLength(2);
  });
  it('gives nothing when in doubt', async () => {
    // Two people behind one address, two of Apple's numbers for one person, and nothing known at all.
    expect(await match('deezer', '1', 'Name', world({ mb: ['m1', 'm2'] }).ask)).toBeNull();
    expect(await match('deezer', '1', 'Name', world({ mb: ['m1'], links: ['https://music.apple.com/us/artist/1', 'https://music.apple.com/us/artist/2'] }).ask)).toBeNull();
    expect(await match('deezer', '1', 'Name', world({ wiki: { Q1: ['1', '2'] } }).ask)).toBeNull();
    expect(await match('deezer', '1', 'Name', world({ wiki: { Q1: ['1'], Q2: ['2'] } }).ask)).toBeNull();
    expect(await match('tidal', '1', 'Name', world({}).ask)).toBeNull();
    const odd = world({});
    expect(await match('spotify', 'a b&c', 'Name', odd.ask)).toBeNull();
    expect(odd.asked).toHaveLength(0);
  });
  it('does not take a busy source for an answer', async () => {
    const gone = async () => { throw 'Not found.'; }, busy = async () => { throw 'The source is busy.'; };
    expect(await match('tidal', '1', 'Name', gone)).toBeNull();
    await expect(match('tidal', '1', 'Name', busy)).rejects.toBe('The source is busy.');
  });
  it('knows an artist without a link by the records, never by the name alone', async () => {
    // Two artists called Nirvana. Neither source knows the service's number.
    const records: Record<string, string[]> = { us: ['Nevermind', 'In Utero', 'Bleach'], uk: ['The Story of Simon Simopath', 'All of Us'] };
    const ask = async (u: string): Promise<any> => {
      const q = new URL(u).searchParams;
      if (u.includes('/ws/2/url')) throw 'Not found.';
      if (u.includes('/ws/2/artist/?')) return { artists: [{ id: 'uk', name: 'Nirvana' }, { id: 'us', name: 'Nirvana' }, { id: 'x', name: 'Nirvana Tribute' }] };
      if (u.includes('/ws/2/release-group')) return { 'release-groups': records[q.get('artist')!].map((title) => ({ title })) };
      if (u.includes('/ws/2/artist/us')) return { name: 'Nirvana', relations: [{ url: { resource: 'https://music.apple.com/us/artist/112018' } }] };
      if (u.includes('/ws/2/artist/')) return { name: 'Nirvana', relations: [{ url: { resource: 'https://music.apple.com/us/artist/9' } }] };
      return { query: { search: [] } };
    };
    const by = (...works: string[]) => match('tidal', '1', 'Nirvana', ask, async () => works);
    expect(await by('nevermind', 'in utero', 'live at reading')).toEqual({ id: '112018', names: ['Nirvana'] });
    expect(await by('all of us', 'the story of simon simopath')).toEqual({ id: '9', names: ['Nirvana'] });
    // One shared title, none, or an even split does not decide between namesakes.
    for (const works of [['nevermind'], ['nirvana'], [], ['nevermind', 'bleach', 'all of us', 'the story of simon simopath']]) expect(await by(...works)).toBeNull();
  });
  it('finds an independent artist whom neither database knows, by name and records together', async () => {
    const albums: Record<string, string[]> = { 5: ['Paper Weather - Single', 'Low Tide'], 6: ['Something Else'] };
    const ask = async (u: string): Promise<any> => {
      const q = new URL(u).searchParams;
      if (u.startsWith('https://itunes.apple.com/search?')) return { results: [{ wrapperType: 'artist', artistName: 'Ines Calloway', artistId: 6 }, { wrapperType: 'artist', artistName: 'INES CALLOWAY', artistId: 5 }, { wrapperType: 'artist', artistName: 'Ines Calloway Trio', artistId: 7 }] };
      if (u.startsWith('https://itunes.apple.com/lookup?')) return { results: albums[q.get('id')!].map((collectionName) => ({ wrapperType: 'collection', artistId: Number(q.get('id')), collectionName })) };
      if (u.includes('/ws/2/url')) throw 'Not found.';
      return { artists: [], query: { search: [] } };
    };
    const by = (...works: string[]) => match('tidal', '1', 'Ines Calloway', ask, async () => works);
    expect((await by('paper weather', 'low tide'))?.id).toBe('5');
    // One shared title does not decide between two of the same name, and neither does the name alone.
    for (const works of [['low tide'], ['unknown'], []]) expect(await by(...works)).toBeNull();
  });
  it('does not wait for MusicBrainz when the store already knows who has these records', async () => {
    const never = new Promise<never>(() => {});
    const ask = async (u: string): Promise<any> => {
      if (u.includes('/ws/2/url')) throw 'Not found.';
      if (u.includes('musicbrainz')) return never;
      if (u.includes('itunes.apple.com/search')) return { results: [{ wrapperType: 'artist', artistName: 'Quiet One', artistId: 7 }] };
      if (u.includes('itunes.apple.com/lookup')) return { results: ['First', 'Second'].map((collectionName) => ({ wrapperType: 'collection', artistId: 7, collectionName })) };
      return { query: { search: [] } };
    };
    expect(await match('tidal', '1', 'Quiet One', ask, async () => ['first', 'second'])).toEqual({ id: '7', names: ['Quiet One'] });
  });
  it('chooses between several of Apple\'s numbers by the albums', async () => {
    const w = world({ mb: ['m1'], links: ['https://music.apple.com/us/artist/1', 'https://music.apple.com/us/artist/2'] });
    const ask = async (u: string) => (u.startsWith('https://itunes.apple.com/lookup?id=') ? { results: (u.includes('id=2&') ? ['UTOPIA', 'Rodeo'] : ['Karaoke hits']).map((collectionName) => ({ wrapperType: 'collection', artistId: Number(new URL(u).searchParams.get('id')), collectionName })) } : w.ask(u));
    expect((await match('tidal', '1', 'Name', ask, async () => ['utopia']))?.id).toBe('2');
    expect(await match('tidal', '1', 'Name', ask, async () => ['something else'])).toBeNull();
  });
  it('uses Wikidata when MusicBrainz has no such link, and nothing for Apple itself', async () => {
    expect(await match('deezer', '1', 'Name', world({ mb: ['m1'], wiki: { Q1: ['77'] } }).ask)).toEqual({ id: '77', names: ['Name', 'Main Name'] });
    const w = world({});
    expect(await match('apple-music', '9', 'Name', w.ask)).toEqual({ id: '9', names: ['Name'] });
    expect(w.asked).toHaveLength(0);
  });
});

describe('reading the page', () => {
  it('takes the photograph, the lettering, the moving picture and the dates', () => {
    const x = read(html(), me)!;
    expect(sized(x.photo!.url, 1600, 800)).toMatch(/^https:\/\/is1-ssl\.mzstatic\.com\/image\/.*\/1600x800\.webp$/);
    expect(x.logo!.ratio).toBeCloseTo(2863 / 804);
    expect(x.motion).toMatch(/^https:\/\/mvod\.itunes\.apple\.com\/.*\.m3u8$/);
    expect(x.concerts).toHaveLength(3);
    expect(x.concerts![0]).toMatchObject({ city: 'Salt Lake City', place: 'Delta Center', zone: 'America/Denver', url: expect.stringMatching(/\/us\/concerts\/ce\./) });
  });
  it('refuses a page about somebody else', () => {
    expect(read(html(), { ...me, id: '1' })).toBeNull();
    expect(read(html(), { ...me, names: ['Somebody Else'] })).toBeNull();
    // Accents and capitals do not make another person.
    expect(read(html(), { ...me, names: ['PÓST MALONE'] })).not.toBeNull();
  });
  it('keeps the pictures and the lettering when the dates cannot be read', () => {
    const d = JSON.parse(DATA), page = (Array.isArray(d) ? d[0] : d.data[0]).data;
    page.sections.find((s: any) => s.itemKind === 'calendarEventLockup').items = [null];
    const x = read(html(JSON.stringify(d)), me)!;
    expect(x).toMatchObject({ concerts: null, broken: true });
    expect(x.photo && x.logo).toBeTruthy();
    expect(read(html(), me)!.broken).toBeUndefined();
  });
  it('survives a page that has changed, or lacks things', () => {
    expect(read('<html></html>', me)).toBeNull();
    expect(read(html('{broken'), me)).toBeNull();
    const d = JSON.parse(DATA), head = d.data[0].data.sections[0].items[0];
    head.artistLogo = { dictionary: { url: 'https://example.org/image/{w}x{h}.png', width: 9, height: 9 } };
    delete head.wideArtwork; delete head.wideVideoArtwork;
    d.data[0].data.sections.pop();
    expect(read(html(JSON.stringify(d)), me)).toEqual({ page: 'https://music.apple.com/us/artist/966309175', name: 'Post Malone', face: null, photo: null, logo: null, motion: null, concerts: null });
  });
});

describe('concerts', () => {
  const at = (iso: string, id = 'x') => ({ id, city: 'C', place: 'P', at: iso, zone: 'America/Denver', url: '' });
  it('shows the time where the concert is', () => {
    expect(when(at('2027-01-01T05:00:00Z'))).toEqual({ day: '31', month: 'Dec', line: 'Thu, 31 Dec 2026, 22:00', brief: 'Thu 22:00' });
    expect(when({ ...at('2027-01-01T05:00:00Z'), zone: 'Nowhere/Odd' }).line).toContain('05:00');
  });
  it('leaves out what has passed and sorts the rest', () => {
    const now = Date.parse('2027-01-02T00:00:00Z');
    expect(coming([at('2027-03-01T00:00:00Z', 'c'), at('2027-01-01T05:00:00Z', 'a'), at('2027-01-01T23:00:00Z', 'b')], now).map((c) => c.id)).toEqual(['b', 'c']);
  });
});

describe('a moving picture', () => {
  const line = (codec: string, wide: number, rate: number, to: string) => `#EXT-X-STREAM-INF:AVERAGE-BANDWIDTH=${rate},CODECS="${codec}",RESOLUTION=${wide}x1\n${to}`;
  const list = ['#EXTM3U', line('avc1.64', 1920, 9, 'https://mvod.itunes.apple.com/a/big.m3u8'), line('avc1.64', 1280, 5, 'https://mvod.itunes.apple.com/a/heavy.m3u8'), line('avc1.64', 1280, 3, 'https://mvod.itunes.apple.com/a/fits.m3u8'), line('hvc1.2', 1280, 1, 'https://mvod.itunes.apple.com/a/other.m3u8')].join('\n');
  const load = (part: string) => async (u: string) => (u.endsWith('fits.m3u8') ? part : list);
  it('picks one modest file that every web view plays', async () => {
    expect(await motionFile('https://mvod.itunes.apple.com/a/list.m3u8', load('#EXT-X-MAP:URI="v.mp4",BYTERANGE="9@0"\n#EXTINF:5,\nv.mp4\n#EXTINF:5,\nv.mp4\n'))).toBe('https://mvod.itunes.apple.com/a/v.mp4');
  });
  it('leaves protected or divided pictures alone', async () => {
    expect(await motionFile('https://mvod.itunes.apple.com/a/l.m3u8', load('#EXT-X-KEY:METHOD=SAMPLE-AES\n#EXT-X-MAP:URI="v.mp4"\nv.mp4'))).toBeNull();
    expect(await motionFile('https://mvod.itunes.apple.com/a/l.m3u8', load('#EXT-X-MAP:URI="v.mp4"\nv.mp4\nw.m4s'))).toBeNull();
    expect(await motionFile('https://mvod.itunes.apple.com/a/l.m3u8', async () => '#EXTM3U')).toBeNull();
  });
});
describe('the pictures of the service', () => {
  it('come best first, each once, and only from the service itself', async () => {
    const { portraits } = await import('../src/lib/artist.svelte');
    const own = 'https://resources.tidal.com/images/a/480x480.jpg', head = { artwork: own } as never;
    expect(portraits(head, { banner: 'https://i.scdn.co/wide' } as never, head)).toEqual(['https://i.scdn.co/wide', own.replace('480x480', '750x750'), own]);
    expect(portraits({ artwork: null } as never, null, null)).toEqual([]);
  });
});
