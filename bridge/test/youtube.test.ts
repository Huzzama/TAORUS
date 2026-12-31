import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AfterAdvert } from '../src/youtube/advert';
import { parseLyrics, parsePage, parseSuggestions, parseQueueRow } from '../src/youtube/parse';
import { seconds } from '../src/runtime';

// Trimmed copies of what music.youtube.com sent on 2026-12-27, signed out.
const load = (n: string) => JSON.parse(readFileSync(new URL(`./fixtures/${n}.json`, import.meta.url), 'utf8'));

describe('YouTube Music pages', () => {
  it('reads home shelves, moods and the rest of the list', () => {
    const p = parsePage(load('yt-home'));
    expect(p.sections.length).toBeGreaterThan(1);
    expect(p.sections[0].title).toBe("Today's biggest hits");
    expect(p.sections[0].layout).toBe('shelf');
    const [first] = p.sections[0].items;
    expect(first).toMatchObject({ kind: 'playlist', title: 'Country Hotlist' });
    expect(first.play).toMatchObject({ videoId: null });
    expect(first.artwork).toMatch(/^https:.*=w544-h544/);
    expect(p.filters[0].label).toBeTruthy();
    expect(p.more).toBeTruthy();
  });

  it('joins search results into lists of playable rows', () => {
    const p = parsePage(load('yt-search'));
    expect(p.sections[0].title).toBe('Top result');
    expect(p.sections[0].items[0]).toMatchObject({ kind: 'artist', title: 'Daft Punk' });
    const rows = p.sections.flatMap((s) => s.items);
    expect(rows.some((r) => r.kind === 'track' && r.play)).toBe(true);
    expect(p.filters.map((f) => f.label)).toContain('Albums');
  });

  it('reads an album with its header and tracks', () => {
    const p = parsePage(load('yt-album'));
    expect(p.header).toMatchObject({ title: 'Random Access Memories', subtitle: 'Daft Punk' });
    expect(p.header?.play).toBeTruthy();
    const t = p.sections[0].items[0];
    expect(t.title).toBe('Give Life Back to Music');
    expect(t.artists[0].name).toBe('Daft Punk');
    expect(t.duration).toBeGreaterThan(200);
  });

  it('reads a playlist and an artist', () => {
    const list = parsePage(load('yt-playlist'));
    expect(list.header?.title).toBe('Country Hotlist');
    expect(list.sections[0].items[0]).toMatchObject({ title: 'Be Her', duration: 218 });
    const artist = parsePage(load('yt-artist'));
    expect(artist.header).toMatchObject({ kind: 'artist', title: 'Daft Punk' });
    expect(artist.sections.length).toBeGreaterThan(1);
  });

  it('reads the queue and plain lyrics', () => {
    const row = parseQueueRow(load('yt-queue')[0]);
    expect(row).toMatchObject({ selected: true, item: { title: 'Around the World', duration: 242 } });
    const l = parseLyrics(load('yt-lyrics'));
    expect(l?.lines[0]).toEqual({ at: null, text: 'First placeholder line' });
  });

  it('survives data it does not know', () => {
    for (const junk of [null, {}, [], { contents: { x: [1, null] } }]) expect(parsePage(junk ?? {}).sections).toEqual([]);
    expect(parseQueueRow({})).toBeNull();
    expect(seconds('nope')).toBeNull();
    expect(seconds('1:02:03')).toBe(3723);
  });
});

describe('YouTube Music suggestions', () => {
  it('reads proposed searches and direct matches', () => {
    const s = parseSuggestions(load('yt-suggestions'));
    expect(s.searches.length).toBeGreaterThan(3);
    expect(s.searches[0]).toEqual({ text: 'carin leon', past: false, forget: null });
    expect(s.items[0]).toMatchObject({ kind: 'artist', title: 'Carín León' });
  });
  it('knows past searches and how to forget them', () => {
    const raw = { contents: [{ searchSuggestionsSectionRenderer: { contents: [{ historySuggestionRenderer: { navigationEndpoint: { searchEndpoint: { query: 'teto' } }, serviceEndpoint: { feedbackEndpoint: { feedbackToken: 'T' } } } }] } }] };
    expect(parseSuggestions(raw).searches).toEqual([{ text: 'teto', past: true, forget: 'T' }]);
  });
});

describe('suggestions in other wrappers', () => {
  it('reads rows nested inside a section list', () => {
    const row = { searchSuggestionRenderer: { suggestion: { runs: [{ text: 'carin' }, { text: ' leon' }] }, navigationEndpoint: { searchEndpoint: { query: 'carin leon' } } } };
    const raw = { contents: [{ sectionListRenderer: { contents: [{ musicShelfRenderer: { contents: [row] } }] } }] };
    expect(parseSuggestions(raw).searches).toEqual([{ text: 'carin leon', past: false, forget: null }]);
  });
});

describe('a song after an advert', () => {
  /** What is asked for in each second after the advert, given what the player shows. */
  const run = (seconds: { paused: boolean; at: number }[], then: (a: AfterAdvert) => void = () => {}) => {
    const a = new AfterAdvert();
    a.tick(true, false, 9, 1000);
    then(a);
    return seconds.map((s, i) => a.tick(false, s.paused, s.at, 2000 + i * 1000));
  };
  const stuck = { paused: true, at: 0 }, going = { paused: false, at: 0 };
  it('is started when it stays paused, but not for ever', () => {
    const asked = run(Array(14).fill(stuck));
    expect(asked.indexOf(true)).toBe(2);
    expect(asked.filter(Boolean)).toHaveLength(4);
  });
  it('is started when it begins and stops again', () => expect(run([going, going, stuck, stuck, stuck])).toEqual([false, false, false, false, true]));
  it('is left alone once it plays, or when the listener paused', () => {
    expect(run([going, { paused: false, at: 1.5 }, { paused: true, at: 1.5 }, stuck, stuck, stuck])).not.toContain(true);
    expect(run(Array(9).fill(stuck), (a) => a.hold(true))).not.toContain(true);
  });
  it('is not touched without an advert', () => { const a = new AfterAdvert(); expect([a.tick(false, true, 0, 1), a.tick(false, true, 0, 9000)]).toEqual([false, false]); });
});
