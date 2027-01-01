import { ExtrudeGeometry, MeshLambertMaterial, Path, Shape, ShapeGeometry, type BufferAttribute } from 'three';
import { spine, tapeBack, tapeCard, tapeLabel, tapeLining } from '../paint';
import { act, BACK, box, Carried, facing, flat, Group, inside, mix, Mesh, once, paper, phase, plain, reversed, roll, round, settled, shadow, Skin, Spring, strip, swing, walls, type Content, type Frame, type Look, type Now, type Pose, type Prop } from './common';
import { opened, Reader } from './reader';

/** A cassette, 100 by 64 millimetres, is 1 wide. */
const W = 1, H = 0.638, T = 0.085, HUB = 0.212, HOLE = 0.056;
/** Deep enough for the cassette that lies in it: 17 millimetres. The lid lies on the walls. */
const CASE = { w: 0.7, h: 1.08, low: -0.042, high: 0.055 }, REST = 0.0065, ROLL = 0.05;
/** The tape as a roll: nearly bare hub, and full. */
const THIN = 0.115, FULL = 0.255, PAGE = 0.845;
const SPEED = 0.55;

function outline(w: number, h: number, r: number): Shape {
  const s = new Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
/** Two holes for the hubs and a window between them. */
function cut(s: Shape, dy: number) {
  for (const x of [-HUB, HUB]) { const p = new Path(); p.absarc(x, dy, HOLE, 0, Math.PI * 2, true); s.holes.push(p); }
  const p = new Path(), a = 0.115, b = 0.045;
  p.moveTo(-a, dy - b); p.lineTo(-a, dy + b); p.lineTo(a, dy + b); p.lineTo(a, dy - b); p.closePath();
  s.holes.push(p);
  return s;
}
const shell = () => once('shell', () => new ExtrudeGeometry(cut(outline(W, H, 0.03), 0.02), { depth: T, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 20 }).translate(0, 0, -T / 2));
const label = () => once('label', () => {
  const w = 0.9, h = 0.47, dy = 0.055, g = new ShapeGeometry(cut(outline(w, h, 0.02), 0.02 - dy), 20), p = g.attributes.position, uv = g.attributes.uv as BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g.translate(0, dy, 0);
});

export class Cassette implements Prop {
  root = new Group();
  #case = new Group(); #lid = new Group(); #tape = new Group(); #set = new Group(); #reels: Group[] = []; #packs: Mesh[] = [];
  #out = new Spring(0, 34, 10.5); #open = new Spring(0, 46, 12); #turned = new Spring(0, 46, 12); #extra = new Spring(0, 40, 11.5); #flip = new Spring(0, 40, 11); #spin = new Spring(0, 12, 7); #at = new Spring(0, 12, 7);
  #skins = { card: new Skin(paper()), lining: new Skin(paper()), rear: new Skin(paper()), a: new Skin(paper()), b: new Skin(paper()), spine: new Skin(paper()) };
  #plastic = new MeshLambertMaterial({ transparent: true, opacity: 0.74 });
  #carried = new Carried(); #reader = new Reader(PAGE); #first = true;

  constructor(private look: Look, content: Content, now: Now, private calm: () => boolean) {
    const s = this.#skins;
    const body = act(new Mesh(shell(), this.#plastic), 'disc');
    const a = act(new Mesh(label(), s.a.material), 'disc'), b = act(new Mesh(label(), s.b.material), 'disc');
    a.position.z = T / 2 + 0.0075; b.position.z = -T / 2 - 0.0075; b.rotation.y = Math.PI;
    const foot = new Mesh(once('foot', () => new ExtrudeGeometry(new Shape([[-0.33, 0], [0.33, 0], [0.3, 0.11], [-0.3, 0.11]].map(([x, y]) => ({ x, y }) as never)), { depth: T + 0.03, bevelEnabled: false }).translate(0, -H / 2, -T / 2 - 0.015)), this.#plastic);
    const film = plain('#3a2a20'), hub = plain('#e9e6df');
    for (const x of [-HUB, HUB]) {
      const reel = new Group(), pack = new Mesh(roll(), film);
      const ring = new Mesh(round(), hub); ring.scale.setScalar(0.075); ring.position.z = ROLL / 2 + 0.002;
      const hole = new Mesh(round(), plain('#0c0c0c')); hole.scale.setScalar(0.04); hole.position.z = ROLL / 2 + 0.003;
      const both = new Group();
      both.add(ring, hole);
      for (let i = 0; i < 6; i++) { const tooth = new Mesh(box(0.012, 0.018, 0.012), hub), t = (i / 6) * Math.PI * 2; tooth.position.set(Math.sin(t) * 0.034, Math.cos(t) * 0.034, ROLL / 2 + 0.006); tooth.rotation.z = -t; both.add(tooth); }
      const other = both.clone(); other.rotation.y = Math.PI;
      const turn = new Group(); turn.add(both, other);
      reel.position.set(x, 0.02, 0);
      reel.add(pack, turn);
      this.#packs.push(pack); this.#reels.push(turn);
      this.#tape.add(reel);
    }
    this.#tape.add(body, a, b, foot, this.#tapeShade);
    // The case stands upright, with the card behind clear plastic.
    const bed = new Mesh(box(CASE.w, CASE.h, 0.018), plain('#1b1a1a')), card = act(new Mesh(flat(), s.card.material), 'cover'), glass = act(new Mesh(box(CASE.w, CASE.h, 0.02), once('clear', () => new MeshLambertMaterial({ color: '#dfe6ea', transparent: true, opacity: 0.05, depthWrite: false }))), 'cover');
    const lining = act(new Mesh(flat(), s.lining.material), 'case', { 0: s.lining });
    bed.position.z = CASE.low - 0.009; card.scale.set(CASE.w * 0.965, CASE.h * 0.975, 1); card.position.set(CASE.w / 2, 0, 0.004); lining.scale.copy(card.scale); lining.position.set(CASE.w / 2, 0, 0.003); lining.rotation.y = Math.PI; glass.position.set(CASE.w / 2, 0, 0.015);
    const rear = act(new Mesh(flat(), s.rear.material), 'case', { 0: s.rear });
    rear.scale.copy(card.scale); rear.position.z = CASE.low - 0.0186; rear.rotation.y = Math.PI;
    this.#lid.add(card, lining, glass);
    this.#lid.position.set(-CASE.w / 2, 0, CASE.high);
    // Smoked walls between the two, and the title on the side.
    const wall = act(new Mesh(walls(CASE.w, CASE.h, CASE.high - CASE.low, 0.016), once('smoked', () => new MeshLambertMaterial({ color: '#34332f', transparent: true, opacity: 0.62 }))), 'case'), title = act(new Mesh(strip(), s.spine.material), 'case');
    wall.position.z = CASE.low; title.scale.set(0.083, CASE.h * 0.97, 1); title.position.set(-CASE.w / 2 - 0.0006, 0, (CASE.low + CASE.high) / 2); title.rotation.y = -Math.PI / 2;
    this.#case.add(wall, title);
    this.#case.add(bed, rear, this.#lid, shadow(CASE.w, CASE.h));
    this.#case.position.x = -0.28;
    this.#set.add(this.#case, this.#tape);
    this.root.add(this.#set, this.#reader.book.root);
    this.reprint(content, now);
  }
  #tapeShade = shadow(W, H);

  reprint(c: Content, now: Now) {
    this.#skins.card.print(tapeCard(c)); this.#skins.spine.print(spine(c, 80));
    this.#plastic.color.set(c.body ?? '#5a5652');
    this.mark(c, now);
  }
  #labelled: unknown[] = [];
  mark(c: Content, now: Now) {
    // Both labels are always in view, so they are printed at once, but only when something on them changed.
    const on = [c.release, c.design, now.id];
    if (on.some((x, n) => x !== this.#labelled[n])) { this.#labelled = on; this.#skins.a.print(tapeLabel(c, 0, now.id)); this.#skins.b.print(tapeLabel(c, 1, now.id)); }
    this.#skins.lining.plan(() => tapeLining(c, now.id)); this.#skins.rear.plan(() => tapeBack(c, now.id)); this.#reader.update(c, now); }

  step(dt: number, pose: Pose, now: Now): boolean {
    const calm = this.calm();
    // Turned over, it is turned back before it goes in, where it lies as the side that plays wants it.
    const wanted = now.side + pose.flipped;
    this.#out.target = +(pose.out || (this.#out.value > 0.8 && !settled(this.#flip, wanted))); this.#open.target = +pose.open; this.#turned.target = pose.turned; this.#extra.target = this.#reader.want(pose, this.#extra.value); this.#at.target = now.at;
    if (calm || this.#out.value > 0.8) this.#flip.target = wanted; else if (this.#out.value < 0.02) { this.#flip.value = this.#flip.target = now.side + 2 * Math.trunc(pose.flipped / 2); this.#flip.speed = 0; }
    if (this.#first) { this.#first = false; this.#flip.value = this.#flip.target = wanted; this.#at.value = now.at; }
    const seeking = Math.abs(this.#at.target - this.#at.value) > 0.002;
    let moving = [this.#out, this.#open, this.#turned, this.#extra, this.#flip].map((s) => s.step(dt, calm)).some(Boolean);
    this.#at.step(dt, calm);
    const out = this.#out.value, open = this.#open.value, extra = this.#extra.value, peek = this.look.rest === 'peek', flip = this.#flip.value, turn = this.#turned.value, over = swing(flip);

    if (open > 0.001 || pose.open || out > 0.01) this.#skins.lining.ready();
    this.#lid.rotation.y = -Math.max(open * (Math.PI - 0.15), phase(out, 0, 0.3) * (1 - phase(out, 0.62, 0.95)) * 1.75);
    if (swing(turn) > 0.001 || reversed(turn)) this.#skins.rear.ready();
    this.#case.rotation.y = turn * Math.PI;
    this.#case.position.z = -swing(turn) * 0.45;
    // Seen from the back, the case gets room for its track list.
    const lift = phase(out, 0.22, 0.5), go = phase(out, 0.42, 1), x = mix(peek ? 0.3 : 0.62, 0.64, facing(turn));
    // In its case the cassette stands on end and turns with the case. Seen from the back it leaves on the
    // far side, so it goes to the side before it comes forward.
    const [cx, cz] = inside(this.#case, 0, REST + lift * 0.4), held = 1 - phase(out, 0.66, 1), face = flip + this.#carried.turns(turn, held);
    this.#tape.position.set(mix(cx, x, phase(out, 0.42, 0.78)), 0, mix(cz, 0.15, phase(out, 0.66, 1)) + over * 0.62 * go);
    this.#tape.rotation.set(0, face * Math.PI, (1 - phase(out, 0.3, 0.75)) * (Math.PI / 2));
    this.#tape.scale.setScalar(mix(0.96, 1, go));

    // Side A runs from the left reel to the right one. Turned over, the tape runs back.
    const at = this.#at.value, full = FULL * FULL, thin = THIN * THIN, left = Math.sqrt(mix(full, thin, now.side ? 1 - at : at)), right = Math.sqrt(full + thin - left * left);
    this.#packs[0].scale.set(left, left, ROLL); this.#packs[1].scale.set(right, right, ROLL);
    this.#spin.target = now.playing && out > 0.9 && !reversed(pose.flipped) && !calm ? 1 : 0;
    const speeding = this.#spin.step(dt), pull = this.#spin.value * SPEED * dt * (now.side ? 1 : -1);
    // The same length of tape turns a small roll faster than a big one.
    this.#reels[0].rotation.z += pull / left; this.#reels[1].rotation.z += pull / right;

    const book = this.#reader.book, away = extra < 0.001 && !pose.extra;
    book.root.visible = !away;
    this.#set.position.z = -extra * BACK;
    if (!away) {
      const come = phase(extra, 0, 1);
      book.root.position.set(mix(-0.28, 0, come), mix(0, 0, come), mix(0.08, 0.66, come));
      book.root.scale.setScalar(mix(0.75, 1, come));
      moving = book.step(dt, extra > 0.6 && pose.extra ? pose.page : 0, calm) || moving;
      moving = this.#reader.follow(now) || moving;
    }
    return moving || speeding || seeking || this.#spin.value > 0;
  }

  core = () => ({ of: this.#tape, w: W / 2, h: H / 2, round: false, out: this.#out.value, cover: { x: -0.28, y: 0, w: CASE.w, h: CASE.h } });
  frame(p: Pose): Frame {
    if (p.extra) return { x: 0, y: 0, ...opened(PAGE, p) };
    if (p.open) return { x: p.out ? -0.12 : -0.6, y: 0, w: p.out ? 2.6 : 1.6, h: 1.2 };
    if (!p.out) return { x: -0.28, y: 0, w: 0.9, h: 1.2 };
    return this.look.rest === 'peek' && !reversed(p.turned) ? { x: 0.08, y: 0, w: 1.5, h: 1.2 } : { x: 0.24, y: 0, w: 1.9, h: 1.2 };
  }
  dispose() { Object.values(this.#skins).forEach((s) => s.dispose()); this.#plastic.dispose(); this.#reader.book.dispose(); }
}
