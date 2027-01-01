import { MeshBasicMaterial, MeshLambertMaterial, type Object3D } from 'three';
import { back, discBack, discPrint, front, leafPage, spine } from '../paint';
import { opened, Reader } from './reader';
import { act, around, BACK, box, Carried, facing, flat, Group, inside, mix, Mesh, once, paper, phase, plain, reversed, rim, ring, roll, round, settled, shadow, Skin, Spring, strip, swing, walls, type Content, type Frame, type Look, type Now, type Pose, type Prop } from './common';
import { discMaterial } from './shaders';

/** A jewel case, 142 by 125 millimetres, is 1 wide. */
const H = 0.88, R = 0.4225, DEEP = 0.0085 / R, PAGE = 0.845, SLOT = 0.045;
const SPEED = 1.5 * Math.PI * 2, OPEN = Math.PI - 0.12;
/** Up as `t` passes a to b, and down again from c to d. */
const bump = (t: number, a: number, b: number, c: number, d: number) => phase(t, a, b) * (1 - phase(t, c, d));

export class Cd implements Prop {
  root = new Group();
  #case = new Group(); #lid = new Group(); #disc = new Group(); #spun = new Group();
  #hub = new Group(); #set = new Group();
  #out = new Spring(0, 34, 10.5); #open = new Spring(0, 46, 12); #turned = new Spring(0, 46, 12); #extra = new Spring(0, 40, 11.5); #spin = new Spring(0, 12, 7); #flip = new Spring(0, 44, 11); #aside = new Spring(0, 60, 14);
  #skins = { cover: new Skin(paper()), inner: new Skin(paper()), tray: new Skin(paper()), back: new Skin(paper()), disc: new Skin(discMaterial() as never), under: new Skin(discMaterial() as never), spine: new Skin(paper()) };
  #carried = new Carried();
  #stowed: Object3D; #reader = new Reader(PAGE); #shade = shadow(1, H); #discShade = shadow(R * 2, R * 2, true);

