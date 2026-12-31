// Light on grooves. Vinyl and CDs get their look from thousands of fine rings,
// which reflect light in streaks from the middle outwards. Drawing the rings
// would flicker, so the light is calculated instead.
import { Color, ShaderMaterial, type Texture } from 'three';

const VERTEX = /* glsl */ `
  varying vec2 at; varying vec3 view; varying vec3 across; varying vec3 facing;
  void main() {
    at = position.xy;
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    view = p.xyz;
    // On a flat disc the direction outwards is the position itself.
    across = (modelViewMatrix * vec4(position.xy, 0.0, 0.0)).xyz;
    facing = (modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz;
    gl_Position = projectionMatrix * p;
  }`;
const LIGHT = /* glsl */ `
  uniform sampler2D map;
  varying vec2 at; varying vec3 view; varying vec3 across; varying vec3 facing;
  const vec3 KEY = vec3(-0.42, 0.72, 0.55); const vec3 FILL = vec3(0.75, -0.35, 0.56);
  float hash(float n) { return fract(sin(n * 91.17) * 47453.5); }
  float rings(float r, float n) { float i = floor(r * n); return mix(hash(i), hash(i + 1.0), smoothstep(0.0, 1.0, fract(r * n))); }
  // Brightness of a groove that runs along t (Kajiya and Kay's formula for hair).
  float streak(vec3 l, vec3 v, vec3 t, float power) { float d = dot(t, normalize(l + v)); return pow(max(0.0, 1.0 - d * d), power); }
`;

export interface VinylUniforms {
  /** The pigment, as `pressing.ts` paints it. Its alpha says how much there is: 0.5 is clear vinyl, 1 lets no light through. */
  map: { value: Texture | null };
  /** 0 for a black record, which needs no map. */
  coloured: { value: number };
  /** 1 for a picture under a clear layer. */
  printed: { value: number };
  /** 1 when there are flakes in the vinyl, and their three colours. */
  flakes: { value: number }; flake: { value: Color[] };
  /** Makes the flakes of one album lie elsewhere than those of the next. */
  seed: { value: number };
}
export const vinylUniforms = (): VinylUniforms => ({ map: { value: null }, coloured: { value: 0 }, printed: { value: 0 }, flakes: { value: 0 }, flake: { value: [new Color(), new Color(), new Color()] }, seed: { value: 0 } });
export interface VinylMaterial extends ShaderMaterial { uniforms: VinylUniforms & { gaps: { value: number[] } } & ShaderMaterial['uniforms'] }
export const GAPS = 24;

const INSIDE = /* glsl */ `
  varying vec3 eye; varying vec3 sun; varying vec3 lamp;
`;
const VINYL_VERTEX = INSIDE + VERTEX.replace(/\}\s*$/, /* glsl */ `
    // The same directions as the record itself sees them, for what lies inside it and turns with it.
    mat3 m = transpose(mat3(modelViewMatrix));
    eye = m * -p.xyz; sun = m * normalize(vec3(-0.42, 0.72, 0.55)); lamp = m * normalize(vec3(0.75, -0.35, 0.56));
  }`);

