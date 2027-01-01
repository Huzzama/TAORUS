import { MeshLambertMaterial } from 'three';
import { back, front, insideLeft, insideRight, recordLabel, spine, type Sheet } from '../paint';
import { press } from '../pressing';
import { act, around, BACK, box, Carried, clamp, facing, flat, Group, inside, mix, Mesh, once, paper, phase, plain, reversed, rim, ring, roll, round, settled, shadow, Skin, Spring, strip, swing, type Content, type Frame, type Look, type Now, type Pose, type Prop } from './common';
import { Poster, POSTER } from './poster';
import { opened, Reader } from './reader';
import { edgeMaterial, GAPS, vinylMaterial, vinylUniforms, type VinylMaterial } from './shaders';

/** A 12-inch record is a little smaller than its sleeve, which is 1 wide. */
const PAGE = 0.92, R = 0.478, THICK = 0.01, LABEL = 0.33, HOLE = 0.0125;
/** A record is 2 millimetres thick. Given for a radius of 1. Inside the closed sleeve it lies at `STOWED`. */
const DEEP = 0.0062 / R, STOWED = -0.0025;
/** Turns per second at 33⅓. */
const SPEED = (100 / 3 / 60) * Math.PI * 2;
/** How far the gatefold opens. Not quite flat, so the fold stays visible. */
const OPEN = Math.PI - 0.1;

export class Vinyl implements Prop {
  root = new Group();
  #sleeve = new Group(); #cover = new Group(); #disc = new Group(); #spun = new Group(); #arm = new Group();
  #set = new Group();
  #surface = new Group(); #spine = new Group(); #edge: MeshLambertMaterial;
  #out = new Spring(0, 42, 11.5); #open = new Spring(0, 46, 12); #turned = new Spring(0, 46, 12); #extra = new Spring(0, 34, 10.5); #needle = new Spring(0, 30, 10); #flip = new Spring(0, 40, 11); #aside = new Spring(0, 60, 14); #spin = new Spring(0, 9, 6);
  #skins = { front: new Skin(paper()), left: new Skin(paper()), right: new Skin(paper()), back: new Skin(paper()), spine: new Skin(paper()), label: new Skin(new MeshLambertMaterial()), other: new Skin(new MeshLambertMaterial()) };
  /** Side A, and side B on its back. They differ in where the songs begin. */
  #pressed = vinylUniforms(); #vinyl = vinylMaterial(this.#pressed); #under = vinylMaterial(this.#pressed); #side = edgeMaterial(this.#pressed); #pattern = new Skin(this.#vinyl as never);
  #worn = '';
  #carried = new Carried();
  #poster = new Poster(); #reader = new Reader(PAGE); #first = true;

