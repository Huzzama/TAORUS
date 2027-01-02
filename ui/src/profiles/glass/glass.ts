// The glass of this profile: one see-through picture over the page, which lets every click pass.
// A glass body is a rounded box, and bodies that come close melt into each other. What lies behind is bent through them.
// A page cannot be read back from the window, so `mirror.ts` draws its large words and pictures a second time, and the
// glass shows those. The words on the page themselves stay real words.
// Nothing is drawn while nothing moves.

export interface Body {
  /** Middle, half width and half height of the box before its corners are rounded, in pixels of the window. A drop has 0 and 0. */
  x: number; y: number; w: number; h: number; r: number;
  /** How far the rounded rim reaches in. Without it the whole radius, like a drop. */
  deep?: number;
  /** How far it melts into others. */
  melt?: number;
  /** A pane is clear in its middle, so the real page is seen there. Without it the body is a lens. */
  pane?: boolean;
  /** How far the page behind it is scrolled, so that it rides along and does not swim after it. */
  ride?: number;
  /** It drifts a little while music plays. */
  drift?: number;
  /** It stands exactly here now. Nothing is softened. */
  exact?: boolean;
  /** How quickly it comes. 1 is usual. */
  quick?: number;
}
export type Cast = Record<string, () => Body[] | null>;
/** A body as it is drawn now. */
interface Seen { x: number; y: number; w: number; h: number; r: number; deep: number; melt: number; lens: number; cos: number; sin: number; layer: number }
type Box = [number, number, number, number];
interface Part { at: number[]; speed: number[]; to: number[]; body: Body; layer: number; leaves: boolean }

