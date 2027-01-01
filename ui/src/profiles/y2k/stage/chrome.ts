// Draws the liquid metal of Y2K Chrome: one see-through picture over the page, which lets every click pass.
// The page says what stands where. Here it is only drawn: 24 times a second while it drifts, 60 while
// something happens, and not at all while nobody can see it. Between two pictures it does no work. It never touches playback.
import {
  ACESFilmicToneMapping, BackSide, BufferAttribute, BufferGeometry, Color, CubeCamera, Euler, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearMipmapLinearFilter,
  Matrix3, Matrix4, Mesh, PerspectiveCamera, Scene, ShaderMaterial, SphereGeometry, Vector2, WebGLCubeRenderTarget, WebGLRenderer,
} from 'three';
import type { Shape } from './forge';
import { PIECE, type Name } from './objects';
import { shape } from './smithy';

/** Where something stands, in pixels from the upper left corner of the window. */
export interface Place {
  x: number; y: number; scale: number;
  /** How far its halves are pulled apart, in its own units. */
  pull?: [number, number];
  /** It turns around its middle while the music plays. */
  turns?: boolean;
}
export interface Spine extends Place {
  /** How long each song is, from 0 to 1. */
  songs: number[];
  /** The song that plays, or -1. */
  now: number;
  /** Whether it begins at the first song, where something else stands above. */
  begins?: boolean;
  /** It ends above this height of the window, or runs on. */
  floor?: number;
}
export interface Actor { name: Name; at: () => Place | Spine | null }
/** What the metal stands in. It reflects these colours, because it cannot reflect the page itself. */
export interface Tone { ground: string; accent: string; light: boolean }

const FOV = 22, TAN = Math.tan((FOV * Math.PI) / 360), MOST = 48, GROW = 0.8, MELT = 0.3;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const VERTEX = `
attribute vec2 more; varying float vOpen, vGlow; varying vec3 vSide, vAt; uniform float uTime, uGrow, uLive; uniform vec2 uPull;
#ifdef SPINE
attribute vec4 piece; uniform float uEnd, uHead;
#endif
`;
// Metal that grows is a thread first and then fills. Metal that leaves becomes a thread again.
const SHAPED = `
vec3 objectNormal = normal; vec3 at = position; vOpen = more.x; vGlow = 0.0;
float far = 0.0;
#ifdef SPINE
  float right = smoothstep(0.8, 1.1, at.x), left = smoothstep(-1.05, -1.4, at.x);
  at.x += right * (at.x - 0.8) * (piece.y - 1.0) + left * (at.x + 1.05) * (piece.z - 1.0);
  objectNormal.x /= mix(1.0, piece.y, right) * mix(1.0, piece.z, left);
  at.y += piece.x;
  float thin = smoothstep(uEnd - 0.4, uEnd + 2.6, at.y) * smoothstep(uHead + 0.2, uHead - 1.9, at.y);
  at.xz *= thin; vGlow = piece.w * smoothstep(0.9, 1.7, at.x);
  far = abs(at.y) * 0.09;
#else
  at.xy += clamp(at.xy, -1.0, 1.0) * uPull;
  far = length(at.xy) * 0.07;
#endif
float g = smoothstep(0.0, 1.0, clamp(uGrow * (1.0 + far) - far, 0.0, 1.0));
float swell = uLive * 0.1 * sin(uTime * 0.9 + at.y * 1.7 + at.x * 1.1);
at -= normalize(objectNormal) * more.y * (1.0 - g * (1.0 + swell));
at.y -= (1.0 - g) * (1.0 - g) * 0.5;
#ifdef SPINE
  float turn = at.y * 0.42 + uTime * 0.22 * uLive;
  at.x += 0.42 * sin(turn); objectNormal.y -= 0.1764 * cos(turn) * objectNormal.x;
#endif
#ifdef SPINE
  // The light falls a little differently on every piece, or they would look stamped.
  objectNormal += vec3(0.34 * sin(at.y * 0.83 + uTime * 0.25 * uLive), 0.16 * sin(at.y * 0.57 + 1.0), 0.0);
#endif
objectNormal = normalize(objectNormal);
`;
const PLACED = `vSide = mat3(modelMatrix) * objectNormal; vec4 w = modelMatrix * vec4(at, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;`;
// Polished metal shows the room and nothing else, so one look into the room is enough for each pixel.
const METAL = `varying float vOpen, vGlow; varying vec3 vSide, vAt; uniform vec3 uAccent; uniform samplerCube uRoom; uniform mat3 uTurn;
void main() {
  vec3 n = normalize(vSide), v = normalize(vAt - cameraPosition);
  float rim = pow(1.0 - clamp(-dot(n, v), 0.0, 1.0), 5.0);
  vec3 c = textureCube(uRoom, uTurn * reflect(v, n)).rgb * mix(vec3(0.888, 0.905, 0.956) * vOpen, vec3(1.0), rim * 0.9) + uAccent * vGlow * 1.3;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // A little dirt, as on a printed poster.
  gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.085;
}`;
const ROOM = `varying vec3 d; uniform vec3 D, M, A, B; uniform float amount, gain;
void main() {
  vec3 n = normalize(d), w = n + 0.2 * sin(n.yzx * 2.6) + 0.05 * sin(n.zxy * 5.3);
  float f = 0.5 + 0.5 * sin((w.y + 0.35 * w.x) * 5.2 + 1.1 + 1.2 * w.z), lit = smoothstep(1.0 - amount - 0.1, 1.0 - amount + 0.1, f);
  vec3 c = mix(D, M, smoothstep(-0.7, 0.9, w.y) * 0.55);
  c = mix(c, vec3(gain), lit * smoothstep(-0.75, 0.25, w.y + 0.3 * w.z));
  c = mix(c, A * 1.8, smoothstep(0.35, 0.95, w.x * 0.8 - w.y * 0.5) * 0.75);
  c = mix(c, B * 1.5, smoothstep(0.45, 1.0, -w.x * 0.85 - w.y * 0.35) * 0.65);
  c += 6.0 * smoothstep(0.93, 0.99, dot(n, normalize(vec3(-0.45, 0.75, 0.5)))) + 4.0 * smoothstep(0.965, 0.99, dot(n, normalize(vec3(0.7, 0.35, 0.62))));
  gl_FragColor = vec4(c, 1.0);
}`;

