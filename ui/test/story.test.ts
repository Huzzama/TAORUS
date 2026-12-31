// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { Item } from '../../shared';
import { leaves, plates } from '../src/media/paint';
import type { Release } from '../src/media/release';
import { albumStory, article, bare, day, identify, shorten, songStory, gem, merged, sentences, written, type Page } from '../src/media/story';

const song = (title: string, artist = 'Ann'): Item => ({ id: title, kind: 'track', title, subtitle: '', artists: [{ name: artist, id: null }], album: null, artwork: null, duration: 100, explicit: false, quality: null, play: {}, open: null, saved: null, save: null, entry: null, editable: false }) as unknown as Item;
const album = (title: string, tracks: Item[], extra: Partial<Release> = {}): Release => ({ key: 'k', kind: 'album', title, artist: 'Ann', artistId: null, year: 1997, label: null, copyright: null, about: '', cover: null, complete: true, tracks, ...extra });
const cite = (n: number) => `<sup class="reference"><a href="#cite_note-${n}">[${n}]</a></sup>`;
const long = 'The band recorded the whole thing in a barn during one very long and very cold winter.';
const page = (body: string) => `<div class="mw-parser-output">${body}<ol><li id="cite_note-1"><span class="reference-text">Smith 2001, p. 4</span></li></ol></div>`;

describe('paragraphs of an article', () => {
  it('are used only when they name a source, and say which', () => {
    const a = article(page(`<p>Lead by Ann.</p><div class="mw-heading"><h2>Recording</h2></div><p>${long}${cite(1)} Nobody says who told this.</p><h2>Writing</h2><p>${long} Without any source at all.</p>`), 5);
    expect(a.lead).toBe('Lead by Ann.');
    expect(a.parts).toMatchObject([{ heading: 'Recording', text: long, cited: ['Smith 2001, p. 4'] }]);
  });
  it('leave out doubted ones, reviews and charts', () => {
    const a = article(page(`<h2>Recording</h2><p>${long}${cite(1)}<sup class="Inline-Template">[dubious]</sup></p><h2>Reception</h2><p>${long}${cite(1)}</p><h2>Release</h2><h3>Commercial performance and sales</h3><p>${long}${cite(1)}</p>`), 5);
    expect(a.parts).toEqual([]);
  });
  it('name a source without the notes that Wikipedia hides in it', () => {
    const a = article(page(`<h2>Recording</h2><p>${long}${cite(1)}</p>`).replace('p. 4', 'p. 4<span class="cs1-maint citation-comment"><code class="cs1-code">{{cite book}}</code>: CS1 maint: others</span>'), 5);
    expect(a.parts[0].cited).toEqual(['Smith 2001, p. 4']);
  });
  it('end where a sentence ends', () => {
    expect(shorten('One is here. Two is here. Three is here.', 28)).toBe('One is here. Two is here.');
    expect(shorten('Mr. X. waited', 100)).toBe('Mr. X. waited');
    expect(shorten('No end in sight for this one', 10)).toBe('');
  });
});

describe('names and dates', () => {
  it('see through editions, not through different titles', () => {
    expect(bare('Rumours (Super Deluxe Edition)')).toBe('rumours');
    expect(bare('Dreams - 2004 Remaster')).toBe('dreams');
    expect(bare('Exit Music (For a Film)')).toBe('exit music for a film');
    expect(bare('Beyoncé & Friends')).toBe('beyonce and friends');
  });
  it('say no more than is known', () => { expect([day('1997-05-21'), day('1996-07'), day('1997'), day(''), day(null)]).toEqual(['21 May 1997', 'July 1996', '1997', '', '']); });
});

