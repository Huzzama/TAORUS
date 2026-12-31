// A sheet folded twice. It opens like the real thing: first to the side, then down.
import { BufferAttribute, PlaneGeometry } from 'three';
import { act, clamp, Group, Mesh, once, paper, phase, plain, shadow, Skin } from './common';

export const POSTER = { w: 0.99, h: 1.32 };
const quarter = (col: 0 | 1, row: 0 | 1) => once(`quarter ${col} ${row}`, () => {
  const g = new PlaneGeometry(POSTER.w / 2, POSTER.h / 2);
  // Each quarter hangs from the point where the folds cross.
  g.translate(((col ? 1 : -1) * POSTER.w) / 4, ((row ? -1 : 1) * POSTER.h) / 4, 0);
  const uv = g.attributes.uv as BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2 + col / 2, uv.getY(i) / 2 + (row ? 0 : 0.5));
  return g;
});

export class Poster {
  root = new Group();
  skin = new Skin(paper());
  #left = new Group(); #downs: Group[] = []; #shade = shadow(POSTER.w, POSTER.h);
  constructor() {
    const back = plain('#cfcbc3');
    for (const col of [1, 0] as const) {
      const half = col ? this.root : this.#left, down = new Group();
      const add = (g: Group, row: 0 | 1) => {
        const m = act(new Mesh(quarter(col, row), this.skin.material), 'poster'), b = new Mesh(quarter(col, row), once('poster back', () => { const x = back.clone(); x.side = 1; return x; }));
        g.add(m, b);
      };
      add(half, 0); add(down, 1);
      half.add(down);
      this.#downs.push(down);
    }
    this.root.add(this.#left, this.#shade);
  }
  /** From 0, folded, to 1, flat. */
  unfold(t: number) {
    const side = phase(t, 0, 0.55), down = phase(t, 0.45, 1);
    this.#left.rotation.y = (1 - side) * (Math.PI - 0.03);
    this.#left.position.z = (1 - side) * 0.012;
    this.#downs.forEach((d) => { d.rotation.x = -(1 - down) * (Math.PI - 0.02); d.position.z = (1 - down) * 0.006; });
    this.#shade.visible = t > 0.96;
    // Folded, the sheet is centred on the one quarter that shows.
    return { x: -(1 - clamp(side)) * (POSTER.w / 4), y: -(1 - clamp(down)) * (POSTER.h / 4) };
  }
  dispose() { this.skin.dispose(); }
}
