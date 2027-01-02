// The sculptor of this profile. It is given a height for every point of a surface and works out what one lamp at the
// upper left does with it: lit edges, the sides of a letter, its long shadow, the light that gathers in a corner.
// The result is a picture of light and shadow alone, clear where the surface is flat. So it lies on any ground.
// One drawing surface serves every picture. A picture is made once, and again only when something in it has changed.

/** One line of large letters: its words, where it starts, how wide it is, and its base line. */
export interface Line { text: string; x: number; w: number; y: number }
export type Shape =
  /** Letters. `from` and `to`: how high they stand at the left and at the right, from -1 (sunk) to 1 (raised). */
  | { kind: 'words'; lines: Line[]; font: string; size: number; spacing: string; from: number; to: number; tilt?: boolean; /** How far they have come out of the surface, from 0 to 1. */ grow?: number }
  /** Six-sided keys that rise towards the right. */
  | { kind: 'comb'; cell: number; seed: number; /** Where the keys begin, from 0 to 1. */ start: number }
  /** Grown threads, like bone. They leave up to three `holes` free. `at`: where this picture begins on a page that is
   *  larger than it. */
  | { kind: 'bone'; cell: number; seed: number; holes?: Hole[]; at?: number; };
export type Hole = [x: number, y: number, w: number, h: number, r: number];
export interface Room { dark: boolean; /** The light that comes from below, through gaps and from behind what stands. */ glow: string; /** How much of it. */ lit: number; /** A colour for what stands up. */ face?: string }