/** From the back to the front. Only what stands in the same layer melts together, or a pane would swallow what lies in its clear middle. */
const LAYERS = [['slab', 'mol'], ['plays'], ['focus'], ['sung'], ['place'], ['dock'], ['opening']];
const MOST = 20, FAR = 34, clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const VERTEX = `#version 300 es
in vec2 a; uniform vec4 uRect; uniform vec2 uSize; out vec2 p;
void main() { p = mix(uRect.xy, uRect.zw, a); gl_Position = vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0., 1.); }`;
const GLASS = `#version 300 es
precision highp float;
in vec2 p; out vec4 o;
uniform int uMany; uniform vec4 uBox[${MOST}], uMore[${MOST}]; uniform vec2 uTurn[${MOST}]; uniform vec2 uSize; uniform sampler2D uPage; uniform float uDark, uPearl;
// Distance to the body, how deep its rim is, and how much of a lens it is.
vec3 body(vec2 q) {
  vec3 m = vec3(1e4, 20., 0.);
  for (int i = 0; i < uMany; i++) {
    vec2 v = q - uBox[i].xy; v = vec2(dot(v, uTurn[i]), dot(v, vec2(-uTurn[i].y, uTurn[i].x)));
    vec2 b = abs(v) - uBox[i].zw; float d = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - uMore[i].x, k = max(uMore[i].z, .001);
    float s = clamp(.5 + .5 * (m.x - d) / k, 0., 1.), e = max(k - abs(m.x - d), 0.) / k;
    m = vec3(min(m.x, d) - e * e * k * .25, mix(m.yz, uMore[i].yw, s));
  }
  return m;
}
vec3 room(vec3 r) {
  // A studio: a large lamp above, a strip at the side, and dark walls between them.
  float a = r.y * -1.05 + r.x * -.45, lamp = smoothstep(.34, .44, a) * smoothstep(.98, .86, a), strip = smoothstep(.5, .56, r.x * .9 + r.y * .55) * smoothstep(.86, .8, r.x * .9 + r.y * .55);
  return vec3(mix(.05, .32, smoothstep(-.6, .7, a))) + lamp * 1.15 + strip * .8;
}
void main() {
  vec3 m = body(p); float d = m.x;
  if (d > .75) {
    // It throws a soft shadow.
    float s = body(p - vec2(0., 9.)).x; o = vec4(0., 0., 0., mix(.17, .3, uDark) * pow(clamp(1. - s / ${FAR - 10}., 0., 1.), 2.) * smoothstep(.75, 1.5, d)); return;
  }
  float deep = max(m.y, 1.), lens = m.z;
  vec2 g = vec2(body(p + vec2(1., 0.)).x - d, body(p + vec2(0., 1.)).x - d); g /= max(length(g), .35);
  float u = 1. - clamp(-d / deep, 0., 1.), q = sqrt(max(1. - u * u, 0.)), slope = u / max(q, .14);
  vec3 n = normalize(vec3(g * slope, 1.)); float side = 1. - n.z;
  vec3 c = vec3(0.), sum = vec3(0.);
  for (int i = 0; i < 7; i++) {
    float t = float(i) / 6.; vec3 r = refract(vec3(0., 0., -1.), n, 1. / (1.36 + .1 * t));
    vec2 at = p + r.xy / max(-r.z, .25) * deep * (q + .75) * 1.15;
    vec3 w = vec3(smoothstep(.62, 0., t), 1. - abs(t - .5) * 2., smoothstep(.38, 1., t));
    // At the edge of the window it looks back inside, so there is always something to see.
    at = abs(at); at = uSize - abs(uSize - at);
    c += texture(uPage, at / uSize).rgb * w; sum += w;
  }
  c /= sum;
  vec3 lit = room(reflect(vec3(0., 0., -1.), n));
  float fresnel = .03 + .97 * pow(side, 2.4);
  c *= 1. - .5 * smoothstep(.3, .75, side) * (1. - lit.g * .6);
  c = mix(c, lit, clamp(fresnel * .95, 0., 1.));
  // The thin colours that bent glass has at its rim.
  vec3 film = .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + side * 2.1 + dot(p, vec2(.0011, .0017))));
  c = mix(c, c * .55 + film * .62, uPearl * smoothstep(.1, .5, side) * smoothstep(.98, .6, side));
  float spark = pow(max(dot(n, normalize(vec3(-.46, -.58, .67))), 0.), 130.) + .45 * pow(max(dot(n, normalize(vec3(.5, .62, .6))), 0.), 90.);
  c += spark * .95; c += .05 * lens * (1. - u) * (1. - uDark);
  float a = mix(smoothstep(.015, .2, side), 1., lens), edge = clamp(.5 - d, 0., 1.);
  a = max(a, clamp(spark, 0., 1.)) * edge;
  o = vec4(clamp(c, 0., 1.) * a, a);
}`;
// A liquid in the colours of a cover. It is made once for each record and then it is an ordinary picture.
const FLUID = `#version 300 es
precision highp float;
in vec2 p; out vec4 o; uniform vec3 uDeep, uMid, uLight; uniform float uSeed; uniform vec2 uSize;
float wave(vec2 q) {
  q = q * 1.25 + uSeed; q = mat2(.83, .56, -.56, .83) * q; q.y *= .55;
  for (int i = 1; i < 6; i++) { float f = float(i); q += vec2(.62 / f * sin(f * 1.55 * q.y + uSeed * f + .6), .5 / f * cos(f * 1.35 * q.x + 1.7 * f)); }
  return q.x * 1.7 + q.y * .5;
}
void main() {
  vec2 q = p / uSize.y; float e = .004, w = wave(q); vec2 g = vec2(wave(q + vec2(e, 0.)) - w, wave(q + vec2(0., e)) - w) / e;
  float f = .5 + .5 * sin(w * 2.1); vec3 n = normalize(vec3(-g * .62 * cos(w * 2.1), 1.));
  float top = dot(n, normalize(vec3(-.5, -.7, .5))), back = dot(n, normalize(vec3(.75, .35, .5)));
  vec3 c = mix(uDeep, uMid, smoothstep(.04, .72, f)); c = mix(c, uLight, smoothstep(.5, 1., f) * .55);
  c = mix(c, uLight, pow(max(top, 0.), 3.) * .62); c = mix(c, uDeep * .7, pow(max(back, 0.), 4.) * .6);
  c += pow(max(top, 0.), 26.) * .75;
  o = vec4(clamp(c, 0., 1.), 1.);
}`;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export class Glass {
  #gl: WebGL2RenderingContext; #glass: WebGLProgram; #fluid: WebGLProgram; #page: WebGLTexture;
  #parts = new Map<string, Part>(); #cast: Cast = {};
  #w = 1; #h = 1; #scale = 1; #frame = 0; #later = 0; #last = 0; #until = 0; #seen = true; #stale = true; #gone = false; #time = 0;
  dark = 0; pearl = 0.5; calm = false;
  #plays = false;
  /** For the measuring of speed. */
  pictures = 0;

  /** `mirror` draws the page a second time. It is only asked when the page has changed. */
  constructor(private canvas: HTMLCanvasElement, private mirror: (w: number, h: number) => HTMLCanvasElement, private lost: () => void) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('This computer cannot draw it.');
    this.#gl = gl;
    this.#glass = this.#program(GLASS); this.#fluid = this.#program(FLUID);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.#page = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.#page);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    canvas.addEventListener('webglcontextlost', this.#lose);
  }
  #lose = (e: Event) => { e.preventDefault(); if (!this.#gone) this.lost(); };
  #program(fragment: string) {
    const gl = this.#gl, pr = gl.createProgram()!;
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const s = gl.createShader(type)!; gl.shaderSource(s, text); gl.compileShader(s);
      if (import.meta.env.DEV && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(pr, s);
    }
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) ?? 'The glass could not be made.');
    return pr;
  }
  #at = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  #u(pr: WebGLProgram, name: string) { let all = this.#at.get(pr); if (!all) this.#at.set(pr, (all = new Map())); if (!all.has(name)) all.set(name, this.#gl.getUniformLocation(pr, name)); return all.get(name)!; }

  size(w: number, h: number) {
    if (w < 2 || h < 2) return;
    this.#w = w; this.#h = h; this.#scale = Math.min(devicePixelRatio || 1, 1.5, 2560 / Math.max(w, h));
    this.canvas.width = Math.round(w * this.#scale); this.canvas.height = Math.round(h * this.#scale);
    this.soil();
  }
  cast(c: Cast) { this.#cast = c; this.wake(200); }
  set playing(on: boolean) { if (on !== this.#plays) { this.#plays = on; this.wake(200); } }
  visible(on: boolean) { this.#seen = on; if (on) this.wake(200); else this.#rest(); }
  /** The page looks different now, and may go on changing for this long. Meanwhile it is looked at ten times a second. */
  soil(ms = 120) { this.#stale = true; this.#changes = Math.max(this.#changes, performance.now() + ms); this.wake(ms + 120); }
  #changes = 0; #looked = 0;
  /** Something may have moved. Looks again for at least this long. */
  wake(ms = 120) {
    this.#until = Math.max(this.#until, performance.now() + ms);
    if (!this.#seen || this.#gone) return;
    clearTimeout(this.#later); this.#later = 0;
    if (!this.#frame) this.#frame = requestAnimationFrame(this.#tick);
  }
  #rest() { cancelAnimationFrame(this.#frame); clearTimeout(this.#later); this.#frame = this.#later = 0; }

  #tick = (now: number) => {
    this.#frame = 0;
    const dt = clamp((now - this.#last) / 1000, 0.001, 0.034); this.#last = now;
    if (this.#plays && !this.calm) this.#time += dt;
    const { moves, drifts } = this.#step(dt);
    if (now - this.#looked > 100 && this.#looked < this.#changes) this.#stale = true;
    if (this.#stale) this.#looked = now;
    this.#draw();
    if (moves || now < this.#until) this.#frame = requestAnimationFrame(this.#tick);
    // What only drifts needs no more than 30 pictures a second.
    else if (drifts && this.#plays && !this.calm) this.#later = window.setTimeout(() => { this.#later = 0; this.#frame ||= requestAnimationFrame(this.#tick); }, 20);
  };
  #step(dt: number) {
    const here = new Set<string>();
    let moves = false, drifts = false;
    for (const [name, at] of Object.entries(this.#cast)) at()?.forEach((b, i) => {
      const key = name + i, ride = b.ride ?? 0, to = [b.x, b.y + ride, b.w, b.h, b.r, b.deep ?? b.r, 1];
      here.add(key);
      let p = this.#parts.get(key);
      // A new one grows where it belongs.
      if (!p) { p = { at: [...to.slice(0, 6), this.calm || b.exact ? 1 : 0], speed: [0, 0, 0, 0, 0, 0, 0], to, body: b, layer: Math.max(0, LAYERS.findIndex((l) => l.includes(name))), leaves: false }; this.#parts.set(key, p); }
      p.to = to; p.body = b; p.leaves = false;
      if (b.drift) drifts = true;
    });
    for (const [key, p] of this.#parts) {
      if (!here.has(key)) { p.leaves = true; p.to = [...p.to.slice(0, 6), 0]; }
      if (this.calm || p.body.exact) { p.at = [...p.to]; p.speed.fill(0); }
      else {
        const k = 190 * (p.body.quick ?? 1) ** 2, c = 1.55 * Math.sqrt(k);
        // In small steps, so that a slow computer does not throw it about.
        for (let s = 0; s < 3; s++) for (let i = 0; i < 7; i++) { p.speed[i] += ((p.to[i] - p.at[i]) * k - p.speed[i] * c) * (dt / 3); p.at[i] += p.speed[i] * (dt / 3); }
        if (p.at.some((v, i) => Math.abs(p.to[i] - v) > (i === 6 ? 0.004 : 0.12) || Math.abs(p.speed[i]) > (i === 6 ? 0.02 : 1.5))) moves = true; else p.at = [...p.to];
      }
      if (p.leaves && p.at[6] < 0.02) this.#parts.delete(key);
    }
    return { moves, drifts };
  }
  #draw() {
    const gl = this.#gl, pr = this.#glass, all: Seen[] = [];
    let n = 0;
    for (const p of this.#parts.values()) {
      const grown = clamp(p.at[6], 0, 1.2), d = this.calm ? 0 : (p.body.drift ?? 0), t = this.#time, i = n++;
      let w = p.at[2] * grown, r = Math.max(0, p.at[4] * grown), cos = 1, sin = 0;
      const x = p.at[0] + d * Math.sin(t * 0.42 + i * 1.9), y = p.at[1] - (p.body.ride ?? 0) + d * Math.cos(t * 0.35 + i * 2.7), h = p.at[3] * grown, v = Math.hypot(p.speed[0], p.speed[1]);
      // A drop that travels becomes long.
      if (!p.body.w && !p.body.h && v > 60) { w = Math.min(r * 0.7, (v - 60) * 0.02); r *= Math.sqrt(r / (r + w)); cos = p.speed[0] / v; sin = p.speed[1] / v; }
      const reach = Math.hypot(w, h) + r;
      if (r < 0.5 || x + reach < -FAR || y + reach < -FAR || x - reach > this.#w + FAR || y - reach > this.#h + FAR) continue;
      all.push({ x, y, w, h, r, deep: Math.max(1, Math.min(p.at[5] * grown, r + Math.min(w, h))), melt: p.body.melt ?? 0, lens: p.body.pane ? 0 : 1, cos, sin, layer: p.layer });
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    this.pictures++;
    if (!all.length) return;
    gl.useProgram(pr); gl.enable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, this.#page);
    if (this.#stale) { this.#stale = false; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.mirror(this.#w, this.#h)); }
    gl.uniform2f(this.#u(pr, 'uSize'), this.#w, this.#h); gl.uniform1f(this.#u(pr, 'uDark'), this.dark); gl.uniform1f(this.#u(pr, 'uPearl'), this.pearl);
    // Bodies that may melt into each other are drawn together, and every other group on its own.
    const box = (b: Seen, more: number): Box => { const w = Math.abs(b.w * b.cos) + Math.abs(b.h * b.sin) + b.r + more, h = Math.abs(b.w * b.sin) + Math.abs(b.h * b.cos) + b.r + more; return [b.x - w, b.y - h, b.x + w, b.y + h]; };
    const groups: { box: Box; all: Seen[] }[] = [];
    for (const b of all) {
      const one = { box: box(b, b.melt / 2), all: [b] };
      for (let k = groups.length - 1; k >= 0; k--) {
        const g = groups[k];
        if (g.all[0].layer !== b.layer || g.box[0] > one.box[2] || g.box[2] < one.box[0] || g.box[1] > one.box[3] || g.box[3] < one.box[1] || g.all.length + one.all.length > MOST) continue;
        one.box = [Math.min(g.box[0], one.box[0]), Math.min(g.box[1], one.box[1]), Math.max(g.box[2], one.box[2]), Math.max(g.box[3], one.box[3])];
        one.all = [...g.all, ...one.all]; groups.splice(k, 1); k = groups.length;
      }
      groups.push(one);
    }
    groups.sort((a, b) => a.all[0].layer - b.all[0].layer);
    for (const { box: [x0, y0, x1, y1], all: near } of groups) {
      gl.uniform1i(this.#u(pr, 'uMany'), near.length);
      gl.uniform4fv(this.#u(pr, 'uBox'), near.flatMap((o) => [o.x, o.y, o.w, o.h])); gl.uniform4fv(this.#u(pr, 'uMore'), near.flatMap((o) => [o.r, o.deep, o.melt, o.lens])); gl.uniform2fv(this.#u(pr, 'uTurn'), near.flatMap((o) => [o.cos, o.sin]));
      gl.uniform4f(this.#u(pr, 'uRect'), Math.max(0, x0 - FAR), Math.max(0, y0 - FAR), Math.min(this.#w, x1 + FAR), Math.min(this.#h, y1 + FAR));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
  /** A still picture of liquid in these colours. */
  pour([deep, mid, light]: [string, string, string], seed: number, w: number, h: number): ImageData {
    const gl = this.#gl, pr = this.#fluid, t = gl.createTexture(), f = gl.createFramebuffer(), out = new ImageData(w, h);
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.useProgram(pr);
    gl.uniform2f(this.#u(pr, 'uSize'), w, h); gl.uniform4f(this.#u(pr, 'uRect'), 0, 0, w, h); gl.uniform1f(this.#u(pr, 'uSeed'), (seed % 97) * 0.37);
    gl.uniform3fv(this.#u(pr, 'uDeep'), rgb(deep)); gl.uniform3fv(this.#u(pr, 'uMid'), rgb(mid)); gl.uniform3fv(this.#u(pr, 'uLight'), rgb(light));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(out.data.buffer));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t);
    return out;
  }
  dispose() {
    this.#gone = true; this.#rest(); this.canvas.removeEventListener('webglcontextlost', this.#lose);
    this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
