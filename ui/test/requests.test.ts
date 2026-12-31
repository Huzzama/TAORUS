import { describe, expect, it, vi } from 'vitest';
import type { Item, Reply, Request } from '../../shared';
import { DROPPED, Requests, type Note } from '../src/lib/requests';
import { Sources } from '../src/lib/sources';

const item = (id: string) => ({ id }) as Item, covers = (id: string): Request => ({ op: 'covers', item: item(id) });
/** A service that answers when the test says so. */
function service() {
  const open: { request: Request; answer: (r?: Reply) => void; fail: (e: unknown) => void }[] = [];
  const all = new Requests((_, request) => new Promise((yes, no) => open.push({ request, answer: (r = { type: 'done' }) => yes(r), fail: no }))), notes: Note[] = [];
  all.heard = (n) => notes.push(n);
  return { all, open, notes, ops: () => open.map((o) => (o.request.op === 'covers' ? o.request.item.id : o.request.op)) };
}
const turn = () => new Promise((r) => setTimeout(r));

describe('requests to a service', () => {
  it('sends the same question once and gives everybody the answer', async () => {
    const s = service(), a = s.all.ask('tidal', { op: 'home' }), b = s.all.ask('tidal', { op: 'home' });
    void s.all.ask('deezer', { op: 'home' });
    expect(s.open).toHaveLength(2);
    s.open[0].answer();
    expect(await a).toBe(await b);
    // Later it is a new question.
    void s.all.ask('tidal', { op: 'home' });
    expect(s.open).toHaveLength(3);
    expect(s.notes.map((n) => n.outcome)).toEqual(['shared', 'done']);
  });
  it('never joins two commands', () => {
    const s = service();
    void s.all.ask('tidal', { op: 'next' });
    void s.all.ask('tidal', { op: 'next' });
    expect(s.open).toHaveLength(2);
  });
  it('lets additions wait for what somebody is waiting for, one at a time', async () => {
    const s = service();
    void s.all.ask('tidal', { op: 'home' });
    for (const id of ['a', 'b']) void s.all.ask('tidal', covers(id));
    expect(s.ops()).toEqual(['home']);
    s.open[0].answer(); await turn();
    expect(s.ops()).toEqual(['home', 'a']);
    // A search does not wait for them.
    void s.all.ask('tidal', { op: 'suggest', query: 'x' });
    expect(s.ops()).toEqual(['home', 'a', 'suggest']);
    s.open[1].answer(); await turn();
    expect(s.open).toHaveLength(3);
    s.open[2].answer(); await turn();
    expect(s.ops().at(-1)).toBe('b');
  });
  it('moves an addition forward when somebody opens it', () => {
    const s = service(), page: Request = { op: 'open', item: item('1') };
    void s.all.ask('tidal', { op: 'home' });
    void s.all.ask('tidal', page, 4);
    expect(s.open).toHaveLength(1);
    void s.all.ask('tidal', page);
    expect(s.ops()).toEqual(['home', 'open']);
  });
  it('forgets what waits for a service that was left', async () => {
    const s = service(), heard = vi.fn();
    const home = s.all.ask('tidal', { op: 'home' }).catch((e) => e);
    const a = s.all.ask('tidal', covers('a')).catch(heard);
    void s.all.ask('deezer', covers('b'));
    s.all.drop('tidal');
    await a;
    expect(heard).toHaveBeenCalledWith(DROPPED);
    s.open[0].fail('gone');
    expect(await home).toBe('gone'); await turn();
    expect(s.ops()).toEqual(['home', 'b']);
    expect(s.all.pending).toBe(1);
  });
  it('lets credits wait for the open page, two at a time', async () => {
    const s = service(), credits = (id: string): Request => ({ op: 'credits', item: item(id) });
    void s.all.ask('tidal', { op: 'home' });
    for (const id of ['a', 'b', 'c']) void s.all.ask('tidal', credits(id));
    expect(s.open).toHaveLength(1);
    s.open[0].answer(); await turn();
    expect(s.open).toHaveLength(3);
    // Somebody opened them, so they do not wait.
    void s.all.ask('tidal', credits('c'), 1);
    expect(s.open).toHaveLength(4);
  });
  it('stops waiting for a page that was left, but still takes its answer', async () => {
    const s = service(), gone = new AbortController();
    const page = s.all.ask('tidal', { op: 'explore' }, undefined, false, gone.signal);
    void s.all.ask('tidal', covers('a'));
    expect(s.ops()).toEqual(['explore']);
    gone.abort();
    expect(s.ops()).toEqual(['explore', 'a']);
    // Opened again: the same question is not sent twice.
    const again = s.all.ask('tidal', { op: 'explore' });
    expect(s.open).toHaveLength(2);
    s.open[0].answer();
    expect(await page).toBe(await again);
  });
  it('drops a waiting request only when the last one who wants it has gone', async () => {
    const s = service(), a = new AbortController(), b = new AbortController(), heard = vi.fn();
    void s.all.ask('tidal', { op: 'home' });
    s.all.ask('tidal', covers('x'), undefined, false, a.signal).catch(heard);
    s.all.ask('tidal', covers('x'), undefined, false, b.signal).catch(heard);
    a.abort(); await turn();
    expect(s.all.pending).toBe(2);
    b.abort(); await turn();
    expect(s.all.pending).toBe(1);
    expect(heard).toHaveBeenCalledTimes(2);
    await expect(s.all.ask('tidal', covers('x'), undefined, false, b.signal)).rejects.toBe(DROPPED);
  });
});

