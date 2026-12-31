import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chaptersFrom, marksIn, partsOf } from '../src/chapters';
import { albumIn, credited, parseCompilation } from '../src/youtube/parse';
import { item } from '../src/runtime';

const starts = (text: string, d: number | null = 6000) => chaptersFrom(marksIn(text), d).map((c) => c.start);

describe('the parts of a long video', () => {
  it('reads the ways in which people write times', () => {
    const want = [0, 119, 332, 3723];
    for (const text of [
      '00:00 - One\n01:59 - Two\n05:32 - Three\n1:02:03 - Four',
      '[0:00] One\n[1:59] Two\n[5:32] Three\n[1:02:03] Four',
      '1. 0:00 One\n2. 1:59 Two\n3. 5:32 Three\n4. 1:02:03 Four',
      'One 0:00\nTwo 1:59\nThree (5:32)\nFour - 1:02:03',
      '\u25b6 0:00 | One\r\n\u25b6 1:59 | Two\r\n\u25b6 5:32 | Three\r\n\u25b6 1:02:03 | Four',
      '0:00:00 One\n0:01:59 Two\n0:05:32 Three\n1:02:03 Four',
      '0:00 One\n1:59 Two\n5:32 Three\n62:03 Four',
    ]) {
      expect(starts(text), text).toEqual(want);
      expect(chaptersFrom(marksIn(text), 6000).map((c) => c.title), text).toEqual(['One', 'Two', 'Three', 'Four']);
    }
  });
  it('takes a written end, and else the next beginning and the end of the video', () => {
    const list = chaptersFrom(marksIn('00:00-03:51 :: hero (instr.)\n03:54-5:58 :: final duet\n46:15-51:16 :: 4:00a.m.\n57:27-1:00:06 :: soldier boy'), 3607);
    expect(list.map((c) => [c.title, c.start, c.end])).toEqual([['hero (instr.)', 0, 231], ['final duet', 234, 358], ['4:00a.m.', 2775, 3076], ['soldier boy', 3447, 3606]]);
    expect(chaptersFrom(marksIn('0:00 a\n1:00 b\n2:00 c'), 200).at(-1)!.end).toBe(200);
  });
  it('leaves out what is double, empty, impossible or after the end', () => {
    expect(starts('0:00 One\n0:00 One again\n1:00\n1:99 Never\n2:00 Two\n3:00 ---\n4:00 Three\n2:00:00 Too late', 600)).toEqual([0, 120, 240]);
    // One wrong time does not take the others with it.
    expect(starts('0:00 One\n9:00 Wrong\n2:00 Two\n4:00 Three\n6:00 Four', 600)).toEqual([0, 120, 240, 360]);
  });
  it('takes no list from lengths, from two times or from other texts', () => {
    expect(starts('One 3:45\nTwo 4:10\nThree 2:58\nFour 3:30\nFive 3:01')).toEqual([]);
    expect(starts('0:00 One\n3:00 Two')).toEqual([]);
    expect(starts('Out now! 24/7 radio.\nLive at 20:30 in Oslo\nhttps://example.org/1:20')).toEqual([]);
    expect(starts('')).toEqual([]);
  });
  it('finds artists only where the whole list names them', () => {
    const of = (t: string) => chaptersFrom(marksIn(t), 6000).map((c) => [c.artist, c.title]);
    expect(of('0:00 Unit 1 - Arden\n1:00 A-Zone\u2014 Calling The People\n2:00 DJ Rap - Intelligent Woman\n3:00 Squawk')).toEqual([['Unit 1', 'Arden'], ['A-Zone', 'Calling The People'], ['DJ Rap', 'Intelligent Woman'], [null, 'Squawk']]);
    // "Title - Artist", because the second half repeats.
    expect(of('0:00 Arden - Unit 1\n1:00 Shadow - Unit 1\n2:00 Valley - Unit 1')[0]).toEqual(['Unit 1', 'Arden']);
    expect(of('0:00 Intro\n1:00 A song - live\n2:00 Another\n3:00 Last')).toEqual([[null, 'Intro'], [null, 'A song - live'], [null, 'Another'], [null, 'Last']]);
  });
  it('prefers the chapters of the service, and says where the list is from', () => {
    const own = [{ title: 'A', start: 0 }, { title: 'B', start: 50 }, { title: 'C', start: 90 }];
    expect(partsOf(own, '0:00 x\n1:00 y\n2:00 z', 300).source).toBe('chapters');
    expect(partsOf([], '0:00 x\n1:00 y\n2:00 z', 300).source).toBe('description');
    expect(chaptersFrom([{ title: '1:00:06 :: soldier boy', start: 1 }, { title: '4:00a.m.', start: 2 }, { title: 'x', start: 3 }], 9).map((c) => c.title)).toEqual(['soldier boy', '4:00a.m.', 'x']);
    expect(partsOf(own.slice(1), 'nothing', 300)).toEqual({ source: 'none', chapters: [] });
  });
});

