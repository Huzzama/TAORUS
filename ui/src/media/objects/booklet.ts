// A small book with as many pages as it needs. Only the pages in view, and
// the ones just turned, exist as pictures.
import { MeshLambertMaterial, PlaneGeometry, type BufferAttribute, type Texture } from 'three';
import type { Sheet, Spot } from '../paint';
import { act, clamp, Group, Mesh, once, shadow, Spring, texture } from './common';

const COLS = 16, HELD = 6;
export class Booklet {
  root = new Group();
  #turn = new Spring(0, 60, 13);
  /** The spread that is open, and the one being turned to. */
  #from = 0; #to = 0;
  #held = new Map<number, { t: Texture; spots: Spot[] }>();
  #left: Mesh; #right: Mesh; #front: Mesh; #back: Mesh; #shade: Mesh;
  #leaf = new PlaneGeometry(1, 1, COLS, 1);

  constructor(private size: number, private paint: (page: number) => Sheet, private count: () => number) {
    const page = once('page', () => new PlaneGeometry(1, 1));
    const m = () => new MeshLambertMaterial();
    this.#left = act(new Mesh(page, m()), 'page-back');
    this.#right = act(new Mesh(page, m()), 'page-on');
    this.#front = new Mesh(this.#leaf, m());
    this.#back = new Mesh(this.#leaf, new MeshLambertMaterial({ side: 1 }));
    this.#shade = shadow(2, 1);
    this.#left.position.set(-0.5, 0, 0.004);
    this.#right.position.set(0.5, 0, 0.004);
    const inner = new Group();
    inner.add(this.#shade, this.#left, this.#right, this.#front, this.#back);
    inner.scale.setScalar(size);
    this.root.add(inner);
    this.root.visible = false;
    this.#inner = inner;
  }
  #inner: Group;
  get spreads() { return Math.floor(this.count() / 2) + 1; }

  #picture(page: number, mirrored = false) {
    const key = mirrored ? -page - 1 : page;
    if (page < 0 || page >= this.count()) return null;
    let h = this.#held.get(key);
    if (h) this.#held.delete(key);
    else { const s = this.paint(page); h = { t: texture(s.canvas, mirrored), spots: s.spots }; }
    this.#held.set(key, h);
    return h;
  }
  #put(mesh: Mesh, page: number, mirrored = false) {
    const h = this.#picture(page, mirrored), m = mesh.material as MeshLambertMaterial, first = !m.map;
    mesh.visible = !!h;
    if (!h) return;
    m.map = h.t;
    if (first) m.needsUpdate = true;
    mesh.userData.spots = h.spots;
  }
  #lay() {
    const moving = this.#from !== this.#to, low = Math.min(this.#from, this.#to), high = Math.max(this.#from, this.#to);
    this.#put(this.#left, (moving ? low : this.#to) * 2 - 1);
    this.#put(this.#right, (moving ? high : this.#to) * 2);
    this.#front.visible = this.#back.visible = moving;
    if (moving) { this.#put(this.#front, low * 2); this.#put(this.#back, high * 2 - 1, true); }
    while (this.#held.size > HELD) { const [k, h] = this.#held.entries().next().value!; h.t.dispose(); this.#held.delete(k); }
  }
  /** Prints the pages in view again. */
  refresh(which: (page: number) => boolean = () => true) {
    for (const [k, h] of [...this.#held]) if (which(k < 0 ? -k - 1 : k)) { h.t.dispose(); this.#held.delete(k); }
    // A booklet that is still in its case prints nothing.
    if (this.root.visible) this.#lay(); else this.#stale = true;
  }
  #stale = true;
  /** Closes the book, for another one that takes its place. */
  restart() { this.#from = this.#to = 0; this.#turn.value = this.#turn.target = 1; this.refresh(); this.#stale = true; }
  step(dt: number, spread: number, calm: boolean): boolean {
    const want = clamp(spread, 0, this.spreads - 1);
    if (this.#stale) { this.#stale = false; this.#lay(); }
    if (want !== this.#to) {
      // Turning again before a page has landed starts from where the reader wanted to be.
      this.#from = this.#to; this.#to = want;
      this.#turn.value = 0; this.#turn.speed = 0; this.#turn.target = 1;
      this.#lay();
    }
    if (this.#from === this.#to) { this.#place(this.#to); return false; }
    const moving = this.#turn.step(dt, calm), t = clamp(this.#turn.value), on = this.#to > this.#from;
    this.#bend((on ? t : 1 - t) * Math.PI);
    this.#place(this.#from + (this.#to - this.#from) * t);
    if (!moving || t >= 0.999) { this.#from = this.#to; this.#lay(); }
    return true;
  }
  /** A closed book is centred on its cover, an open one on its fold. */
  #place(at: number) {
    const last = this.spreads - 1, closed = 1 - clamp(at), done = this.count() % 2 === 0 ? clamp(at - last + 1) : 0;
    this.#inner.position.x = ((done - closed) * this.size) / 2;
    this.#shade.scale.x = (2 - Math.max(closed, done)) * 1.1;
    this.#shade.position.x = (closed - done) / 2;
  }
  #bend(angle: number) {
    const p = this.#leaf.attributes.position as BufferAttribute, step = 1 / COLS;
    let x = 0, z = 0;
    for (let i = 0; i <= COLS; i++) {
      for (const row of [0, 1]) p.setXYZ(row * (COLS + 1) + i, x, row ? -0.5 : 0.5, z + 0.006);
      // The free edge lags behind the fold, as paper does.
      const a = angle + (0.5 - (i + 0.5) / COLS) * 1.1 * Math.sin(angle);
      x += Math.cos(a) * step; z += Math.sin(a) * step;
    }
    p.needsUpdate = true;
    this.#leaf.computeVertexNormals();
    this.#leaf.computeBoundingSphere();
  }
  dispose() {
    for (const h of this.#held.values()) h.t.dispose();
    this.#held.clear();
    this.#leaf.dispose();
    for (const m of [this.#left, this.#right, this.#front, this.#back]) (m.material as MeshLambertMaterial).dispose();
  }
}