interface Uniforms { uTime: { value: number }; uGrow: { value: number }; uLive: { value: number }; uEnd: { value: number }; uHead: { value: number }; uAccent: { value: Color }; uRoom: { value: unknown }; uTurn: { value: Matrix3 }; uPull: { value: Vector2 } }
interface Standing { actor: Actor; mesh: Mesh<BufferGeometry, ShaderMaterial> | null; own: Uniforms; grow: number; ready: boolean; leaves: boolean; was: number }

/** What the metal reflects. Kept, so that another record only changes its colours and nothing is compiled again. */
function sky() {
  const scene = new Scene(), material = new ShaderMaterial({ side: BackSide, fragmentShader: ROOM,
    vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    uniforms: { D: { value: null }, M: { value: null }, A: { value: null }, B: { value: null }, amount: { value: 0 }, gain: { value: 1.9 } } });
  const ball = new SphereGeometry(20, 48, 32);
  scene.add(new Mesh(ball, material));
  return { scene, material, ball };
}

/** How long the metal flows on without music, in milliseconds. */
const REST = 6000;

export class Chrome {
  #sky: ReturnType<typeof sky> | null = null;
  #gl: WebGLRenderer; #scene = new Scene(); #camera = new PerspectiveCamera(FOV, 1, 1, 200);
  #all = new Map<string, Standing>(); #rooms = new Map<string, WebGLCubeRenderTarget>(); #room: WebGLCubeRenderTarget | null = null;
  #accent = new Color('#fff'); #view: { value: unknown } = { value: null }; #turn = { value: new Matrix3() }; #way = new Euler(); #wide = new Matrix4(); #time = { value: 0 }; #live = { value: 1 };
  #frame = 0; #later = 0; #flow = 1; #restful = 0; #last = 0; #drawn = 0; #until = 0; #seen = true; #gone = false;
  #w = 1; #h = 1; #scale = Math.min(1.5, devicePixelRatio || 1); #slow = 0;
  /** The fewest pixels for each pixel of the window, on a computer that cannot keep up. */
  static least = 0.6;
  /** For tests and for the measuring of speed. */
  pictures = 0; worst = 0;

