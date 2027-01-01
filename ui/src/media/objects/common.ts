// Pieces shared by every physical object. Shapes and plain materials are made
// once and reused by every album. Only printed textures differ, and each
// object frees its own.
import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, Path, PlaneGeometry, RingGeometry, Shape, SRGBColorSpace, Vector2,
  type BufferAttribute, type BufferGeometry, type Material, type Object3D, type Texture,
} from 'three';
import type { Credit, Lyrics } from '../../../../shared';
import type { Dress } from '../finishes';
import type { Print, Sheet, Shot, Sources, Spot } from '../paint';
import type { Page } from '../story';

export * from './turns';

export type Paper = 'poster' | 'photos' | 'booklet';
/** What the listener did with the object. Playback is not part of it. */
export interface Pose {
  /** The record, disc or cassette is out of its cover. */
  out: boolean;
  open: boolean;
  /** How many half turns the sleeve or case has made. Odd: its back is seen. */
  turned: number;
  /** The same for what lies in it: the record, disc or cassette. */
  flipped: number;
  /** Something made of paper is out. */
  extra: boolean;
  /** Which: the poster, the photobook or the booklet. */
  paper: Paper;
  /** Which spread of it is open. */
  page: number;
}
/** Where the music is. The objects only ever follow it. */
export interface Now { playing: boolean; side: 0 | 1; at: number; id: string | null; line: number }
/** How a profile presents objects. */
export interface Look {
  /** In front of its cover, or half behind it. */
  rest: 'front' | 'peek';
  /** A needle that follows the music. */
  arm: boolean;
  /** How much farther away it stands while its disc is inside, for a profile that puts something around it. 1: not at all. */
  air?: number;
}
/** Everything a profile decides about physical media. */
export interface MediaStyle { look: Look; print: Print }
export interface Content extends Sources {
  photos: Shot[];
  credits: Credit[];
  lyrics: Map<string, Lyrics | null>;
  /** What was found about the release, under '', and about its songs. */
  stories: Map<string, Page[]>;
  /** How the record is pressed. Null: plain black. */
  worn: Dress | null;
  /** The colour of a coloured cassette. Null: the usual one. */
  body: string | null;
  /** The service's own picture of the artist, for the inside. */
  artist: ImageBitmap | null;
  /** Where songs begin on each side, from 0 to 1. */
  gaps: [number[], number[]];
}
export interface Frame { x: number; y: number; w: number; h: number }
/** Makes room for a disc that is on its way, so that it is never cut off at the edge of the view. */
export function around(f: Frame, x: number, r: number): Frame {
  const left = Math.min(f.x - f.w / 2, x - r * 1.06), right = Math.max(f.x + f.w / 2, x + r * 1.06);
  return { ...f, x: (left + right) / 2, w: right - left };
}
export interface Prop {
  root: Group;
  /** Moves everything by `dt` seconds. True while something still moves by itself. */
  step(dt: number, pose: Pose, now: Now): boolean;
  frame(pose: Pose): Frame;
  /** How far to the left and right its disc is right now. */
  reach?(): [number, number];
  /** What the music is on: the record, disc or cassette, half as wide and high as given, and how far it is out (0 to 1). `cover`: what it lies in, closed. */
  core(): { of: Object3D; w: number; h: number; round: boolean; out: number; cover: Frame };
  /** Prints everything again, for facts that arrived later. */
  reprint(content: Content, now: Now): void;
  /** Prints only what names the current song. */
  mark(content: Content, now: Now): void;
  /** Puts another sheet on the poster, if there is a poster. */
  hang?(sheet: Sheet): void;
  dispose(): void;
}

/** A value that follows its target like a weight on a spring, and can be redirected at any moment. */
export class Spring {
  target: number;
  speed = 0;
  constructor(public value: number, private stiffness = 90, private damping = 17) { this.target = value; }
  step(dt: number, calm = false): boolean {
    if (calm) { const moved = this.value !== this.target; this.value = this.target; this.speed = 0; return moved; }
    // Small steps keep it stable after a long pause.
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 240) {
      const h = Math.min(left, 1 / 240);
      this.speed += ((this.target - this.value) * this.stiffness - this.speed * this.damping) * h;
      this.value += this.speed * h;
    }
    if (Math.abs(this.target - this.value) > 0.0004 || Math.abs(this.speed) > 0.002) return true;
    this.value = this.target; this.speed = 0;
    return false;
  }
}
/** Has come to rest, as far as anyone can see. */
export const settled = (s: Spring, at: number) => Math.abs(s.value - at) < 0.002 && Math.abs(s.speed) < 0.03;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before `a`, 1 after `b`, smooth between. */
export const phase = (t: number, a: number, b: number) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };

/** Where a place inside a sleeve or case is on the table, however that sleeve or case is turned at the moment. */
export function inside(home: Object3D, x: number, z: number): [number, number] {
  const c = Math.cos(home.rotation.y), s = Math.sin(home.rotation.y);
  return [home.position.x + x * c + z * s, home.position.z - x * s + z * c];
}
/** The half turns of a sleeve or case that matter for what lies in it. Whole turns look the same, so they are left out,
 *  but never in the middle of a move, where that would be seen. */