const VERTEX = `#version 300 es
in vec2 a; out vec2 p; uniform vec2 uSize; void main() { p = vec2(a.x, 1. - a.y) * uSize; gl_Position = vec4(a * 2. - 1., 0., 1.); }`;
const HEIGHT = `#version 300 es
precision highp float;
in vec2 p; out vec4 o;
uniform vec2 uSize; uniform int uKind; uniform sampler2D uMask;
uniform float uDeep, uBlur, uFrom, uTo, uCell, uSeed, uStart; uniform int uTilt, uLines; uniform vec4 uLine[6]; uniform vec4 uHole[3]; uniform float uHoleR[3]; uniform int uHoles; uniform float uAt;
vec2 hash(vec2 q) { q = vec2(dot(q, vec2(127.1, 311.7)), dot(q, vec2(269.5, 183.3))) + uSeed; return fract(sin(q) * 43758.5453); }
float noise(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(hash(i).x, hash(i + vec2(1, 0)).x, f.x), mix(hash(i + vec2(0, 1)).x, hash(i + vec2(1, 1)).x, f.x), f.y); }
float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float hexd(vec2 q) { q = abs(q); return .5 - max(q.x, dot(q, vec2(.5, .8660254))); }
vec2 words() {
  float m = 0., n = 0.;
  for (int i = 0; i < 16; i++) { float r = sqrt((float(i) + .5) / 16.), t = float(i) * 2.39996; m += texture(uMask, (p + vec2(cos(t), sin(t)) * r * uBlur) / uSize).r; n++; }
  m = smoothstep(.3, .7, m / n);
  float level = mix(uFrom, uTo, smoothstep(.04, .96, p.x / uSize.x));
  for (int i = 0; i < uLines; i++) {
    vec4 l = uLine[i];
    if (i < uLines - 1 && p.y > l.w) continue;
    float u = clamp((p.x - l.x) / max(l.y, 1.), 0., 1.);
    if (uTilt == 1) level = mix(uFrom, uTo, smoothstep(.1, .9, (p.y - l.z) / max(l.w - l.z, 1.)));
    break;
  }
  return vec2(m * level * uDeep, m);
}
vec2 comb() {
  vec2 q = p / uCell + uSeed * .01, s = vec2(1., 1.7320508), h = s * .5, a = mod(q, s) - h, b = mod(q - h, s) - h, g = dot(a, a) < dot(b, b) ? a : b, id = q - g;
  vec2 r = hash(floor(id * 2. + .5));
  float across = (id.x * uCell - uSeed * .01 * uCell) / uSize.x, up = 1. - (id.y * uCell - uSeed * .01 * uCell) / uSize.y;
  float here = smoothstep(uStart, 1.02, across + (noise(id * .55) - .5) * .5 - abs(up - .5) * .12), stands = step(r.y * .9, here * 1.7);
  float e = hexd(g) * uCell, m = smoothstep(0., 2.6, e - 1.1);
  float z = stands * (.16 + .84 * r.x * here) * uDeep, gap = stands * (1. - m);
  return vec2(z * m - gap * 5. * here, gap * smoothstep(.35, .8, noise(id * .42 + 9.)) * here);
}
float vein(vec2 q, float thick, out float cross) {
  vec2 n = floor(q), f = fract(q), mg, mr; float md = 8.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), r = g + .08 + .84 * hash(n + g) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
  float d = 8.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(i, j), r = g + .08 + .84 * hash(n + g) - f; if (dot(mr - r, mr - r) > 1e-5) d = smin(d, dot(.5 * (mr + r), normalize(r - mr)), .16); }
  float t = max(d + .035, 0.) / max(thick, .001); cross = sqrt(max(1. - t * t, 0.));
  return cross * thick;
}
vec2 bone() {
  vec2 at = p + vec2(0., uAt), q = at / uCell; q += .34 * vec2(sin(q.y * 1.3 + uSeed), cos(q.x * 1.1 + uSeed * 1.7)) + .12 * vec2(sin(q.y * 3.1), cos(q.x * 2.7 + uSeed));
  float free = 1.;
  for (int i = 0; i < 3; i++) if (i < uHoles) { vec2 d = abs(at - uHole[i].xy) - uHole[i].zw + uHoleR[i]; free *= smoothstep(2., 74., length(max(d, 0.)) + min(max(d.x, d.y), 0.) - uHoleR[i]); }
  float a, b, one = vein(q * mat2(.9, .44, -.44, .9), (.07 + .12 * noise(q * .8)) * (.55 + .45 * free), a), two = vein(q * 1.75 + 4.7, (.06 + .08 * noise(q * 1.3 + 3.)) * (.55 + .45 * free), b);
  float top = a > 0. ? uDeep * (.3 + .7 * a) * (.55 + .45 * noise(q * .7 + 8.)) * smoothstep(0., .5, a) * free : 0., low = uDeep * .46 * b * free;
  return vec2(max(top, low), 0.);
}
void main() { vec2 h = uKind == 0 ? words() : uKind == 1 ? comb() : bone(); o = vec4(h, 0., 1.); }`;
const SHADE = `#version 300 es
precision highp float;
in vec2 p; out vec4 o;
uniform vec2 uSize; uniform sampler2D uHeight; uniform float uTop, uLow, uDark, uLit, uFace, uWords; uniform vec3 uGlow, uFaceC;
float H(vec2 q) { return texture(uHeight, vec2(q.x, uSize.y - q.y) / uSize).r; }
const vec2 LAMP = vec2(-.64, -.768), LEAN = vec2(.3, .4);
void main() {
  // Seen a little from the lower right, so that the sides of what stands can be seen.
  float z = uTop, step_ = (uTop - uLow) / 30.;
  for (int i = 0; i < 31; i++) { if (H(p + LEAN * z) >= z) break; z -= step_; }
  float a = z, b = z + step_;
  for (int i = 0; i < 5; i++) { float m = (a + b) * .5; if (H(p + LEAN * m) >= m) a = m; else b = m; }
  z = a; vec2 q = p + LEAN * z; float h = H(q);
  vec2 g = vec2(H(q + vec2(1.2, 0.)) - H(q - vec2(1.2, 0.)), H(q + vec2(0., 1.2)) - H(q - vec2(0., 1.2))) / 2.4;
  vec3 n = normalize(vec3(-g, 1.)), L = normalize(vec3(LAMP, .95));
  float flat_ = L.z, d = max(dot(n, L), 0.);
  // What stands towards the lamp takes the light away, and what stands on the other side throws some back.
  float dark = 0., back = 0., near = 0., grain = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
  for (int i = 1; i <= 52; i++) {
    float t = pow((float(i) - grain) / 52., 1.35) * (uTop - uLow) * 2.5 + 1.;
    dark = max(dark, (H(q + LAMP * t) - z - t * .62) / (t * .42 + 2.5));
    back += max(H(q - LAMP * t) - z - t * .16, 0.) / (t + 7.);
  }
  for (int i = 0; i < 28; i++) { float r = sqrt((float(i) + .5) / 28.) * (uTop - uLow) * 1.05 + 1., t = float(i) * 2.39996 + grain * 6.2832; near += clamp((H(q + vec2(cos(t), sin(t)) * r) - z) / (r + 2.), 0., 1.2); }
  near /= 28.; back = min(back / 18., 1.); dark = clamp(dark, 0., 1.);
  float light = (.42 + .58 * (d / flat_) * (1. - dark * .74)) * (1. - near * .95);
  float up = max(light - 1., 0.) * 1.25 + back * .9 * (1. - dark), down = clamp(1. - light, 0., 1.);
  vec3 c = vec3(1.); float w = clamp(up * mix(1., .16, uDark), 0., 1.), s = clamp(down * mix(.74, .92, uDark), 0., .94);
  // The floor of a sunk letter lies in the shade, or it could not be read.
  s = clamp(s + uWords * (1. - uDark) * .34 * smoothstep(.05, .7, z / min(uLow, -1.)), 0., .94);
  vec3 shade = mix(vec3(.11, .15, .24), vec3(.01, .012, .02), uDark);
  // First shadow, then light.
  vec3 rgb = shade * s; float al = s;
  rgb = rgb * (1. - w) + c * w; al = al * (1. - w) + w;
  // A colour on the faces, shaded like the rest.
  float face = uFace * smoothstep(0., uTop * .5, z) * texture(uHeight, vec2(q.x, uSize.y - q.y) / uSize).g;
  rgb = mix(rgb, uFaceC * clamp(light, .25, 1.25), face); al = mix(al, 1., face);
  // The light below comes out of the gaps and from behind what stands.
  float seam = uTop > 0. && uFace == 0. ? texture(uHeight, vec2(q.x, uSize.y - q.y) / uSize).g * mix(step(z, 0.), smoothstep(.1, .8, z / min(uLow, -1.)), uWords) : 0.;
  float glow = clamp(uLit * (back * .95 + near * .5 * step(z, uTop * .35) + max(-z / max(-uLow, 1.), 0.) * .5 * step(.5, -uLow)) + seam * .95 * step(.01, uLit), 0., 1.);
  rgb = mix(rgb, uGlow * (1. - .25 * dark), glow); al = al + glow * (1. - al);
  o = vec4(rgb, al);
}`;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];