describe('questions to the open databases', () => {
  const MB = 'https://musicbrainz.org/ws/2/', W = 'https://www.wikidata.org/w/api.php?';
  function world() {
    let now = 0;
    const open: { url: string; answer: (t?: string) => void; fail: (e: unknown) => void }[] = [], timers: { at: number; f: () => void }[] = [];
    const all = new Sources((url) => new Promise((yes, no) => open.push({ url, answer: (t = 'x') => yes(t), fail: no })), () => now, (f, ms) => timers.push({ at: now + ms, f }));
    return { all, open, pass: (ms: number) => { now += ms; for (const t of timers.splice(0)) if (t.at <= now) t.f(); else timers.push(t); } };
  }
  it('asks MusicBrainz one at a time, the open artist before the booklet', async () => {
    const s = world();
    for (const x of ['a', 'b']) void s.all.ask(MB + x, 2);
    void s.all.ask(MB + 'artist', 1);
    void s.all.ask(W + 'q', 2);
    expect(s.open.map((o) => o.url)).toEqual([MB + 'a', W + 'q']);
    s.open[0].answer(); await turn();
    expect(s.open.at(-1)!.url).toBe(MB + 'artist');
  });
  it('leaves a busy source alone for a while, then gives up', async () => {
    const s = world(), end = s.all.ask(W + 'q').catch((e) => e);
    s.open[0].fail('The source is busy.'); await turn();
    void s.all.ask(W + 'other').catch(() => {});
    expect(s.open).toHaveLength(1);
    s.pass(6000); await turn();
    expect(s.open.map((o) => o.url)).toEqual([W + 'q', W + 'q', W + 'other']);
    s.open[1].fail('The source is busy.'); await turn();
    s.pass(10_000); await turn();
    s.open.at(-1)!.fail('The source is busy.');
    expect(await end).toBe('The source is busy.');
  });
  it('asks once for several, and forgets what nobody waits for', async () => {
    const s = world(), gone = new AbortController();
    const a = s.all.ask(MB + 'a'), b = s.all.ask(MB + 'a'), c = s.all.ask(MB + 'c', 2, gone.signal).catch((e) => e);
    expect(s.open).toHaveLength(1);
    gone.abort();
    expect(await c).toBe(DROPPED);
    s.open[0].answer('one');
    expect([await a, await b]).toEqual(['one', 'one']); await turn();
    expect([s.open.length, s.all.pending]).toEqual([1, 0]);
  });
});