export class Carried {
  #whole = 0;
  turns(turn: number, held: number): number {
    if (held <= 0 || held >= 1) this.#whole = 2 * Math.round(turn / 2);
    return (turn - this.#whole) * held;
  }
}

/** How far the rest steps back while a booklet or poster is looked at. */
export const BACK = 1.5;

// Shared shapes
const made = new Map<string, unknown>();
/** Shapes stay for the next view, but must not hold on to a drawing surface that is gone, and through it to a whole page. */
export const letGo = () => { for (const m of made.values()) (m as { dispose?: () => void }).dispose?.(); };
export function once<T>(name: string, make: () => T): T {
  if (!made.has(name)) made.set(name, make());
  return made.get(name) as T;
}
export const round = () => once('circle', () => new CircleGeometry(1, 128));
export const flat = () => once('plane', () => new PlaneGeometry(1, 1));
export const box = (w: number, h: number, d: number): BufferGeometry => once(`box ${w} ${h} ${d}`, () => new BoxGeometry(w, h, d));
/** A flat disc with a real hole in the middle. */
export const ring = (hole: number) => once(`ring ${hole}`, () => new RingGeometry(hole, 1, 128, 1));
/** What joins the two sides of a disc of radius 1, slightly rounded. Its top is at 0. `hole`: the wall of a hole instead. */
export const rim = (deep: number, r = 0.999, hole = false) => once(`rim ${deep} ${r} ${hole}`, () => {
  const b = hole ? 0 : 0.005, p = [[r - b, -0.03], [r, -0.3], [r, -0.7], [r - b, -0.97]].map(([x, y]) => new Vector2(x, y * deep));
  return new LatheGeometry(hole ? p : p.reverse(), hole ? 32 : 128).rotateX(Math.PI / 2);
});
/** A roll or a pin that stands on its circle: 1 in radius and in length. */
export const roll = () => once('roll', () => new CylinderGeometry(1, 1, 1, 64).rotateX(Math.PI / 2));
/** Four walls without a lid, `t` thick, from 0 to `d`. */
export const walls = (w: number, h: number, d: number, t: number) => once(`walls ${w} ${h} ${d} ${t}`, () => {
  const x = w / 2, y = h / 2, s = new Shape([[-x, -y], [x, -y], [x, y], [-x, y]].map(([a, b]) => new Vector2(a, b))), hole = new Path([[-x + t, -y + t], [-x + t, y - t], [x - t, y - t], [x - t, -y + t]].map(([a, b]) => new Vector2(a, b)));
  s.holes.push(hole);
  return new ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
});
/** A narrow strip whose print runs from top to bottom, as on the spine of a sleeve or case. */
export const strip = () => once('strip', () => {
  const g = new PlaneGeometry(1, 1), uv = g.attributes.uv as BufferAttribute;
  for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, 1 - v, u); }
  return g;
});
export const plain = (colour: string, opacity = 1) => once(`plain ${colour} ${opacity}`, () => new MeshLambertMaterial({ color: new Color(colour), transparent: opacity < 1, opacity, depthWrite: opacity === 1 }));

const soft = (circle: boolean) => once(`shadow ${circle}`, () => {
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), x = c.getContext('2d')!;
  if (circle) {
    const g = x.createRadialGradient(64, 64, 44, 64, 64, 63);
    g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(0.5, 'rgba(0,0,0,.24)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  } else {
    // Many thin outlines make a soft edge without a filter that some web views lack.
    for (let i = 0; i < 24; i++) { x.fillStyle = `rgba(0,0,0,${0.012 + i * 0.0042})`; x.beginPath(); x.roundRect(4 + i, 4 + i, 120 - 2 * i, 120 - 2 * i, 24 - i * 0.8); x.fill(); }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false });
});
/** A soft shadow behind an object. */
export function shadow(w: number, h: number, circle = false): Mesh {
  const m = new Mesh(flat(), soft(circle));
  m.scale.set(w * (circle ? 1.2 : 1.14), h * (circle ? 1.2 : 1.14), 1);
  m.position.set(0.012, -0.03, -0.03);
  m.renderOrder = -1;
  return m;
}

/** Something printed. It is drawn when first seen, and frees the old print when a new one arrives. */
export class Skin {
  spots: Spot[] = [];
  #make: (() => Sheet) | null = null;
  #texture: Texture | null = null;
  constructor(readonly material: Material & { map?: Texture | null }, private mirrored = false) {}
  /** Says what to print. Nothing is drawn until `ready`. */
  plan(make: () => Sheet) { this.#make = make; }
  ready() { const m = this.#make; this.#make = null; if (m) this.print(m()); }
  print(s: Sheet) {
    const t = texture(s.canvas, this.mirrored);
    this.#texture?.dispose();
    this.#texture = t;
    if ('uniforms' in this.material) (this.material as unknown as { uniforms: { map: { value: Texture } } }).uniforms.map.value = t;
    else { const first = !this.material.map; this.material.map = t; if (first) this.material.needsUpdate = true; }
    this.spots = s.spots;
  }
  dispose() { this.#texture?.dispose(); this.material.dispose(); }
}
export function texture(canvas: HTMLCanvasElement, mirrored = false): CanvasTexture {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  if (mirrored) { t.wrapS = 1000; t.repeat.x = -1; t.offset.x = 1; }
  // Once the graphics card has it, the copy in memory is no longer needed.
  t.onUpdate = () => { canvas.width = canvas.height = 1; };
  return t;
}
export const paper = (side = 0) => new MeshLambertMaterial({ side: side as 0 });
/** What a click on this means. A box has a print per face: 4 is its front, 5 its back. */
export const act = <T extends Object3D>(o: T, name: string, skins: Record<number, Skin> = {}): T => { o.userData = { act: name, skins }; return o; };
export { DoubleSide, Group, Mesh };
