// The place where objects are shown: one camera, two lights, one drawing loop.
// It draws only while something moves, and never touches playback.
import type { Shot } from './last';
import { AmbientLight, DirectionalLight, Group, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, type Intersection, type Mesh, type Texture } from 'three';
import type { Item } from '../../../shared';
import { Cassette } from './objects/cassette';
import { Cd } from './objects/cd';
import { clamp, letGo, Spring, type Content, type Look, type Now, type Pose, type Prop, type Skin } from './objects/common';
import { Vinyl } from './objects/vinyl';
import type { Sheet, Spot } from './paint';
import type { Format } from './release';

/** Something flat in the view, in pixels from its upper left corner: its middle and its size. */
/** Pixels for one unit of the scene in a view of this size, once the camera has arrived. */
export const scaleFor = (f: { w: number; h: number }, w: number, h: number) => h / 2 / TAN / (Math.max(f.h / 2 / TAN, f.w / 2 / TAN / (w / h)) + 0.14);
export interface Bounds { x: number; y: number; w: number; h: number; round: boolean }
export interface Hit { act: string; play: Item | null }
const FOV = 24, TAN = Math.tan((FOV * Math.PI) / 360);
const MAKE = { vinyl: Vinyl, cd: Cd, cassette: Cassette };

/** The light that every object stands in. */
export function lights() {
  const key = new DirectionalLight('#fff6ea', 1.5), fill = new DirectionalLight('#dfe8ff', 0.5);
  key.position.set(-1.4, 2.2, 3.4); fill.position.set(3, -1, 2.4);
  return [new AmbientLight('#ffffff', 1.75), key, fill];
}

export class Theater {
  #gl: WebGLRenderer; #scene = new Scene(); #camera = new PerspectiveCamera(FOV, 1, 0.4, 40);
  #on: { prop: Prop; holder: Group; enter: Spring; wait: Texture[] | null } | null = null;
  /** The object that is making room for the next. There is never more than one. */
  #off: { prop: Prop; holder: Group; enter: Spring; pose: Pose } | null = null;
  #view = { x: new Spring(0, 40, 12.5), y: new Spring(0, 40, 12.5), d: new Spring(4, 40, 12.5) }; #placed = false;
  #tilt = { x: new Spring(0, 60, 15), y: new Spring(0, 60, 15) };
  /** How long this screen shows one picture, in milliseconds, and since when only the record turns. */
  #beat = 16; #asked = 0; #stirred = 0; #posed: Pose | null = null;
  #frame = 0; #last = 0; #drawn = 0; #seen = true; #dirty = true;
  #slow = 0; #scale = Math.min(2, devicePixelRatio || 1);
  #size = { w: 1, h: 1 };
  pose: Pose = { out: false, open: false, turned: 0, flipped: 0, extra: false, paper: 'booklet', page: 0 };
  /** What a finger or the mouse is turning right now, and how far in half turns. */
  hold: { what: 'turned' | 'flipped'; by: number } | null = null;
  now: Now = { playing: false, side: 0, at: 0, id: null, line: -1 };
  calm = false;

