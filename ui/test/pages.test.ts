import { expect, it } from 'vitest';
import type { Item, Page, Section } from '../../shared';
import { controls, type Deck } from '../src/lib/controls';
import { best, byArtists, byLine, everything, filterFor, lead, sift, starter } from '../src/lib/pages';

const song = (id: string, more: Partial<Item> = {}): Item => ({ id, kind: 'track', title: id, subtitle: '', artists: [], album: null, play: { id }, ...more }) as Item;
const section = (title: string, items: Item[], layout: Section['layout'] = 'list'): Section => ({ title, layout, items }) as Section;
const page = (more: Partial<Page>): Page => ({ header: null, filters: [], sections: [], facts: [], ...more }) as Page;
const filter = (label: string, selected = false) => ({ label, selected }) as Page['filters'][number];

it('knows a search that is not narrowed, with and without an "All" filter', () => {
  expect(everything(page({}))).toBe(true);
  expect(everything(page({ filters: [filter('All', true), filter('Songs')] }))).toBe(true);
  expect(everything(page({ filters: [filter('Songs'), filter('Albums')] }))).toBe(true);
  expect(everything(page({ filters: [filter('All'), filter('Songs', true)] }))).toBe(false);
});
it('takes the best match only from a whole search with more below it', () => {
  const a = song('a'), top = section('Top result', [a]), rest = section('Songs', [song('b')]);
  expect(best(page({ sections: [top, rest] }))).toBe(a);
  expect(best(page({ sections: [top] }))).toBeNull();
  expect(best(page({ sections: [section('', [a]), rest] }))).toBeNull();
  expect(best(page({ sections: [section('Albums', [a, a], 'carousel' as Section['layout']), rest] }))).toBeNull();
  expect(best(page({ sections: [top, rest], filters: [filter('All'), filter('Songs', true)] }))).toBeNull();
});
it('leads from a section to the filter of the same name, but never to "All"', () => {
  const songs = section('Songs', []), all = section('All', []), p = page({ filters: [filter('All', true), filter('Songs')], sections: [songs] });
  expect(filterFor(p, songs)?.label).toBe('Songs');
  expect(filterFor(p, all)).toBeUndefined();
});
it('finds rows without accents and keeps their real position', () => {
  const rows = [song('One'), song('Canción', { artists: [{ id: 'x', name: 'Björk' }] as Item['artists'] }), song('Two')];
  expect(sift(rows, 'cancion', byLine).map((r) => r.k)).toEqual([1]);
  expect(sift(rows, '  ', byLine)).toHaveLength(3);
  // The two services differ here on purpose.
  expect(sift(rows, 'bjork', byLine)).toHaveLength(0);
  expect(sift(rows, 'bjork', byArtists).map((r) => r.k)).toEqual([1]);
});
it('starts the page itself, or a song that can be played', () => {
  const head = song('album'), gone = song('gone', { play: null }), a = song('a'), b = song('b');
  expect(starter(page({ header: head, sections: [section('', [a])] }))).toBe(head);
  const list = page({ sections: [section('', [gone, a, b])] });
  expect(starter(list)).toBe(a);
  expect(starter(list, true, () => 0.9)).toBe(b);
  expect(starter(page({}))).toBeNull();
  expect(lead(page({ sections: [section('', [a], 'grid')] }))).toBeNull();
});

it('names the controls, and leaves out what the service has not', () => {
  const did: string[] = [], log = (n: string) => () => void did.push(n);
  const deck: Deck = {
    playback: { shuffle: null, repeat: 'one', volume: 0.4, duration: 100, advert: false } as unknown as Deck['playback'], current: {}, playing: true, position: 30, held: null,
    offers: (f) => f !== 'shuffle', toggle: log('toggle'), next: log('next'), previous: log('previous'), shuffle: log('shuffle'), repeat: log('repeat'), mute: log('mute'), seek: (s) => void did.push(`seek ${s}`), setVolume: (v) => void did.push(`volume ${v}`),
  };
  const c = controls(deck);
  expect(c.shuffle()).toBeNull();
  expect(c.repeat()).toMatchObject({ 'aria-label': 'Repeat: one', 'aria-pressed': true, disabled: false });
  expect(c.play()['aria-label']).toBe('Pause');
  expect(c.position()).toMatchObject({ value: 30, max: 100, disabled: false, text: '0:30 of 1:40' });
  // While the bar is held only the picture moves. The song moves once, at the end.
  c.position().onhold(40); expect(deck.held).toBe(40); c.position().onhold(null); expect(deck.held).toBeNull();
  c.play().onclick(); c.position().onchange(5); c.volume().onchange(1);
  expect(did).toEqual(['toggle', 'seek 5', 'volume 1']);
  // The same object follows the state, so a profile makes it once.
  deck.playback.advert = true; deck.playback.volume = 0; deck.current = null;
  expect(c.position().disabled).toBe(true);
  expect(c.mute()['aria-label']).toBe('Unmute');
  expect(c.next().disabled).toBe(true);
});