/** One face of a record. Both faces and the edge share their uniforms, and differ only in where the songs begin. */
export function vinylMaterial(shared: VinylUniforms): VinylMaterial {
  return new ShaderMaterial({
    transparent: true,
    uniforms: { ...shared, gaps: { value: new Array(GAPS).fill(-1) } } as never,
    vertexShader: VINYL_VERTEX,
    fragmentShader: LIGHT + INSIDE + /* glsl */ `
      uniform float coloured; uniform float printed; uniform float flakes; uniform vec3 flake[3]; uniform float seed; uniform float gaps[${GAPS}];
      vec4 hash4(vec2 p) {
        vec4 q = fract(vec4(p.xyxy + seed) * vec4(0.1031, 0.1030, 0.0973, 0.1099));
        q += dot(q, q.wzxy + 33.33);
        return fract((q.xxyz + q.yzzw) * q.zywx);
      }
      vec4 pigment(vec2 p) { return texture2D(map, p * 0.5 + 0.5); }
      // One layer of flakes: a few in every hundred cells of a grid that nobody sees, each with its own place, size, shape, colour and tilt.
      void scatter(inout vec3 c, vec2 p, float cells, float amount, float depth, vec3 e, vec3 s, vec3 l, vec3 ground) {
        p -= e.xy / max(e.z, 0.35) * depth; float way = cells * 0.7; p = mat2(cos(way), -sin(way), sin(way), cos(way)) * p * cells;
        vec2 cell = floor(p); float soft = fwidth(p.x) + fwidth(p.y);
        vec4 a = hash4(cell + cells), b = hash4(cell + cells + 71.7);
        if (a.x > amount) return;
        float size = mix(0.13, 0.45, b.x * b.x), turn = b.y * 6.283;
        vec2 q = p - cell - mix(vec2(size), vec2(1.0 - size), a.yz); q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q; q.y *= 1.0 + b.z;
        // Cut from foil, so they have corners.
        float edge = max(abs(q.x) * 0.866 + abs(q.y) * 0.5, abs(q.y)), here = 1.0 - smoothstep(size - soft * 0.6, size + soft * 0.6, edge);
        here *= min(1.0, size * 1.6 / max(soft, 0.001));
        vec3 tilt = normalize(vec3((b.zw - 0.5) * 1.05, 1.0));
        float hit = pow(max(0.0, dot(tilt, normalize(s + e))), 90.0) * 1.7 + pow(max(0.0, dot(tilt, normalize(l + e))), 60.0) * 0.55;
        vec3 foil = a.w < 0.5 ? flake[0] : a.w < 0.82 ? flake[1] : flake[2];
        c = mix(c, mix(foil, ground, depth * 9.0) * (0.34 + 0.3 * b.w + hit), here * mix(0.6, 1.0, min(1.0, hit)));
      }
      void main() {
        float r = length(at);
        vec3 n = normalize(facing), v = normalize(-view), a = normalize(across), t = normalize(cross(n, a)), e = normalize(eye);
        // Outer edge, grooves, and the smooth ring around the label.
        float groove = smoothstep(0.985, 0.965, r) * smoothstep(0.385, 0.4, r);
        for (int i = 0; i < ${GAPS}; i++) if (gaps[i] > 0.0) groove *= 1.0 - 0.75 * smoothstep(0.0045, 0.0015, abs(r - mix(0.955, 0.415, gaps[i])));
        float loud = rings(r, 38.0), fine = 0.72 + 0.28 * rings(r, 170.0) - 0.16 * loud;
        float key = streak(normalize(KEY), v, t, 46.0), wide = streak(normalize(KEY), v, t, 9.0), fill = streak(normalize(FILL), v, t, 30.0);
        vec3 light = vec3(1.0, 0.97, 0.92) * key * 0.42 + vec3(0.8, 0.88, 1.0) * fill * 0.16 + wide * 0.07;
        float gloss = pow(max(0.0, dot(reflect(-normalize(KEY), n), v)), 14.0);
        vec3 base = vec3(0.016, 0.016, 0.018); float body = 1.0;
        if (coloured > 0.5) {
          vec4 top = pigment(at);
          float thick = clamp(top.a * 2.0 - 1.0, 0.0, 1.0);
          if (thick < 0.98) {
            // Clear vinyl has a second layer that lies deeper. It shifts as the record tilts.
            vec4 deep = pigment(at * 0.985 - e.xy / max(e.z, 0.35) * 0.03);
            float below = clamp(deep.a * 2.0 - 1.0, 0.0, 1.0);
            top.rgb = mix(top.rgb, deep.rgb * 0.86, (1.0 - thick) * below * 0.6);
            // The longer the way through, the less light arrives: at a slant, at the edge, and around the label.
            float way = (0.42 + 0.3 * smoothstep(0.62, 0.95, r) + 0.75 * smoothstep(0.93, 1.0, r) + 0.55 * smoothstep(0.45, 0.34, r) + 0.16 * loud * groove) / max(0.3, abs(dot(n, v)));
            // Light that went through gathers on the far side, in a crescent that stays where it is while the record turns.
            float pool = smoothstep(0.35, 1.0, dot(normalize(at + 1e-4), normalize(-sun.xy))) * smoothstep(0.42, 0.72, r) * smoothstep(0.97, 0.8, r);
            body = mix(1.0 - exp(-1.55 * way * (1.0 - 0.45 * pool)), 1.0, max(thick, below * 0.45));
            // Each colour of light is swallowed at its own rate, so more vinyl is deeper and not greyer.
            top.rgb = pow(top.rgb, vec3(mix(1.05 + 0.4 * way, 1.0, thick))) * mix(1.3 + 0.35 * pool - 0.3 * min(way, 1.6), 1.0, thick);
          }
          base = pow(top.rgb, vec3(1.08)) * mix(0.82, 0.92, printed);
          if (flakes > 0.5) {
            vec3 s = normalize(sun), l = normalize(lamp);
            scatter(base, at + 0.013, 70.0, 0.62, 0.05, e, s, l, base);
            scatter(base, at, 42.0, 0.55, 0.024, e, s, l, base);
            scatter(base, at - 0.021, 21.0, 0.3, 0.0, e, s, l, base);
          }
          // Between the grooves lies shadow, which is what a bright record shows of them.
          base *= 1.0 - groove * mix(0.15, 0.06, printed) * (0.45 * loud + 0.55 * rings(r, 96.0));
          light *= mix(1.0, 0.7, printed);
        }
        light = light * fine * groove + (1.0 - groove) * (0.018 + gloss * 0.12) + smoothstep(0.988, 0.998, r) * 0.05;
        // What is reflected is seen however clear the record is.
        float shine = clamp(max(light.r, max(light.g, light.b)), 0.0, 1.0); body = max(body, shine);
        gl_FragColor = vec4(base + light, body * smoothstep(1.0, 0.996, r));
        #include <colorspace_fragment>
      }`,
  }) as unknown as VinylMaterial;
}
/** The rim, which shows the same pigment as the face above it, so that a split record has a split edge. */
export function edgeMaterial(shared: VinylUniforms): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    uniforms: shared as never,
    vertexShader: /* glsl */ `
      varying vec2 at; varying vec3 facing;
      void main() { at = normalize(position.xy) * 0.982; facing = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform float coloured; varying vec2 at; varying vec3 facing;
      void main() {
        vec3 n = normalize(facing); vec4 p = texture2D(map, at * 0.5 + 0.5); float thick = clamp(p.a * 2.0 - 1.0, 0.0, 1.0);
        float lit = 0.5 + 0.42 * max(0.0, dot(n, normalize(vec3(-0.42, 0.72, 0.55)))) + 0.18 * max(0.0, dot(n, normalize(vec3(0.75, -0.35, 0.56))));
        vec3 c = mix(vec3(0.012), pow(p.rgb, vec3(mix(1.5, 1.08, thick))), coloured) * lit;
        gl_FragColor = vec4(c, mix(1.0, mix(0.9, 1.0, thick), coloured));
        #include <colorspace_fragment>
      }`,
  });
}