  constructor(private look: Look, content: Content, now: Now, private calm: () => boolean) {
    const s = this.#skins, clear = once('clear', () => new MeshLambertMaterial({ color: '#dfe6ea', transparent: true, opacity: 0.05, depthWrite: false })), tray = plain('#1d1c1c');
    const sheet = (skin: Skin, z: number, x: number, turned = false, size = PAGE) => { const m = new Mesh(flat(), skin.material); m.scale.set(size, size, 1); m.position.set(x, 0, z); if (turned) m.rotation.y = Math.PI; return m; };
    // Clear plastic shows its edges, not its faces. Shared by every case.
    const edges = once('clear edge', () => new MeshLambertMaterial({ color: '#e8eef2', transparent: true, opacity: 0.34, depthWrite: false }));
    // The lid: clear plastic around the booklet, with the ribbed strip of a real case.
    const glass = act(new Mesh(box(1, H, 0.018), clear), 'cover'), bar = new Mesh(box(0.085, H, 0.02), plain('#2a2929'));
    glass.position.set(0.5, 0, 0.012); bar.position.set(0.045, 0, 0.012);
    const book = new Group(), face = act(sheet(s.cover, 0.004, 0.5 + SLOT), 'cover'), rear = act(sheet(s.inner, -0.004, 0.5 + SLOT, true), 'booklet');
    book.add(face, rear);
    this.#stowed = book;
    for (let i = 0; i < 9; i++) { const rib = new Mesh(box(0.05, 0.012, 0.004), plain('#3b3a39')); rib.position.set(0.045, (i - 4) * 0.09, 0.024); this.#lid.add(rib); }
    const shine = new Mesh(flat(), once('shine', () => new MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.03, depthWrite: false })));
    shine.scale.set(0.34, H, 1); shine.position.set(0.72, 0, 0.0225);
    const wall = new Mesh(walls(1, H, 0.018, 0.011), edges);
    wall.position.set(0.5, 0, 0.003);
    this.#lid.add(glass, bar, book, shine, wall);
    this.#lid.position.set(-0.5, 0, 0.004);
    const bed = new Mesh(box(1, H, 0.02), tray); bed.position.z = -0.014;
    const inlay = act(sheet(s.tray, -0.0035, SLOT), 'case'), card = act(sheet(s.back, -0.0245, 0, true, 0.86), 'case', { 0: s.back });
    const well = new Mesh(round(), once('well', () => new MeshLambertMaterial({ color: '#000', transparent: true, opacity: 0.32, depthWrite: false }))), grip = new Mesh(round(), plain('#3a3938'));
    well.scale.setScalar(R * 1.03); well.position.set(SLOT, 0, -0.003); grip.scale.setScalar(0.05); grip.position.set(SLOT, 0, -0.0015);
    // The card behind the disc is folded around both sides, where the title stands.
    for (const side of [-1, 1]) { const m = act(new Mesh(strip(), s.spine.material), 'case'); m.scale.set(0.0196, H * 0.98, 1); m.position.set(side * 0.5006, 0, -0.014); m.rotation.y = (side * Math.PI) / 2; this.#case.add(m); }
    this.#case.add(this.#lid, bed, inlay, well, grip, card, this.#shade);
    const disc = act(new Mesh(ring(0.12), s.disc.material), 'disc');
    // The side that is read: bare metal, with the name engraved near the middle.
    const under = act(new Mesh(ring(0.12), s.under.material), 'disc');
    under.rotation.y = Math.PI; under.position.z = -DEEP;
    const plastic = once('disc edge', () => new MeshLambertMaterial({ color: '#cfd7dd', transparent: true, opacity: 0.7 }));
    this.#spun.add(disc, under, new Mesh(rim(DEEP), plastic), new Mesh(rim(DEEP, 0.124, true), plastic)); this.#spun.scale.setScalar(R);
    this.#disc.add(this.#spun);
    const base = new Mesh(roll(), plain('#191818')), clamp = new Mesh(roll(), plain('#8f8c87')), pin = new Mesh(round(), plain('#2b2a29'));
    base.scale.set(R * 1.05, R * 1.05, 0.02); base.position.z = -0.024; clamp.scale.set(0.05, 0.05, 0.026); clamp.position.z = -0.001; pin.scale.setScalar(0.02); pin.position.z = 0.0125;
    this.#hub.add(base, clamp, pin);
    this.#set.add(this.#case, this.#hub, this.#discShade, this.#disc);
    this.root.add(this.#set, this.#reader.book.root);
    this.reprint(content, now);
  }

  reprint(c: Content, now: Now) {
    const s = this.#skins;
    s.cover.print(front(c)); s.inner.print(leafPage(c, { kind: 'end' }, { ...c, now: null, line: -1, number: 0 }, 512)); s.disc.print(discPrint(c)); s.under.plan(() => discBack(c)); s.spine.print(spine(c));
    s.tray.print(leafPage(c, { kind: 'art' }, { ...c, now: null, line: -1, number: 0 }, 512));
    this.mark(c, now);
  }
  mark(c: Content, now: Now) { this.#skins.back.plan(() => back(c, now.id)); this.#reader.update(c, now); }

  step(dt: number, pose: Pose, now: Now): boolean {
    const calm = this.calm();
    const unturned = !settled(this.#flip, pose.flipped);
    // Turned over, it is turned back before it goes in.
    this.#out.target = +(pose.out || (this.#out.value > 0.7 && unturned)); this.#open.target = +pose.open; this.#extra.target = this.#reader.want(pose, this.#extra.value);
    const peek = this.look.rest === 'peek';
    // Half behind the case there is no room to turn the disc or the case, so the disc comes out first.
    const inwards = this.#out.value < 0.02, turning = reversed(pose.flipped) || Math.abs(this.#flip.value - pose.flipped) > 0.01 || reversed(pose.turned) || Math.abs(this.#turned.value - pose.turned) > 0.01;
    // On its way back it stays beside the case until it can go in.
    this.#aside.target = +(peek && this.#out.value > 0.7 && (pose.out ? turning : unturned || this.#aside.value > 0.5));
    const free = calm || !peek || this.#aside.value > 0.7;
    if (free || inwards) this.#turned.target = pose.turned;
    if (inwards) { this.#flip.value = this.#flip.target = 2 * Math.trunc(pose.flipped / 2); this.#flip.speed = 0; } else if (free && this.#out.value > 0.9) this.#flip.target = pose.flipped;
    let moving = [this.#out, this.#open, this.#turned, this.#extra, this.#aside, this.#flip].map((s) => s.step(dt, calm)).some(Boolean);
    const out = this.#out.value, open = this.#open.value, turn = this.#turned.value, extra = this.#extra.value, flip = this.#flip.value, aside = this.#aside.value;

    if (swing(turn) > 0.001 || reversed(turn)) this.#skins.back.ready();
    // The case opens by itself to let the disc through, and closes behind it.
    this.#lid.rotation.y = -Math.max(open * OPEN, bump(out, 0, 0.3, 0.62, 0.95) * 1.75);
    this.#case.rotation.y = turn * Math.PI;
    this.#case.position.z = -swing(turn) * (0.62 + 0.5 * aside);

    // In its case the disc turns with the case. On its way out it is lifted, goes to the side, and only
    // there down or around the edge. `held` is how much the case still carries it.
    const lift = phase(out, 0.22, 0.5), go = phase(out, 0.42, 1), over = swing(flip), handled = over > 0.02 || reversed(flip);
    let held: number, x: number, z: number;
    if (peek) {
      held = 1;
      [x, z] = inside(this.#case, mix(mix(SLOT, 0.98, phase(out, 0.42, 0.66)) - 0.56 * phase(out, 0.8, 1), 0.98, phase(aside, 0, 0.5)) - over * 0.24 * go, mix(mix(lift * 0.34, -0.06, phase(out, 0.62, 0.8)), 0, phase(aside, 0.45, 0.8)) + over * 0.46 * go);
    } else {
      const [cx, cz] = inside(this.#case, SLOT, lift * 0.34);
      held = 1 - phase(out, 0.66, 1);
      x = mix(cx, mix(mix(0.82, 0.98, facing(turn)), 1, open), phase(out, 0.42, 0.74)); z = mix(cz, 0.06, phase(out, 0.62, 1));
    }
    const face = flip + this.#carried.turns(turn, held);
    if (swing(face) > 0.001 || reversed(face)) this.#skins.under.ready();
    this.#disc.position.set(x - (peek ? 0 : over * 0.24 * go), 0, z + (peek ? 0 : over * 0.46 * go));
    this.#disc.rotation.y = face * Math.PI;
    this.#discShade.position.set(this.#disc.position.x + 0.012, -0.03, z - 0.03);
    this.#discShade.visible = out > 0.3 && swing(face) < 0.6;
    this.#hub.position.set(x, 0, z);
    this.#hub.visible = go > 0.6 && !peek;
    this.#hub.scale.setScalar(phase(go, 0.6, 1));

    this.#spin.target = now.playing && out > 0.95 && !handled && !calm ? 1 : 0;
    const speeding = this.#spin.step(dt);
    this.#spun.rotation.z -= this.#spin.value * SPEED * dt * (reversed(face) ? -1 : 1);

    const book = this.#reader.book, away = extra < 0.001 && !pose.extra;
    this.#stowed.visible = away;
    this.#set.position.z = -extra * BACK;
    book.root.visible = !away;
    if (!away) {
      const slide = phase(extra, 0, 0.45), come = phase(extra, 0.35, 1);
      book.root.position.set(mix(mix(SLOT, 0.75, slide), 0, come), 0, mix(0.03, 0.62, come));
      moving = book.step(dt, extra > 0.6 && pose.extra ? pose.page : 0, calm) || moving;
      moving = this.#reader.follow(now) || moving;
    }
    return moving || speeding || this.#spin.value > 0;
  }

  frame(p: Pose): Frame { return p.extra ? this.#frame(p) : around(this.#frame(p), this.#disc.position.x, R); }
  core = () => ({ of: this.#disc, w: R, h: R, round: true, out: this.#out.value, cover: { x: 0, y: 0, w: 1, h: H } });
  reach = () => [this.#disc.position.x - R, this.#disc.position.x + R] as [number, number];
  #frame(p: Pose): Frame {
    if (p.extra) return { x: 0, y: 0, ...opened(PAGE, p) };
    if (p.open) return !p.out ? { x: -0.5, y: 0, w: 2.12, h: 1 } : this.look.rest === 'peek' ? (reversed(p.flipped) ? { x: -0.06, y: 0, w: 3.0, h: 1 } : { x: -0.32, y: 0, w: 2.5, h: 1 }) : { x: -0.05, y: 0, w: 3.0, h: 1 };
    if (!p.out) return { x: 0, y: 0, w: 1.12, h: 1 };
    const peek = this.look.rest === 'peek';
    if (reversed(p.turned) || (peek && reversed(p.flipped))) return { x: peek && reversed(p.turned) ? -0.45 : 0.45, y: 0, w: 2.02, h: 1 };
    return this.look.rest === 'peek' ? { x: 0.17, y: 0, w: 1.46, h: 1 } : { x: 0.38, y: 0, w: 1.86, h: 1 };
  }
  dispose() { Object.values(this.#skins).forEach((s) => s.dispose()); this.#reader.book.dispose(); }
}