describe('a long video on YouTube', () => {
  // Written after the shape of a real answer from 2026-12-31. The names are invented.
  const real = JSON.parse(readFileSync('bridge/test/fixtures/yt-watch.json', 'utf8'));
  const video = item({ id: 'abcdefghijk', kind: 'video', title: 'From the queue', duration: 4507 });
  it('reads title, channel, description and written chapters', () => {
    const c = parseCompilation(real, video, 'https://i.ytimg.com/vi/abcdefghijk/maxresdefault.jpg');
    expect(c).toMatchObject({ video: 'abcdefghijk', title: 'An invented jungle mix', channel: { name: 'Invented Channel', id: 'UC0000000000000000000000' }, published: 'Apr 20, 2025', source: 'chapters', duration: 4507 });
    expect(c.chapters.length).toBe(4);
    expect(c.chapters[1]).toEqual({ title: 'Second song', artist: 'Artist B', start: 119, end: 332 });
    expect(c.chapters.at(-1)!.end).toBe(4507);
  });
  it('goes on without a list when the answer has changed', () => {
    expect(parseCompilation({}, video, null)).toMatchObject({ title: 'From the queue', source: 'none', chapters: [], artwork: null });
    const guess = structuredClone(real);
    guess.playerOverlays.playerOverlayRenderer.decoratedPlayerBarRenderer.decoratedPlayerBarRenderer.playerBar.multiMarkersPlayerBarRenderer.markersMap[0].key = 'AUTO_CHAPTERS';
    guess.contents.twoColumnWatchNextResults.results.results.contents[1].videoSecondaryInfoRenderer.attributedDescription.content = 'No times here.';
    expect(parseCompilation(guess, video, null).source).toBe('none');
  });
  it('names Wikipedia in one line, whatever the language was', () => {
    const v = (lang: string, a: string, b: string) => ({ runs: [{ text: `A text.\n\n${a} Wikipedia (` }, { text: 'https://...', navigationEndpoint: { urlEndpoint: { url: `https://${lang}.wikipedia.org/wiki/Some_(album)` } } }, { text: `) ${b} Creative Commons Attribution CC-BY-SA 3.0 (` }, { text: 'https://creativecommons.org/licenses/...', navigationEndpoint: { urlEndpoint: { url: 'https://creativecommons.org/licenses/by-sa/3.0/legalcode' } } }, { text: ')' }] });
    expect(credited(v('en', 'From', 'under'))).toBe('A text.\n\nFrom Wikipedia, CC BY-SA 3.0: https://en.wikipedia.org/wiki/Some_(album)');
    expect(credited(v('es', 'De', 'bajo'))).toBe('A text.\n\nFrom Wikipedia, CC BY-SA 3.0: https://es.wikipedia.org/wiki/Some_(album)');
    expect(credited({ runs: [{ text: 'Only a text.' }] })).toBe('Only a text.');
    expect(credited(undefined)).toBe('');
  });
  it('reads what the head of an album says, and nothing more', () => {
    expect(albumIn('Album \u2022 2022', '23 songs \u2022 1 hour, 22 minutes')).toMatchObject({ form: 'Album', released: '2022', count: 23, duration: 4920, label: null, video: null });
    expect(albumIn('EP \u2022 2020', '1 song \u2022 58 minutes')).toMatchObject({ form: 'EP', count: 1, duration: 3480 });
    expect(albumIn('Playlist \u2022 2022', '')).toBeNull();
  });
});
