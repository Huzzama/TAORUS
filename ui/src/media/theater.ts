// The place where objects are shown: one camera, two lights, one drawing loop.
// It draws only while something moves, and never touches playback.
import { AmbientLight, DirectionalLight, Group, PerspectiveCamera, Raycaster, Scene, Vector2, WebGLRenderer, type Intersection } from 'three';
import type { Item } from '../../../shared';
import { Cassette } from './objects/cassette';
import { Cd } from './objects/cd';
import { clamp, letGo, Spring, type Content, type Look, type Now, type Pose, type Prop, type Skin } from './objects/common';
import { Vinyl } from './objects/vinyl';
import type { Sheet, Spot } from './paint';
import type { Format } from './release';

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
  #on: { prop: Prop; holder: Group; enter: Spring } | null = null;
  /** The object that is making room for the next. There is never more than one. */
  #off: { prop: Prop; holder: Group; enter: Spring; pose: Pose } | null = null;
  #view = { x: new Spring(0, 40, 12.5), y: new Spring(0, 40, 12.5), d: new Spring(4, 40, 12.5) }; #placed = false;
  #tilt = { x: new Spring(0, 60, 15), y: new Spring(0, 60, 15) };
  #frame = 0; #last = 0; #drawn = 0; #seen = true; #dirty = true;
  #slow = 0; #scale = Math.min(2, devicePixelRatio || 1);
  #size = { w: 1, h: 1 };
  pose: Pose = { out: false, open: false, turned: 0, flipped: 0, extra: false, paper: 'booklet', page: 0 };
  /** What a finger or the mouse is turning right now, and how far in half turns. */
  hold: { what: 'turned' | 'flipped'; by: number } | null = null;
  now: Now = { playing: false, side: 0, at: 0, id: null, line: -1 };
  calm = false;

  constructor(canvas: HTMLCanvasElement, private look: Look, private lost: () => void) {
    this.#gl = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    this.#gl.setClearColor(0, 0);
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
    this.#on = { prop, holder, enter };
    if (settled) { const calm = this.calm; this.calm = true; this.#placed = false; prop.step(0, this.pose, this.now); this.calm = calm; }
    this.wake();
  }
  reprint(content: Content) { this.#on?.prop.reprint(content, this.now); this.wake(); }
  mark(content: Content) { this.#on?.prop.mark(content, this.now); this.wake(); }
  hang(sheet: Sheet) { this.#on?.prop.hang?.(sheet); this.wake(); }
  #drop(o: { prop: Prop; holder: Group } | null) { if (o) { this.#scene.remove(o.holder); o.prop.dispose(); } }

  size(w: number, h: number) {
    if (w < 2 || h < 2) return;
    this.#size = { w, h };
    this.#gl.setPixelRatio(Math.min(this.#scale, 1700 / Math.max(w, h)));
    this.#gl.setSize(w, h, false);
    this.#camera.aspect = w / h;
    this.#camera.updateProjectionMatrix();
    this.wake();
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
    // On fast displays, 60 pictures a second are plenty for something that turns, and half of them while the listener works in another window.
    if (t - this.#drawn < (document.hasFocus() ? 14 : 30)) { this.#frame = requestAnimationFrame(this.#tick); return; }
    const gap = t - this.#drawn, dt = clamp((t - this.#last) / 1000, 0, 0.1);
    this.#drawn = t; this.#last = t;
    if (this.#advance(dt)) this.#frame = requestAnimationFrame(this.#tick);
    this.#gl.render(this.#scene, this.#camera);
    // A computer that cannot keep up gets fewer pixels instead of fewer pictures.
    this.#slow = gap > 40 && gap < 400 ? this.#slow + 1 : Math.max(0, this.#slow - 0.5);
    if (this.#slow > 24 && this.#scale > 0.7) { this.#scale = Math.max(0.7, this.#scale * 0.7); this.#slow = 0; this.size(this.#size.w, this.#size.h); }
  };
  #advance(dt: number): boolean {
    let moving = this.#dirty;
    this.#dirty = false;
    const on = this.#on, off = this.#off, w = (this.#view.d.value * TAN * 2) * this.#camera.aspect;
    if (on) {
      const h = this.hold;
      moving = on.prop.step(dt, h ? { ...this.pose, [h.what]: this.pose[h.what] + h.by } : this.pose, this.now) || moving;
      moving = on.enter.step(dt, this.calm) || moving;
      on.holder.position.x = on.enter.value * (w * 0.5 + 1.3);
      const f = on.prop.frame(this.pose), d = Math.max(f.h / 2 / TAN, f.w / 2 / TAN / this.#camera.aspect) + (this.pose.extra ? 0.6 : 0.14), v = this.#view;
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
    moving = [this.#tilt.x, this.#tilt.y].map((s) => s.step(dt, this.calm)).some(Boolean) || moving;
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
