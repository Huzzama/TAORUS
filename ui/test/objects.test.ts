// The record, disc or cassette against its sleeve or case, moved through everything a listener can do.
import { beforeAll, expect, it, vi } from 'vitest';
import { Vector3, type Group, type Object3D } from 'three';
import type { Pose } from '../src/media/objects/common';

vi.mock('../src/media/paint', async (real) => {
  const sheet = () => ({ canvas: { width: 1, height: 1 }, spots: [] });
  return Object.fromEntries(Object.entries(await real<object>()).map(([k, v]) => [k, typeof v === 'function' ? (k === 'leaves' || k === 'plates' ? () => [{ kind: 'cover' }] : sheet) : v]));
});
beforeAll(() => {
  const paint = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => paint }) });
});

const now = { playing: true, side: 0 as const, at: 0.3, id: '1', line: -1 };
const content = { release: {}, design: { ground: '#334455', colours: ['#a02020', '#20a040', '#2040a0', '#ddccbb'] }, photos: [], worn: null, body: null, gaps: [[], []], credits: [], lyrics: new Map(), stories: new Map() } as never;
const rest: Pose = { out: false, open: false, turned: 0, flipped: 0, extra: false, paper: 'booklet', page: 0 };
/** Half width and height of the closed sleeve or case, its back and front, and how far its content reaches. */
const SIZE = {
  vinyl: { w: 0.5, h: 0.5, back: -0.0115, front: 0.0115, r: 0.478 },
  cd: { w: 0.5, h: 0.44, back: -0.0245, front: 0.022, r: 0.4225 },
  cassette: { w: 0.35, h: 0.54, back: -0.11, front: 0.13, r: 0 },
};
type Format = keyof typeof SIZE;

const parts = (root: Group) => {
  let disc: Object3D | null = null, lid: Object3D | null = null;
  root.traverse((o) => { if (o.userData.act === 'disc' && !disc) disc = o; if (o.userData.act === 'cover' && !lid) lid = o; });
  const set = root.children[0], up = (o: Object3D) => { while (o.parent !== set) o = o.parent!; return o; };
  return { disc: up(disc!), home: up(lid!), lid: (lid as unknown as Object3D).parent! };
};

/** What is wrong with where the disc is, or nothing. */
function clash(f: Format, p: ReturnType<typeof parts>): string | null {
  const s = SIZE[f], v = new Vector3(), at: Vector3[] = [];
  for (let i = 0; i < 64; i++) {
    for (const k of [0.15, 0.5, 0.8, 1]) {
      const t = (i / 64) * Math.PI * 2;
      if (f === 'cassette') v.set(Math.cos(t) * k * 0.5, Math.max(-0.319, Math.min(0.319, Math.sin(t) * k * 0.6)), 0); else v.set(Math.cos(t) * k * s.r, Math.sin(t) * k * s.r, 0);
      p.home.worldToLocal(p.disc.localToWorld(v));
      if (Math.abs(v.x) < s.w - 0.008 && Math.abs(v.y) < s.h) at.push(v.clone());
    }
  }
  if (!at.length) return null;
  const low = Math.min(...at.map((q) => q.z)), high = Math.max(...at.map((q) => q.z)), flat = high - low < 0.007;
  if (high < s.back + 0.002 || low > s.front - 0.002) return null;
  // Lying in its place, or lifted straight out through the open lid.
  if (flat && Math.abs(p.lid.rotation.y) > 0.9 && low > -0.006) return null;
  if (low > -0.009 && high < 0.011) return null;
  return `from ${low.toFixed(3)} to ${high.toFixed(3)}`;
}

const MOVES: [string, Partial<Pose>[]][] = [
  ['out and back', [{ out: true }, {}]],
  ['turned while inside', [{ turned: 1 }, { turned: 2 }, { turned: 1 }, { turned: -1 }]],
  ['turned while out', [{ out: true }, { out: true, turned: 1 }, { out: true, turned: 0 }, { out: true, turned: -1 }]],
  ['taken out of the turned one', [{ turned: 1 }, { turned: 1, out: true }, { turned: 1 }, {}]],
  ['opened', [{ open: true }, { open: true, out: true }, { open: true }, {}]],
  ['opened while out', [{ out: true }, { out: true, open: true }, { out: true }, { out: true, open: true }, { out: true, turned: 1 }]],
  ['the disc turned', [{ out: true }, { out: true, flipped: 1 }, { out: true }, { out: true, flipped: -1 }, {}]],
  ['turned over straight from the case', [{ out: true, flipped: 1 }, {}, { out: true, flipped: -1 }, { turned: 1 }]],
  ['both turned', [{ out: true }, { out: true, flipped: 1 }, { out: true, flipped: 1, turned: 1 }, { out: true, turned: 1 }, { out: true }]],
  ['put back in the turned one', [{ out: true }, { out: true, turned: 1 }, { turned: 1 }, { turned: 0 }]],
];

for (const f of Object.keys(SIZE) as Format[]) {
  for (const look of ['front', 'peek'] as const) {
    it.each(MOVES)(`${f}, ${look}: %s`, async (_, moves) => {
      const make = { vinyl: async () => (await import('../src/media/objects/vinyl')).Vinyl, cd: async () => (await import('../src/media/objects/cd')).Cd, cassette: async () => (await import('../src/media/objects/cassette')).Cassette }[f];
      // Each move once at rest, and once cutting the one before it short.
      const wrong: string[] = [];
      for (const each of [240, 24]) {
        const prop = new (await make())({ rest: look, arm: false }, content, now, () => false), p = parts(prop.root);
        prop.step(1 / 60, rest, now);
        moves.forEach((m, n) => {
          for (let i = 0; i < (n === moves.length - 1 ? 240 : each); i++) {
            prop.step(1 / 60, { ...rest, ...m }, now);
            prop.root.updateMatrixWorld(true);
            const bad = clash(f, p);
            if (bad) wrong.push(`${each === 240 ? '' : 'quick, '}move ${n + 1}, picture ${i}: ${bad}`);
          }
        });
        prop.dispose();
      }
      expect(wrong.slice(0, 3), `${wrong.length} pictures`).toEqual([]);
    });
  }
}

it('puts one paper away before another comes, and shows only one', async () => {
  const { Vinyl } = await import('../src/media/objects/vinyl');
  const v = new Vinyl({ rest: 'front', arm: false }, content, now, () => false), [, poster, book] = v.root.children, run = (p: Partial<Pose>, each = () => {}) => { for (let i = 0; i < 240; i++) { v.step(1 / 60, { ...rest, ...p }, now); each(); } };
  const alone = () => expect(poster.visible && book.visible).toBe(false);
  run({}, alone); expect([poster.visible, book.visible]).toEqual([false, false]);
  run({ extra: true, paper: 'poster' }, alone); expect([poster.visible, book.visible]).toEqual([true, false]);
  run({ extra: true, paper: 'photos' }, alone); expect([poster.visible, book.visible]).toEqual([false, true]);
  run({ extra: true, paper: 'booklet' }, alone); expect(book.visible).toBe(true);
  run({}, alone); expect([poster.visible, book.visible]).toEqual([false, false]);
  v.dispose();
});