export function discMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    uniforms: { map: { value: null } },
    vertexShader: VERTEX,
    fragmentShader: LIGHT + /* glsl */ `
      // The colours of the spectrum, as wavelength x goes from violet at 0 to red at 1.
      vec3 spectrum(float x) { return smoothstep(vec3(0.34), vec3(0.0), abs(x - vec3(0.82, 0.48, 0.16))) * step(0.0, x) * step(x, 1.0); }
      vec3 rainbow(vec3 l, vec3 v, vec3 a, vec3 t) {
        // Rings 1.6 thousandths of a millimetre apart split light by its colour.
        float u = abs(dot(a, l + v)) * 1600.0; vec3 c = vec3(0.0);
        for (int i = 1; i < 5; i++) c += spectrum((u / float(i) - 400.0) / 300.0);
        return c * streak(l, v, t, 22.0);
      }
      void main() {
        float r = length(at);
        vec3 n = normalize(facing), v = normalize(-view), a = normalize(across), t = normalize(cross(n, a));
        vec3 k = normalize(KEY), f = normalize(FILL);
        float shine = streak(k, v, t, 26.0);
        vec3 metal = vec3(0.55, 0.56, 0.58) + shine * 0.42 + streak(f, v, t, 18.0) * 0.16 + rainbow(k, v, a, t) * 0.5 + rainbow(f, v, a, t) * 0.34;
        vec4 p = texture2D(map, at * 0.5 + 0.5);
        float printed = p.a * smoothstep(0.355, 0.36, r) * smoothstep(0.982, 0.978, r);
        vec3 c = mix(metal, p.rgb * 0.96 + shine * 0.12, printed);
        // Clear plastic in the middle, with a moulded ring, and a hole.
        float clear = smoothstep(0.302, 0.298, r);
        c = mix(c, vec3(0.8, 0.83, 0.86) + smoothstep(0.012, 0.0, abs(r - 0.225)) * 0.2, clear);
        float alpha = mix(1.0, 0.3 + shine * 0.3 + smoothstep(0.014, 0.0, abs(r - 0.225)) * 0.3, clear);
        gl_FragColor = vec4(c, alpha * smoothstep(0.122, 0.127, r) * smoothstep(1.0, 0.996, r));
        #include <colorspace_fragment>
      }`,
  });
}