class Bench {
  canvas = document.createElement('canvas');
  gl: WebGL2RenderingContext; #height: WebGLProgram; #shade: WebGLProgram; #field = null as WebGLTexture | null; #mask: WebGLTexture; #frame: WebGLFramebuffer;
  #w = 0; #h = 0; #ink = document.createElement('canvas'); lost = false; #at = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  constructor() {
    const gl = this.canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    if (!gl || (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float'))) throw new Error('This computer cannot carve.');
    this.gl = gl;
    this.canvas.addEventListener('webglcontextlost', () => { this.lost = true; });
    this.#height = this.#program(HEIGHT); this.#shade = this.#program(SHADE);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.#mask = this.#texture(); this.#frame = gl.createFramebuffer()!;
  }
  #texture() {
    const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  #program(fragment: string) {
    const gl = this.gl, pr = gl.createProgram()!;
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const s = gl.createShader(type)!; gl.shaderSource(s, text); gl.compileShader(s);
      if (import.meta.env.DEV && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(pr, s);
    }
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) ?? 'The tools could not be made.');
    return pr;
  }
  #u(pr: WebGLProgram, name: string) { let all = this.#at.get(pr); if (!all) this.#at.set(pr, (all = new Map())); if (!all.has(name)) all.set(name, this.gl.getUniformLocation(pr, name)); return all.get(name)!; }

  carve(w: number, h: number, scale: number, s: Shape, room: Room) {
    const gl = this.gl, W = Math.round(w * scale), H = Math.round(h * scale);
    if (this.canvas.width < W || this.canvas.height < H) { this.canvas.width = Math.max(W, this.canvas.width); this.canvas.height = Math.max(H, this.canvas.height); }
    if (this.#w !== W || this.#h !== H || !this.#field) {
      if (this.#field) gl.deleteTexture(this.#field);
      this.#field = this.#texture(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, W, H, 0, gl.RG, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.#frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.#field, 0);
      this.#w = W; this.#h = H;
    }
    const a = this.#height, one = (n: string, v: number) => gl.uniform1f(this.#u(a, n), v);
    let deep = 0, low = 0;
    gl.disable(gl.BLEND); gl.useProgram(a); gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(this.#u(a, 'uSize'), w, h);
    gl.uniform1i(this.#u(a, 'uKind'), s.kind === 'words' ? 0 : s.kind === 'comb' ? 1 : 2);
    if (s.kind === 'words') {
      deep = Math.max(0.2, Math.min(30, Math.max(5, s.size * 0.125)) * (s.grow ?? 1)); low = Math.min(s.from, s.to, 0) * deep;
      const k = this.#ink; if (k.width !== W || k.height !== H) { k.width = W; k.height = H; }
      const c = k.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.setTransform(scale, 0, 0, scale, 0, 0);
      c.fillStyle = '#fff'; c.font = s.font; c.letterSpacing = s.spacing; c.textBaseline = 'alphabetic'; c.direction = 'ltr';
      const row = s.lines.length > 1 ? s.lines[1].y - s.lines[0].y : s.size;
      const box: number[] = [];
      for (const l of s.lines.slice(0, 6)) { c.fillText(l.text, l.x, l.y); box.push(l.x, l.w, l.y - s.size * 0.74, l.y + row - s.size * 0.775); }
      gl.bindTexture(gl.TEXTURE_2D, this.#mask); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k);
      gl.uniform4fv(this.#u(a, 'uLine'), box); gl.uniform1i(this.#u(a, 'uLines'), Math.min(6, s.lines.length)); gl.uniform1i(this.#u(a, 'uTilt'), s.tilt ? 1 : 0);
      one('uBlur', Math.min(5, Math.max(1, s.size * 0.019))); one('uFrom', s.from); one('uTo', s.to);
    } else {
      deep = s.kind === 'comb' ? s.cell * 0.34 : s.cell * 0.2; low = s.kind === 'comb' ? -5 : 0;
      gl.bindTexture(gl.TEXTURE_2D, null);
      one('uCell', s.cell); one('uSeed', (s.seed % 89) + 1); if (s.kind === 'comb') one('uStart', s.start);
      if (s.kind === 'bone') {
        const all = (s.holes ?? []).slice(0, 3);
        gl.uniform1i(this.#u(a, 'uHoles'), all.length); one('uAt', s.at ?? 0);
        if (all.length) { gl.uniform4fv(this.#u(a, 'uHole'), all.flatMap(([x, y, w, h]) => [x + w / 2, y + h / 2, w / 2, h / 2])); gl.uniform1fv(this.#u(a, 'uHoleR'), all.map((o) => o[4])); }
      }
    }
    one('uDeep', deep);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#frame); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const b = this.#shade;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(b); gl.bindTexture(gl.TEXTURE_2D, this.#field);
    gl.uniform2f(this.#u(b, 'uSize'), w, h); gl.uniform1f(this.#u(b, 'uTop'), deep * 1.01); gl.uniform1f(this.#u(b, 'uLow'), low * 1.01 - 0.01); gl.uniform1f(this.#u(b, 'uDark'), room.dark ? 1 : 0);
    gl.uniform1f(this.#u(b, 'uLit'), room.lit); gl.uniform1f(this.#u(b, 'uWords'), s.kind === 'words' ? 1 : 0); gl.uniform3f(this.#u(b, 'uGlow'), ...rgb(room.glow)); gl.uniform1f(this.#u(b, 'uFace'), room.face ? 1 : 0); gl.uniform3f(this.#u(b, 'uFaceC'), ...rgb(room.face ?? '#ffffff'));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return { W, H };
  }
}

let bench: Bench | null = null, broken = 0;
/** For the measuring of speed. */
export const made = { pictures: 0 };
/** Draws a surface into `to`. False when this computer cannot, and then the page shows plain words. */
export function carve(to: HTMLCanvasElement, w: number, h: number, shape: Shape, room: Room, most = 1.5): boolean {
  if (w < 2 || h < 2) return true;
  if (broken > 3) return false;
  try {
    if (!bench || bench.lost || bench.gl.isContextLost()) { if (bench) broken++; bench = new Bench(); }
    const scale = Math.min(devicePixelRatio || 1, most, Math.sqrt(2_600_000 / (w * h))), { W, H } = bench.carve(w, h, scale, shape, room);
    if (to.width !== W || to.height !== H) { to.width = W; to.height = H; }
    const c = to.getContext('2d')!; c.clearRect(0, 0, W, H); c.drawImage(bench.canvas, 0, bench.canvas.height - H, W, H, 0, 0, W, H);
    made.pictures++;
    return !bench.gl.isContextLost();
  } catch (e) { console.warn('No relief:', e); broken = 9; return false; }
}
/** Gives the memory back when the profile is left. */
export function clear() { bench?.gl.getExtension('WEBGL_lose_context')?.loseContext(); bench = null; broken = 0; }