  constructor(private canvas: HTMLCanvasElement, private lost: () => void) {
    this.#gl = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    this.#gl.setClearColor(0, 0);
    this.#gl.debug.checkShaderErrors = import.meta.env.DEV;
    this.#gl.toneMapping = ACESFilmicToneMapping;
    canvas.addEventListener('webglcontextlost', this.#lose);
  }
  #lose = (e: Event) => { e.preventDefault(); if (!this.#gone) this.lost(); };

  size(w: number, h: number) {
    if (w < 2 || h < 2) return;
    this.#w = w; this.#h = h;
    this.#gl.setPixelRatio(Math.min(this.#scale, 2200 / Math.max(w, h)));
    this.#gl.setSize(w, h, false);
    this.#camera.aspect = w / h; this.#camera.position.z = h / 200 / TAN; this.#camera.far = this.#camera.position.z + 40;
    this.#camera.updateProjectionMatrix();
    this.wake();
  }
  visible(on: boolean) { this.#seen = on; if (on) this.wake(); else this.#rest(); }
  /** Whether music plays. Without it the metal comes to a stand after a while, and nothing at all is drawn. */
  set playing(on: boolean) { if (on === this.#plays) return; this.#plays = on; this.wake(); }
  #plays = false;
  #rest() { cancelAnimationFrame(this.#frame); clearTimeout(this.#later); this.#frame = this.#later = 0; }
  /** Without life it is drawn once for each change, and stands. */
  set calm(on: boolean) { this.#live.value = on ? 0 : 1; this.wake(); }
  get calm() { return this.#live.value === 0; }

  /** The colours around. A room is painted once for each pair and a few are kept. */
  tone({ ground, accent, light }: Tone) {
    const key = ground + accent + light;
    let room = this.#rooms.get(key);
    this.#rooms.delete(key);
    if (!room) {
      const g = new Color(ground), u = (this.#sky ??= sky()).material.uniforms;
      u.D!.value = new Color(light ? '#030306' : '#020005'); u.M!.value = light ? g.clone().multiplyScalar(0.07) : g.clone().lerp(new Color('#8a90a4'), 0.35);
      u.A!.value = light ? new Color(accent) : g.clone().lerp(new Color('#ffffff'), 0.12); u.B!.value = light ? new Color('#dfe6ff') : new Color(accent).lerp(g, 0.35); u.amount!.value = light ? 0.42 : 0.3;
      room = new WebGLCubeRenderTarget(256, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
      new CubeCamera(0.1, 100, room).update(this.#gl, this.#sky.scene);
    }
    this.#rooms.set(key, room);
    for (const [k, r] of this.#rooms) { if (this.#rooms.size <= 4) break; if (r !== this.#room) { r.dispose(); this.#rooms.delete(k); } }
    this.#room = room; this.#accent.set(accent);
    this.#view.value = room.texture;
    this.wake();
  }

  /** What stands from now on. The rest melts away, and what stays is not touched. */
  cast(actors: Record<string, Actor>) {
    for (const [key, s] of this.#all) if (actors[key]?.name !== s.actor.name) s.leaves = true;
    for (const [key, actor] of Object.entries(actors)) {
      const old = this.#all.get(key);
      if (old && old.actor.name === actor.name) { old.actor = actor; old.leaves = false; continue; }
      if (old) { this.#all.delete(key); this.#all.set(`${key} ${performance.now()}`, old); }
      // The same shape still melts from a moment ago: it turns back instead of being made twice.
      const again = [...this.#all].find(([, s]) => s.leaves && s.actor.name === actor.name);
      if (again) { const [was, s] = again; this.#all.delete(was); s.actor = actor; s.leaves = false; this.#all.set(key, s); if (!s.mesh) this.#fill(s); continue; }
      const s: Standing = { actor, mesh: null, grow: 0, ready: false, leaves: false, was: 0, own: { uPull: { value: new Vector2() }, uTime: this.#time, uLive: this.#live, uGrow: { value: 0 }, uEnd: { value: -999 }, uHead: { value: 999 }, uAccent: { value: this.#accent }, uRoom: this.#view, uTurn: this.#turn } };
      this.#all.set(key, s);
      this.#fill(s);
    }
    this.wake();
  }
  #fill(s: Standing) {
    void shape(s.actor.name).then((made) => { if (this.#gone || s.leaves || s.mesh || ![...this.#all.values()].includes(s)) return; 
      // Its program is made by the driver, on other cores, and the metal grows once it is ready.
      const mesh = (s.mesh = this.#mesh(made, s.actor.name, s.own)), on = () => { if (!this.#gone && s.mesh === mesh) { s.ready = true; this.#scene.add(mesh); this.wake(); } };
      this.#gl.compileAsync(mesh, this.#camera, this.#scene).then(on, on);
    });
  }
  #mesh(made: Shape, name: Name, own: Uniforms) {
    const spine = name === 'spine', g = spine ? new InstancedBufferGeometry() : new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(made.position, 3)); g.setAttribute('normal', new BufferAttribute(made.normal, 3)); g.setAttribute('more', new BufferAttribute(made.more, 2));
    g.setIndex(new BufferAttribute(made.position.length / 3 < 65536 ? Uint16Array.from(made.index) : made.index, 1));
    if (spine) g.setAttribute('piece', new InstancedBufferAttribute(new Float32Array(MOST * 4), 4));
    const m = new ShaderMaterial({ uniforms: own as never, defines: spine ? { SPINE: '' } : {}, vertexShader: `${VERTEX}void main() {${SHAPED}${PLACED}}`, fragmentShader: METAL });
    const mesh = new Mesh(g, m);
    mesh.frustumCulled = false;
    return mesh;
  }

  /** `ms`: for how long something happens, so that it is drawn more often. */
  wake(ms = 250) {
    if (this.#gone) return;
    this.#until = Math.max(this.#until, performance.now() + ms);
    this.#restful = performance.now() + REST;
    if (this.#later) { clearTimeout(this.#later); this.#later = 0; }
    if (!this.#frame && this.#seen) { this.#last = Math.max(this.#last, performance.now() - 50); this.#frame = requestAnimationFrame(this.#tick); }
  }
  #tick = (t: number) => {
    this.#frame = 0;
    const busy = t < this.#until || [...this.#all.values()].some((s) => s.leaves || (s.ready && s.grow < 1)), wait = busy ? 12 : 0, gap = t - this.#drawn;
    if (gap < wait) { this.#frame = requestAnimationFrame(this.#tick); return; }
    const dt = clamp((t - this.#last) / 1000, 0, 0.1);
    this.#last = t; this.#drawn = t;
    const flows = this.#plays || t < this.#restful;
    this.#flow = clamp(this.#flow + (flows ? dt : -dt) / 1.5, 0, 1);
    this.#time.value += dt * this.#live.value * this.#flow;
    for (const [key, s] of this.#all) {
      s.grow = this.calm ? (s.leaves ? 0 : 1) : clamp(s.grow + (s.leaves ? -dt / MELT : s.ready ? dt / GROW : 0), 0, 1);
      if (s.leaves && (s.grow <= 0 || !s.ready)) { this.#drop(s); this.#all.delete(key); continue; }
      s.own.uGrow.value = 1 - (1 - s.grow) ** 2;
      if (s.ready && !s.leaves) this.#put(s, dt, t);
    }
    // The light flows over the metal, which makes it look poured without moving it.
    this.#turn.value.setFromMatrix4(this.#wide.makeRotationFromEuler(this.#way.set(-0.1 * Math.sin(this.#time.value * 0.21), -this.#time.value * 0.05, -0.16 * Math.sin(this.#time.value * 0.16))));
    this.#gl.render(this.#scene, this.#camera);
    this.pictures++;
    if (busy && gap < 400) this.worst = Math.max(this.worst, gap);
    // A computer that cannot keep up gets fewer pixels instead of fewer pictures.
    this.#slow = busy && gap > 40 && gap < 400 ? this.#slow + 1 : Math.max(0, this.#slow - 0.5);
    if (this.#slow > 20 && this.#scale > Chrome.least) { this.#scale = Math.max(Chrome.least, this.#scale * 0.75); this.#slow = 0; this.size(this.#w, this.#h); }
    if (busy) this.#frame ||= requestAnimationFrame(this.#tick);
    // While it only drifts it sleeps until the next picture. Asking on every picture of the screen would keep the whole page awake.
    else if (!this.calm && (flows || this.#flow > 0)) this.#later = window.setTimeout(() => { this.#later = 0; this.#frame ||= requestAnimationFrame(this.#tick); }, document.hasFocus() ? 42 : 120);
  };
  #put(s: Standing, dt: number, t: number) {
    const m = s.mesh!, p = s.actor.at();
    m.visible = !!p;
    if (!p) return;
    m.scale.setScalar(p.scale);
    m.position.set((p.x - this.#w / 2) / 100, (this.#h / 2 - p.y) / 100, 0);
    // What it holds can move by itself. Then it is drawn as often as that, so that it never lags behind.
    const now = p.x + p.y * 3 + p.scale * 997;
    if (Math.abs(now - s.was) > 0.2) { s.was = now; this.#until = Math.max(this.#until, t + 150); }
    s.own.uPull.value.set(p.pull?.[0] ?? 0, p.pull?.[1] ?? 0);
    if (p.turns) m.rotation.z -= dt * 0.16 * this.#live.value;
    if (!('songs' in p)) return;
    // Only the pieces that can be seen. Above the first song the spine goes on, below the last one it ends.
    const step = PIECE * 100 * p.scale, first = Math.max(p.begins ? -2 : -1e6, Math.floor((-160 - p.y) / step)), last = Math.min(p.songs.length + 2, Math.ceil((this.#h + 160 - p.y) / step));
    const a = (m.geometry as InstancedBufferGeometry).getAttribute('piece') as InstancedBufferAttribute;
    let n = 0;
    for (let i = first; i <= last && n < MOST; i++, n++) { const long = p.songs[i] ?? 0.1; a.setXYZW(n, -i * PIECE, 0.5 + long * 1.5, 0.55 + long * 0.95, i === p.now ? 1 : 0); }
    a.needsUpdate = true;
    (m.geometry as InstancedBufferGeometry).instanceCount = n;
    s.own.uHead.value = p.begins ? 2.4 * PIECE : 999;
    s.own.uEnd.value = Math.max(-(p.songs.length + 2) * PIECE, p.floor ? -(p.floor - p.y) / (100 * p.scale) : -1e6);
  }
  #drop(s: Standing) { if (s.mesh) { this.#scene.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh.material.dispose(); s.mesh = null; s.ready = false; } }

  held = () => ({ ...this.#gl.info.memory, calls: this.#gl.info.render.calls, triangles: this.#gl.info.render.triangles, scale: this.#scale, standing: [...this.#all.keys()], running: this.#frame !== 0 || this.#later !== 0, pictures: this.pictures, worst: this.worst });
  dispose() {
    this.#gone = true;
    this.#rest();
    this.canvas.removeEventListener('webglcontextlost', this.#lose);
    for (const s of this.#all.values()) this.#drop(s);
    for (const r of this.#rooms.values()) r.dispose();
    this.#sky?.ball.dispose(); this.#sky?.material.dispose();
    this.#all.clear(); this.#rooms.clear();
    this.#gl.dispose();
    this.#gl.forceContextLoss();
  }
}