describe('finding the release', () => {
  const group = (id: string, artist: string, extra = {}) => ({ id, title: 'Blue', 'primary-type': 'Album', 'first-release-date': '1997-01-01', 'artist-credit': [{ artist: { id: artist, name: 'Ann' } }], ...extra });
  const web = (groups: unknown[], tracks: string[], asked: string[] = [], linked: string | null = null) => async (u: string) => {
    asked.push(u);
    const { pathname: p } = new URL(u);
    if (p.endsWith('/url')) { if (linked) return { relations: [{ artist: { id: linked } }] }; throw new Error('404'); }
    if (p.endsWith('/release-group')) return { 'release-groups': groups };
    if (p.endsWith('/release')) return { releases: [{ id: 'r', date: '1997', media: [{ 'track-count': tracks.length }], 'cover-art-archive': { count: 3 } }] };
    if (p.includes('/release/')) return { id: 'r', date: '1997', media: [{ tracks: tracks.map((title) => ({ title, recording: { id: title, relations: [{ type: 'recorded at', place: { name: 'Barn' }, begin: '1996', end: '1996' }, { type: 'producer', artist: { name: 'Bo' } }] } })) }], relations: [] };
    return { relations: [] };
  };
  const mine = album('Blue', [song('One'), song('Two')]);

  it('needs the same songs', async () => {
    expect((await identify('tidal', mine, web([group('g', 'a')], ['One', 'Two'])))?.group).toBe('g');
    expect(await identify('tidal', mine, web([group('g', 'a')], ['Three', 'Four']))).toBeNull();
  });
  it('does not choose between two artists of one name, unless the service links to one', async () => {
    const two = [group('g1', 'a'), group('g2', 'b')];
    expect(await identify('tidal', mine, web(two, ['One', 'Two']))).toBeNull();
    expect((await identify('tidal', { ...mine, artistId: '7' }, web(two, ['One', 'Two'], [], 'b')))?.group).toBe('g2');
  });
  it('asks nothing about mixes', async () => { const asked: string[] = []; expect(await identify('tidal', { ...mine, kind: 'mix' }, web([], [], asked))).toBeNull(); expect(asked).toEqual([]); });
  it('tells a song from an album, and names songs that were recorded elsewhere', async () => {
    const ask = web([group('g', 'a')], ['One', 'Two']), i = (await identify('tidal', mine, ask))!;
    const { pages: [made], whole } = await albumStory(i, 'Ann', ask);
    expect(whole).toBe(true);
    expect(made.rows).toEqual([{ role: 'First released', names: ['1 January 1997'] }, { role: 'Recorded at', names: ['Barn (1996)'] }, { role: 'Produced by', names: ['Bo'] }]);
    const { pages: [one] } = await songStory(i, song('One'), 'Ann', ask);
    expect([one.song, one.url]).toEqual(['One', 'https://musicbrainz.org/recording/One']);
    expect((await songStory(i, song('Nine'), 'Ann', ask)).pages).toEqual([]);
    expect(await albumStory(i, 'Ann', async () => { throw new Error('busy'); })).toMatchObject({ whole: false, pages: [{ heading: 'How it was made' }] });
    // The makers are there before the article was asked for, and even when it never answers.
    const early: string[] = [];
    void albumStory(i, 'Ann', () => new Promise(() => {}), (rows) => early.push(rows[0].heading));
    expect(early).toEqual(['How it was made']);
    i.release.media[0].tracks[1].recording.relations.shift();
    expect((await albumStory(i, 'Ann', ask)).pages[0].rows[1].names).toEqual(['Barn (“One”, 1996)']);
  });
});

