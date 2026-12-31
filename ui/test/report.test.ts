import { describe, expect, it } from 'vitest';
import { report, type Raw } from '../src/lib/report';

const MB = 1024 * 1024;
/** Two minutes: memory grows by 1 MB a sample, TIDAL first, then Deezer. */
const samples = Array.from({ length: 60 }, (_, n) => ({ t: n * 2000, traffic: { tidal: [n === 40 ? 9 * MB : (n > 40 ? 9 : 0) * MB, n, 2, 1] }, processes: [
  { pid: 1, kind: 'TAORUS', private: 10 * MB, working: 20 * MB, cpu: 1, io: 1024, gpu: null, gpu_dedicated: null, gpu_shared: null },
  { pid: 2, kind: 'page tidal.com', private: (100 + n) * MB, working: 200 * MB, cpu: n === 30 ? 80 : 4, io: 0, gpu: null, gpu_dedicated: null, gpu_shared: null },
] }));
const e = (t: number, x: object) => ({ t, e: x });
const events = [
  e(0, { k: 'view', p: 'tidal', v: 'home' }), e(10, { k: 'play', s: 'playing', bad: false }), e(1000, { k: 'page', p: 'tidal', v: 'home', ms: 700, o: 'ready' }), e(2000, { k: 'page', p: 'tidal', v: 'open', ms: 9100, o: 'timeout' }),
  e(3000, { k: 'ask', p: 'tidal', op: 'suggest', o: 'done', ms: 210, w: 0 }), e(3000, { k: 'ask', p: 'tidal', op: 'suggest', o: 'shared', ms: 0, w: 0 }), e(5000, { k: 'play', s: 'buffering', bad: false }),
  e(60_000, { k: 'view', p: 'deezer', v: 'home' }), e(62_000, { k: 'scene', api: 'WebGL 2.0', card: 'A card', textures: 9, calls: 20, triangles: 5000 }), e(70_000, { k: 'scene', closed: true }),
];
const raw = (o: Partial<Raw> = {}): Raw => ({ dir: '/x', seconds: 120, samples: samples.map((s) => JSON.stringify(s)).join('\n'), events: events.map((x) => JSON.stringify(x)).join('\n'), system: { os: 'windows', arch: 'x86_64', version: '1.2.3.4', build: 'release', cores: 16, web_view: '150' }, ...o });

describe('the report of a session', () => {
  it('adds the processes up and says what happened when', () => {
    const r = report(raw());
    expect(r).toContain('| Memory, MB | 110 | 140 | 140 | 169 | 1:58 | 169 |');
    expect(r).toContain('| Processor, % of one core | 5.0 | 6.3 | 5.0 | 81.0 | 1:00 | 5.0 |');
    expect(r).toContain('Growth over the second half: 30.0 MB a minute');
    expect(r).toMatch(/\| 1:00 \| deezer \| 139 \| 155 \|/);
    expect(r).toContain('| 1:20 | 9.0 |');
    expect(r).toContain('| tidal suggest | 1 | 210 | 210 | 210 | 0 | 1 | 0 |');
    expect(r).toContain('| tidal | open | 9,100 | timeout |'.replace('9,100', '9100'));
    expect(r).toContain('| Music stopped to load | 1 times |');
    expect(r).toContain('WebGL 2.0, A card');
  });
  it('says when memory changed, what went on, and what was let go', () => {
    const at = (n: number) => (n < 20 ? 300 : n < 40 ? 900 : 350) * MB;
    const jumps = Array.from({ length: 60 }, (_, n) => ({ t: n * 2000, traffic: {}, processes: [{ pid: 1, kind: 'TAORUS', private: at(n), working: at(n), committed: at(n), cpu: 1, io: 0, gpu: null, gpu_dedicated: null, gpu_shared: null }] }));
    const r = report(raw({ samples: jumps.map((s) => JSON.stringify(s)).join('\n'), events: [e(0, { k: 'held', when: 'begin', albums: 1, pages: 2 }), e(0, { k: 'link', p: 'deezer', s: 'closed' }), e(38_000, { k: 'link', p: 'deezer', s: 'loading' }), e(80_000, { k: 'link', p: 'deezer', s: 'closed' }), e(118_000, { k: 'held', when: 'end', albums: 3, pages: 9 })].map((x) => JSON.stringify(x)).join('\n') }));
    expect(r).toMatch(/\| 0:4\d \| \+600 \| deezer opens \|/);
    expect(r).toMatch(/\| 1:2\d \| -550 \| deezer was closed \|/);
    expect(r).toContain('| Albums with unpacked covers | 1 | 3 | 3 |');
    expect(r).toContain('| deezer | 0.7 | 0.0 | 1.3 | 0 | 1 | closed |');
    expect(r).toMatch(/\| 1:20 \| deezer \| 900 \| 350 \| not available \|/);
    expect(r).not.toMatch(/NaN|Infinity|undefined/);
  });
  it('does not make up what the system does not tell', () => {
    expect(report(raw())).toContain('| Graphics, % | not available |');
    const r = report(raw({ samples: '', events: 'broken\n{"t":1' }));
    expect(r).toContain('This system does not tell what the processes use.');
    expect(r).not.toMatch(/NaN|Infinity|undefined/);
    expect(report(raw())).not.toMatch(/NaN|Infinity|undefined/);
  });
});