  constructor(canvas: HTMLCanvasElement, private look: Look, private lost: () => void, /** An object can be seen for the first time. */ private ready: () => void = () => {}) {
    this.#gl = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    this.#gl.setClearColor(0, 0);
    // Asking for errors makes the page wait for the graphics driver, which works on other cores.
    this.#gl.debug.checkShaderErrors = import.meta.env.DEV;
    canvas.addEventListener('webglcontextlost', this.#lose);
    this.#scene.add(...lights());
  }
  #lose = (e: Event) => { e.preventDefault(); this.lost(); };

  /** Lets the object leave. */
  clear() {
    if (!this.#on) return;
    this.#drop(this.#off);
    this.#off = { ...this.#on, pose: { ...this.pose } };
    this.#off.enter.target = -1;
    this.#on = null;
    this.wake();
  }
  /** Puts an object on. `settled`: it was already here, so it is simply in its place. */
  show(format: Format, content: Content, settled = false) {
    this.clear();
    const holder = new Group(), prop = new MAKE[format](this.look, content, this.now, () => this.calm), enter = new Spring(this.#off ? 1 : 0, 38, 12);
    enter.target = 0;
    holder.add(prop.root);
    this.#scene.add(holder);
    const on = (this.#on = { prop, holder, enter, wait: null as Texture[] | null });
    this.#prepare(on);
    if (settled) { const calm = this.calm; this.calm = true; this.#placed = false; prop.step(0, this.pose, this.now); this.calm = calm; }
    this.wake();
  }
  /** The driver makes the programs beside the page, and the pictures go to the graphics card one by one.
   *  All of it in the first picture held everything else up. */
  #prepare(on: { holder: Group; wait: Texture[] | null }) {
    const found = new Set<Texture>();
    on.holder.traverse((o) => { for (const m of [(o as Mesh).material ?? []].flat()) for (const v of Object.values(m)) if ((v as Texture | null)?.isTexture && (v as Texture).image) found.add(v as Texture); });
    on.wait = [...found]; on.holder.visible = false;
    let made = false;
    const done = () => { made = true; this.wake(); };
    this.#made = () => made;
    this.#gl.compileAsync(on.holder, this.#camera, this.#scene).then(done, done);
  }
  #made = () => true; #first = false;
  reprint(content: Content) { this.#on?.prop.reprint(content, this.now); this.wake(); }
  mark(content: Content) { this.#on?.prop.mark(content, this.now); this.wake(); }
  hang(sheet: Sheet) { this.#on?.prop.hang?.(sheet); this.wake(); }
  #drop(o: { prop: Prop; holder: Group } | null) { if (o) { this.#scene.remove(o.holder); o.prop.dispose(); } }

  size(w: number, h: number) {
    if (w < 2 || h < 2) return;
    const ratio = Math.min(this.#scale, 1700 / Math.max(w, h));
    if (this.#size.w === w && this.#size.h === h && this.#gl.getPixelRatio() === ratio) return;
    const on = this.#on, before = on && !on.wait ? this.#away(on.prop.frame(this.pose)) : 0;
    this.#size = { w, h };
    this.#gl.setPixelRatio(ratio);
    this.#gl.setSize(w, h, false);
    this.#camera.aspect = w / h;
    this.#camera.updateProjectionMatrix();
    this.wake();
    if (!on || on.wait || !this.#placed) return;
    // A new size empties the picture, and the next one would come a moment after the page is shown. So it is drawn here,
    // and the camera goes along with the size instead of following it.
    const v = this.#view.d, by = this.#away(on.prop.frame(this.pose)) - before;
    v.value += by; v.target += by; this.#camera.position.z += by;
    this.#gl.render(this.#scene, this.#camera);
  }
  /** How far the camera stands from an object so that all of it is seen. */
  #away(f: { w: number; h: number }, aspect = this.#camera.aspect) { return (Math.max(f.h / 2 / TAN, f.w / 2 / TAN / aspect) + (this.pose.extra ? 0.6 : 0.14)) * (this.pose.out || this.pose.extra ? 1 : (this.look.air ?? 1)); }
  /** What is seen now, for the view that comes next. */
  shoot(key: string): Shot | null {
    const on = this.#on, { w, h } = this.#size;
    if (!on || on.wait || this.pose.extra || this.#gl.getContext().isContextLost()) return null;
    this.#gl.render(this.#scene, this.#camera);
    const from = this.#gl.domElement, picture = document.createElement('canvas'), f = on.prop.frame(this.pose);
    picture.width = from.width; picture.height = from.height;
    picture.getContext('2d')?.drawImage(from, 0, 0);
    return { picture, key, w, h, px: h / 2 / TAN / this.#camera.position.z, frame: { w: f.w, h: f.h }, when: performance.now() };
  }
  /** Nothing is drawn while nobody can see it. */
  visible(on: boolean) { this.#seen = on; if (on) this.wake(); else { cancelAnimationFrame(this.#frame); this.#frame = 0; } }
  lean(x: number, y: number) { this.#tilt.y.target = clamp(x, -1, 1) * 0.09; this.#tilt.x.target = clamp(y, -1, 1) * 0.07; this.wake(); }
  wake() {
    this.#dirty = true;
    if (!this.#frame && this.#seen) { this.#last = performance.now(); this.#frame = requestAnimationFrame(this.#tick); }
  }

  #tick = (t: number) => {
    this.#frame = 0;
    const beat = t - this.#asked;
    this.#asked = t;
    if (beat > 3 && beat < 40) this.#beat += (beat - this.#beat) * 0.1;
    if (this.pose !== this.#posed || this.hold) { this.#posed = this.pose; this.#stirred = t; }
    // On fast displays, 60 pictures a second are plenty. While the record only turns, about 40 are, evenly spaced. On a usual display
    // every third would be missing then, so it keeps its 60. And half of them while the listener works in another window.
    if (t - this.#drawn < (!document.hasFocus() ? 30 : this.#beat < 10 && t - this.#stirred > 1600 ? 22 : 14)) { this.#frame = requestAnimationFrame(this.#tick); return; }
    const gap = t - this.#drawn, dt = clamp((t - this.#last) / 1000, 0, 0.1);
    this.#drawn = t; this.#last = t;
    if (this.#advance(dt)) this.#frame = requestAnimationFrame(this.#tick);
    this.#gl.render(this.#scene, this.#camera);
    if (this.#first) { this.#first = false; this.ready(); }
    // A computer that cannot keep up gets fewer pixels instead of fewer pictures.
    this.#slow = gap > 40 && gap < 400 ? this.#slow + 1 : Math.max(0, this.#slow - 0.5);
    if (this.#slow > 24 && this.#scale > 0.7) { this.#scale = Math.max(0.7, this.#scale * 0.7); this.#slow = 0; this.size(this.#size.w, this.#size.h); }
  };
  #advance(dt: number): boolean {
    let moving = this.#dirty;
    this.#dirty = false;
    const on = this.#on, off = this.#off, w = (this.#view.d.value * TAN * 2) * this.#camera.aspect;
    if (on?.wait) {
      const next = on.wait.pop();
      if (next) this.#gl.initTexture(next);
      else if (this.#made()) { on.wait = null; on.holder.visible = true; this.#first = true; }
      moving = true;
    } else if (on) {
      const h = this.hold;
      moving = on.prop.step(dt, h ? { ...this.pose, [h.what]: this.pose[h.what] + h.by } : this.pose, this.now) || moving;
      moving = on.enter.step(dt, this.calm) || moving;
      on.holder.position.x = on.enter.value * (w * 0.5 + 1.3);
      const f = on.prop.frame(this.pose), d = this.#away(f), v = this.#view;
      v.x.target = f.x; v.y.target = f.y; v.d.target = d;
      if (!this.#placed) { v.x.value = f.x; v.y.value = f.y; v.d.value = d; this.#placed = true; }
      moving = [v.x, v.y, v.d].map((s) => s.step(dt, this.calm)).some(Boolean) || moving;
      // A disc can be quicker than the camera. It is never cut off by the edge.
      const [left, right] = this.pose.extra ? [0, 0] : (on.prop.reach?.() ?? [0, 0]), far = (Math.max(right - v.x.value, v.x.value - left) * 1.03) / (TAN * this.#camera.aspect);
      this.#camera.position.set(v.x.value, v.y.value, Math.max(v.d.value, far));
    }
    if (off) {
      off.prop.step(dt, off.pose, { ...this.now, playing: false });
      const going = off.enter.step(dt, this.calm);
      off.holder.position.x = off.enter.value * (w * 0.5 + 1.3);
      if (!going || off.enter.value < -0.98) { this.#drop(off); this.#off = null; }
      moving = true;
    }
    if (this.calm) this.#tilt.x.target = this.#tilt.y.target = 0;
    const leans = [this.#tilt.x, this.#tilt.y].map((s) => s.step(dt, this.calm)).some(Boolean);
    if (leans || off || on?.wait) this.#stirred = performance.now();
    moving = leans || moving;
    if (on) on.holder.rotation.set(this.#tilt.x.value, this.#tilt.y.value, 0);
    return moving;
  }

  /** What lies under a point, given from 0 to 1 across the view. */
  hit(x: number, y: number): Hit | null {
    if (!this.#on) return null;
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), this.#camera);
    const found = ray.intersectObject(this.#on.prop.root, true).find((h: Intersection) => { for (let o = h.object as typeof h.object | null; o; o = o.parent) if (!o.visible) return false; return !!h.object.userData.act; });
    if (!found) return null;
    const { act, skins, spots } = found.object.userData as { act: string; skins?: Record<number, Skin>; spots?: Spot[] }, uv = found.uv;
    const list = spots ?? skins?.[found.face?.materialIndex ?? 0]?.spots ?? [];
    const spot = uv && list.find((s) => uv.x >= s.x && uv.x <= s.x + s.w && 1 - uv.y >= s.y && 1 - uv.y <= s.y + s.h);
    return { act, play: spot ? spot.play : null };
  }
  /** Where the record, disc or cassette is, or its cover while it is inside. Null while something made of paper or the list inside is read.
   *  For a profile that puts something of its own around it. */
  bounds(): Bounds | null {
    const on = this.#on;
    if (!on || on.wait || this.pose.extra) return null;
    const c = on.prop.core(), out = c.out > 0.8 && this.pose.out, at = new Vector3(), f = this.pose.open ? on.prop.frame(this.pose) : c.cover;
    if (out && this.pose.open) return null;
    if (out) c.of.getWorldPosition(at); else at.set(f.x + on.holder.position.x, f.y, 0);
    const px = this.#size.h / 2 / TAN / (this.#camera.position.z - at.z);
    return { x: this.#size.w / 2 + (at.x - this.#camera.position.x) * px, y: this.#size.h / 2 - (at.y - this.#camera.position.y) * px, w: (out ? c.w * 2 : f.w) * px, h: (out ? c.h * 2 : f.h) * px, round: out && c.round };
  }
  /** Numbers for tests: what the graphics card holds. */
  held = () => ({ ...this.#gl.info.memory, programs: this.#gl.info.programs?.length ?? 0, calls: this.#gl.info.render.calls, triangles: this.#gl.info.render.triangles, scale: this.#scale, running: this.#frame !== 0 });
  /** Which interface and which graphics card draw this. */
  about(): { api: string; card: string } {
    const gl = this.#gl.getContext(), more = gl.getExtension('WEBGL_debug_renderer_info');
    return { api: String(gl.getParameter(gl.VERSION)).slice(0, 60), card: String(gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 120) };
  }
  dispose() {
    cancelAnimationFrame(this.#frame);
    this.#gl.domElement.removeEventListener('webglcontextlost', this.#lose);
    this.#drop(this.#on); this.#drop(this.#off);
    this.#on = this.#off = null;
    letGo();
    this.#gl.dispose();
    this.#gl.forceContextLoss();
  }
}