describe('the booklet', () => {
  const tracks = [song('One'), song('Two')], tale = (of: string | null): Page => ({ song: of, heading: 'h', text: 't', rows: [], cited: ['c'], from: '', url: '' });
  const pages = (s: Map<string, Page[]>, now: string | null, r = album('Blue', tracks)) => leaves(r, [], new Map([['Two', null]]), s, now).map((l) => (l.kind === 'story' ? (l.page.song ?? 'ALBUM') : l.kind === 'part' ? `part:${l.of}` : l.kind));
  it('tells the album first and then the song that plays, each beginning on a left page', () => {
    const all = new Map([['', [tale(null), tale(null)]], ['One', [tale('One')]], ['Two', [tale('Two')]]]);
    expect(pages(all, 'One')).toEqual(['cover', 'art', 'tracks', 'ALBUM', 'ALBUM', 'One', 'lyrics', 'end']);
    expect(pages(all, 'Two')).toEqual(['cover', 'art', 'tracks', 'ALBUM', 'ALBUM', 'Two', 'lyrics', 'end']);
    expect(pages(all, 'One', album('Blue', tracks, { about: 'x' })).slice(0, 8)).toEqual(['cover', 'art', 'tracks', 'about', 'part:album', 'ALBUM', 'ALBUM', 'One']);
    expect(pages(new Map(), 'One')).toEqual(['cover', 'art', 'tracks', 'lyrics', 'blank', 'end']);
  });
  it('is about the song alone when there is no album', () => {
    const one = album('One', [song('One')], { kind: 'single' });
    expect(pages(new Map([['', [tale(null)]], ['One', [tale('One')]]]), 'One', one)).toEqual(['cover', 'art', 'tracks', 'One', 'lyrics', 'end']);
  });
});

describe('the most telling sentences', () => {
  const m = '\u0001a\u0002', n = '\u0001b\u0002';
  const dull = `The album sold two million copies and critics called it one of the best of the year.${m}`, good = `Most of it was written in 1996 in a borrowed boathouse, because the studio “was too warm”.${m} She kept the tape running all night.${n}`;
  it('are found among the others, with their own sources only', () => {
    const g = gem(`${dull} ${good} Nobody says who told this last thing, which is long enough to count.`, 60, 300)!;
    expect(g.text).toBe('Most of it was written in 1996 in a borrowed boathouse, because the studio “was too warm”. She kept the tape running all night.');
    expect(g.marks).toEqual(['a', 'b']);
  });
  it('stand on their own, and name a source', () => {
    expect(gem(`He then recorded the whole of it again in a different studio in the same winter.${m}`, 40, 300)).toBeNull();
    expect(gem('It was recorded in a barn. Nobody knows more about that than this one sentence.', 20, 300)).toBeNull();
  });
  it('are not cut after an abbreviation', () => { expect(sentences('Recorded by St. John and Mr. Bo at No. 9. Then mixed.')).toEqual(['Recorded by St. John and Mr. Bo at No. 9.', 'Then mixed.']); });
  it('make way for a text that was written from sources, and the makers stay', () => {
    const own: Page[] = [{ song: null, heading: 'a', text: 'word for word', rows: [], cited: [], from: '', url: 'w' }, { song: null, heading: 'made', text: '', rows: [{ role: 'r', names: ['n'] }], cited: [], from: '', url: 'm' }];
    const by = written([{ heading: 'new', text: 'short', sources: [{ title: 'T', url: 'https://t' }] }], null);
    expect(merged(own, by).map((p) => p.heading)).toEqual(['new', 'made']);
    expect(by[0]).toMatchObject({ cited: ['T'], url: 'https://t', links: [{ title: 'T', url: 'https://t' }] });
    expect(merged(own, [])).toEqual(own);
  });
});

describe('the photobook', () => {
  it('has an even number of pages, each photograph once, and only the artwork when there is none', () => {
    for (let n = 0; n < 12; n++) for (const cover of [true, false]) {
      const p = plates(n, cover);
      expect(p.length % 2).toBe(0);
      expect(p.filter((x) => x.kind === 'photo')).toHaveLength(n);
      expect([p[0].kind, p.at(-1)!.kind]).toEqual(['cover', 'end']);
      if (!cover) expect(p.some((x) => x.kind === 'detail')).toBe(false);
    }
    expect(plates(0, true).filter((x) => x.kind === 'detail')).toHaveLength(3);
  });
});