  constructor(private look: Look, content: Content, now: Now, private calm: () => boolean) {
    const s = this.#skins, edge = new MeshLambertMaterial({ color: content.design.ground });
    this.#edge = edge;
    const faces = (l: MeshLambertMaterial, f: Skin, b: Skin) => [edge, l, edge, edge, f.material, b.material];
    const lid = act(new Mesh(box(1, 1, THICK), faces(edge, s.front, s.left) as never), 'cover', { 5: s.left });
    lid.position.x = 0.5;
    this.#cover.add(lid);
    this.#cover.position.set(-0.5, 0, THICK / 2 + 0.0015);
    const rear = act(new Mesh(box(1, 1, THICK), faces(edge, s.right, s.back) as never), 'inside', { 4: s.right, 5: s.back });
    rear.position.z = -THICK / 2 - 0.0015;
    // The spine joins both halves. When the sleeve opens it turns half as far, as a fold does.
    const wide = 2 * THICK + 0.003, back = act(new Mesh(strip(), s.spine.material), 'inside'), lining = new Mesh(flat(), edge);
    back.scale.set(wide, 1, 1); lining.scale.set(wide, 1, 1); lining.rotation.y = Math.PI; lining.position.z = -0.0004;
    this.#spine.add(back, lining);
    this.#spine.position.set(-0.5005, 0, 0);
    this.#sleeve.add(this.#cover, rear, this.#spine, this.#shade);
    const face = (surface: VinylMaterial, skin: Skin) => {
      const g = new Group(), vinyl = act(new Mesh(ring(HOLE), surface), 'disc'), label = act(new Mesh(ring(HOLE / LABEL), skin.material), 'disc');
      label.scale.setScalar(LABEL); label.position.z = 0.0012;
      g.add(vinyl, label);
      return g;
    };
    const b = face(this.#under, s.other);
    b.rotation.y = Math.PI; b.position.z = -DEEP;
    this.#spun.add(face(this.#vinyl, s.label), b, new Mesh(rim(DEEP), this.#side), new Mesh(rim(DEEP, HOLE, true), this.#side));
    this.#spun.scale.setScalar(R);
    this.#disc.add(this.#spun);
    // What it plays on: a plate with an edge of its own, and the pin that holds the record.
    const plate = new Mesh(roll(), plain('#1a1918')), pin = new Mesh(roll(), once('arm', () => new MeshLambertMaterial({ color: '#b9b6b0' })));
    plate.scale.set(1, 1, 0.03); plate.position.z = -0.015; pin.scale.set(0.0115, 0.0115, 0.05); pin.position.z = 0.025;
    this.#surface.add(plate, pin);
    this.#build();
    this.#set.add(this.#sleeve, this.#surface, this.#discShade, this.#disc, this.#arm);
    this.root.add(this.#set, this.#poster.root, this.#reader.book.root);
    this.reprint(content, now);
  }
  #shade = shadow(1, 1); #discShade = shadow(R * 2, R * 2, true);

  /** A plain needle: a thin arm, a small head and a pivot. */
  #build() {
    const metal = once('arm', () => new MeshLambertMaterial({ color: '#b9b6b0' })), dark = plain('#2a2927');
    const rod = new Mesh(box(0.012, 0.62, 0.012), metal), head = new Mesh(box(0.034, 0.075, 0.02), dark), pivot = new Mesh(round(), dark), cap = new Mesh(round(), metal);
    rod.position.y = -0.31; head.position.set(-0.006, -0.63, -0.004); head.rotation.z = -0.35; pivot.scale.setScalar(0.05); pivot.position.z = -0.005; cap.scale.setScalar(0.024); cap.position.z = 0.012;
    this.#arm.add(rod, head, pivot, cap);
    this.#arm.position.set(0.66 + 0.5, 0.44, 0.17);
  }

  reprint(c: Content, now: Now) {
    const s = this.#skins;
    s.front.print(front(c)); s.spine.print(spine(c)); s.label.print(recordLabel(c, 0)); s.other.plan(() => recordLabel(this.#content, 1));
    this.mark(c, now);
    this.#edge.color.set(c.design.ground);
    this.#press(c);
    [this.#vinyl, this.#under].forEach((m, side) => { m.uniforms.gaps.value = Array.from({ length: GAPS }, (_, i) => c.gaps[side][i] ?? -1); });
  }
  /** Paints the record once for each look. Facts that arrive later do not paint it again. */
  #press({ worn, cover }: Content) {
    const u = this.#pressed, now = JSON.stringify(worn);
    if (now === this.#worn) return;
    this.#worn = now;
    u.coloured.value = +!!worn; u.printed.value = +(worn?.finish === 'picture'); u.flakes.value = +(worn?.finish === 'glitter');
    if (!worn) return;
    u.seed.value = worn.seed % 977;
    if (worn.finish === 'glitter') u.flake.value.forEach((c, i) => c.set(worn.colours[i + 1]));
    this.#pattern.print({ canvas: press(worn, cover), spots: [] });
  }
  mark(c: Content, now: Now) {
    this.#content = c;
    const s = this.#skins;
    s.back.plan(() => back(c, now.id)); s.right.plan(() => insideRight(c, now.id)); s.left.plan(() => insideLeft(c, c.credits, now.id));
    this.#reader.update(c, now);
  }
  hang(sheet: Sheet) { this.#poster.skin.print(sheet); }
  #content!: Content;

  step(dt: number, pose: Pose, now: Now): boolean {
    const calm = this.calm();
    // Turned over, it is turned back before it goes in. Nothing can turn inside a sleeve.
    const wanted = pose.flipped + now.side, unturned = !settled(this.#flip, wanted);
    this.#out.target = +(pose.out || (this.#out.value > 0.85 && (unturned || this.#aside.value > 0.1))); this.#open.target = +pose.open; this.#turned.target = pose.turned; this.#extra.target = this.#reader.want(pose, this.#extra.value);
    let moving = [this.#out, this.#open, this.#turned, this.#extra].map((s) => s.step(dt, calm)).some(Boolean);
    const out = this.#out.value, open = this.#open.value, turn = this.#turned.value, extra = this.#extra.value;

    if (pose.open || open > 0.001) { this.#skins.left.ready(); this.#skins.right.ready(); }
    if (swing(turn) > 0.001 || reversed(turn)) this.#skins.back.ready();
    this.#cover.rotation.y = -open * OPEN;
    this.#spine.rotation.y = -Math.PI / 2 - (open * OPEN) / 2;
    this.#sleeve.rotation.y = turn * Math.PI;
    // Turning swings an edge forward, so the sleeve steps back meanwhile.
    this.#sleeve.position.z = -swing(turn) * (0.62 + 0.5 * this.#aside.value);
    // Everything else steps back while the poster is looked at.
    this.#set.position.z = -extra * BACK;

    // Out to the side first, then forward onto the surface.
    const slide = phase(out, 0, 0.62), land = phase(out, 0.55, 1), peek = this.look.rest === 'peek';
    // The record turns over for side B, and whenever the listener turns it.
    // Half in the sleeve there is no room for that, so it comes out first.
    const tight = peek || pose.open;
    if (this.#first) { this.#first = false; this.#flip.value = this.#flip.target = wanted; }
    // In the sleeve it lies as the side that plays wants it.
    if (out < 0.02) { this.#flip.value = this.#flip.target = now.side + 2 * Math.trunc(pose.flipped / 2); this.#flip.speed = 0; }
    this.#aside.target = +(tight && out > 0.85 && ((pose.out && reversed(pose.flipped)) || Math.abs(this.#flip.value - wanted) > 0.01));
    moving = this.#aside.step(dt, calm) || moving;
    if (calm || (tight ? this.#aside.value > 0.7 : out > 0.9)) this.#flip.target = wanted;
    moving = this.#flip.step(dt, calm) || moving;
    const flip = this.#flip.value, aside = this.#aside.value, over = swing(flip), still = Math.abs(flip - wanted) < 0.02;

    // `held` is how much the sleeve carries the record: 1 in the sleeve, 0 on the table. What is carried
    // turns with the sleeve. Between the two the record is always beside the sleeve, never in its way.
    let held: number, x: number, z: number;
    if (peek) {
      held = 1;
      // Edge on it comes close to the viewer, so it moves towards the middle to stay in view.
      [x, z] = inside(this.#sleeve, mix(mix(phase(out, 0, 1) * 0.4, 0.42, open * out), 1.03, phase(aside, 0, 0.55)) - over * 0.24 * land, mix(STOWED, 0.13, phase(aside, 0.5, 0.9)) + over * 0.52 * land);
    } else {
      // An open sleeve takes the whole table, so the record waits behind it.
      const behind = phase(open, 0.35, 0.65) * (1 - aside), side = Math.cos(turn * Math.PI);
      // Seen from the back, the sleeve gets room for its track list.
      const rest = mix(0.66, 1.05, facing(turn)), wait = mix(open < 0.5 ? mix(rest, 1, phase(open, 0, 0.35)) : mix(1, 0.42, phase(open, 0.65, 1)), 1.03, aside);
      const [cx, cz] = inside(this.#sleeve, mix(slide * 1.02 * clamp(side * 1.5, -1, 1), wait, behind * phase(land, 0.3, 1)), mix(STOWED, -0.045, behind * phase(land, 0, 0.35)));
      held = 1 - land * (1 - behind);
      x = mix(wait, cx, 1 - phase(land, 0.2, 1) * (1 - behind)); z = mix(0.13, cz, 1 - phase(land, 0, 0.6) * (1 - behind));
    }
    const face = flip + this.#carried.turns(turn, held), swung = peek ? 0 : Math.max(over * land, swing(face) * (1 - held));
    if (swing(face) > 0.001 || reversed(face)) this.#skins.other.ready();
    this.#disc.position.set(x - (peek ? 0 : over * 0.24 * land), 0, z + swung * 0.52);
    this.#disc.rotation.y = face * Math.PI;
    // Pressed a little flatter in the sleeve, so that it never shows through the paper.
    this.#spun.scale.z = R * mix(1, 0.5, held * (1 - aside));
    this.#discShade.position.set(this.#disc.position.x + 0.012, -0.03, z - 0.03);
    this.#discShade.visible = out > 0.3 && swing(face) < 0.6;
    this.#surface.position.set(x, 0, z - 0.012);
    this.#surface.visible = land > 0.5 && !peek && (held < 0.5 || swing(turn) < 0.02);
    this.#surface.scale.setScalar(Math.max(0.001, R * 1.035 * phase(land, 0.5, 1)));

    const ready = this.look.arm && !peek && out > 0.97 && open < 0.05 && still && !reversed(pose.flipped);
    this.#arm.visible = this.look.arm && !peek && land > 0.6 && open < 0.6;
    this.#needle.target = ready && now.id ? 1 : 0;
    moving = this.#needle.step(dt, calm) || moving;
    this.#arm.position.x = x + 0.5;
    // The needle goes from the outer groove to the inner one as the side plays.
    this.#arm.rotation.z = mix(0.03, mix(-0.132, -0.548, now.at), this.#needle.value);
    this.#arm.position.z = 0.17 + (1 - phase(this.#needle.value, 0.7, 1)) * 0.03;
    this.#arm.scale.setScalar(phase(land, 0.6, 1) * (1 - open));

    // In the listener's hand it does not turn.
    this.#spin.target = now.playing && out > 0.9 && still && !reversed(pose.flipped) && !calm ? 1 : 0;
    const speeding = this.#spin.step(dt);
    this.#spun.rotation.z -= this.#spin.value * SPEED * dt * (reversed(face) ? -1 : 1);

    const shown = extra > 0.001 || pose.extra, sheet = this.#reader.paper === 'poster', poster = this.#poster.root, book = this.#reader.book, rise = phase(extra, 0, 0.4), come = phase(extra, 0.35, 0.65);
    poster.visible = shown && sheet; book.root.visible = shown && !sheet;
    if (poster.visible) {
      const shift = this.#poster.unfold(phase(extra, 0.5, 1));
      poster.position.set(shift.x + mix(0, 0.1, come), shift.y + rise * mix(0.95, 0, come), mix(-THICK / 2 - 0.0015, 0.55, come));
    } else if (book.root.visible) {
      // Up out of the sleeve like the poster, and then towards the reader.
      book.root.position.set(0, rise * mix(0.95, 0, phase(extra, 0.35, 1)), mix(-THICK / 2 - 0.0015, 0.6, phase(extra, 0.35, 1)));
      moving = book.step(dt, extra > 0.6 && pose.extra ? pose.page : 0, calm) || moving;
      moving = this.#reader.follow(now) || moving;
    }
    return moving || speeding || this.#spin.value > 0;
  }

  frame(p: Pose): Frame { return p.extra ? this.#frame(p) : around(this.#frame(p), this.#disc.position.x, R); }
  core = () => ({ of: this.#disc, w: R, h: R, round: true, out: this.#out.value, cover: { x: 0, y: 0, w: 1, h: 1 } });
  reach = () => [this.#disc.position.x - R, this.#disc.position.x + R] as [number, number];
  #frame(p: Pose): Frame {
    if (p.extra && p.paper !== 'poster') return { x: 0, y: 0, ...opened(PAGE, p) };
    if (p.extra) return { x: 0.1, y: 0, w: POSTER.w * 1.1, h: POSTER.h * 1.08 };
    const wide = p.out && reversed(p.flipped), side = reversed(p.turned) ? -1 : 1;
    if (p.open) return wide ? { x: 0, y: 0, w: 3.1, h: 1.12 } : p.out ? { x: -0.3, y: 0, w: 2.46, h: 1.12 } : { x: -0.5, y: 0, w: 2.12, h: 1.12 };
    if (!p.out) return { x: 0, y: 0, w: 1.1, h: 1.1 };
    if (reversed(p.turned) && this.look.rest !== 'peek') return { x: this.look.arm ? 0.56 : 0.52, y: 0, w: this.look.arm ? 2.24 : 2.14, h: 1.1 };
    if (wide && this.look.rest === 'peek') return { x: 0.5 * side, y: 0, w: 2.12, h: 1.1 };
    return this.look.rest === 'peek' ? { x: 0.19 * side, y: 0, w: 1.46, h: 1.1 } : { x: this.look.arm ? 0.36 : 0.32, y: 0, w: this.look.arm ? 1.82 : 1.74, h: 1.1 };
  }
  dispose() {
    Object.values(this.#skins).forEach((s) => s.dispose());
    this.#pattern.dispose(); this.#under.dispose();
    this.#edge.dispose(); this.#side.dispose();
    this.#poster.dispose(); this.#reader.book.dispose();
  }
}
