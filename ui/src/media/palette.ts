// The main colours of a cover. Pixels are grouped by how alike they look, so a
// result is a colour people would name, not whatever one pixel happened to be.
type Lab = [number, number, number];

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const encode = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.max(0, c) ** (1 / 2.4) - 0.055);

// OKLab, by Björn Ottosson (public domain): distances match what the eye sees.
function lab(r: number, g: number, b: number): Lab {
  const [R, G, B] = [linear(r), linear(g), linear(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function hex([L, a, b]: Lab): string {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return '#' + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map((c) => Math.round(Math.min(1, Math.max(0, encode(c))) * 255).toString(16).padStart(2, '0')).join('');
}
const fromHex = (h: string): Lab => { const n = parseInt(h.slice(1), 16); return lab((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
const gap = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const chroma = (c: Lab) => Math.hypot(c[1], c[2]);

export const NEUTRAL = ['#3b3733', '#8d857a', '#c9c1b3', '#1c1a18'];
/** Two colours closer than this look like one. */
const DISTINCT = 0.13;

/** Four colours, most typical first. `pixels` is RGBA. */
export function palette(pixels: ArrayLike<number>): string[] {
  const all: Lab[] = [];
  for (let i = 0; i + 3 < pixels.length; i += 4) if (pixels[i + 3] > 127) all.push(lab(pixels[i] / 255, pixels[i + 1] / 255, pixels[i + 2] / 255));
  if (!all.length) return [...NEUTRAL];
  // Each new centre starts at the pixel farthest from the others, so the result never depends on chance.
  const centres: Lab[] = [all.reduce((s, c) => [s[0] + c[0], s[1] + c[1], s[2] + c[2]] as Lab, [0, 0, 0]).map((v) => v / all.length) as Lab];
  while (centres.length < 8) {
    let far = all[0], most = -1;
    for (const c of all) { const d = Math.min(...centres.map((x) => gap(x, c))); if (d > most) { most = d; far = c; } }
    if (most < 0.03) break;
    centres.push(far);
  }
  let sizes: number[] = [];
  for (let round = 0; round < 8; round++) {
    const sums = centres.map(() => [0, 0, 0, 0]);
    for (const c of all) {
      let best = 0, near = Infinity;
      centres.forEach((x, n) => { const d = gap(x, c); if (d < near) { near = d; best = n; } });
      const s = sums[best]; s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; s[3]++;
    }
    sums.forEach((s, n) => { if (s[3]) centres[n] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
    sizes = sums.map((s) => s[3] / all.length);
  }
  // Common colours count, and strong ones count more. A few stray pixels do not.
  const ranked = centres.map((c, n) => ({ c, score: sizes[n] < 0.012 ? 0 : sizes[n] ** 0.6 * (0.35 + 4 * chroma(c)) })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
  const picked: Lab[] = [];
  for (const { c } of ranked) if (picked.length < 4 && picked.every((p) => gap(p, c) > DISTINCT)) picked.push(c);
  // A cover of one colour gets darker and lighter relatives of it.
  for (let n = 0; picked.length < 4; n++) {
    const [L, a, b] = picked[0], to = [L > 0.55 ? L - 0.28 : L + 0.28, L > 0.4 ? L - 0.42 : L + 0.45, 0.95, 0.12][n % 4];
    picked.push([Math.min(0.96, Math.max(0.08, to)), a * 0.7, b * 0.7]);
  }
  return picked.map(hex);
}

/** The same colour, darker or lighter. `to` is lightness from 0 to 1. */
export const shade = (h: string, to: number) => { const [, a, b] = fromHex(h); const k = to < 0.25 || to > 0.85 ? 0.55 : 1; return hex([to, a * k, b * k]); };
/** The same, with its tint kept in full. For grounds that belong together. */
export const tint = (h: string, to: number) => { const [, a, b] = fromHex(h); return hex([to, a, b]); };
export const lightness = (h: string) => fromHex(h)[0];
/** How different two colours look: 0 is the same, 1 is black and white. */
export const apart = (a: string, b: string) => gap(fromHex(a), fromHex(b));
/** Both mixed half and half. */
export const blend = (a: string, b: string) => { const x = fromHex(a), y = fromHex(b); return hex([(x[0] + y[0]) / 2, (x[1] + y[1]) / 2, (x[2] + y[2]) / 2]); };
export const strength = (h: string) => chroma(fromHex(h));
/** The same colour, but no stronger than this. */
export const calm = (h: string, most: number) => { const [L, a, b] = fromHex(h), c = Math.hypot(a, b); return c <= most ? h : hex([L, (a * most) / c, (b * most) / c]); };

const luminance = (h: string) => { const n = parseInt(h.slice(1), 16); return 0.2126 * linear((n >> 16) / 255) + 0.7152 * linear(((n >> 8) & 255) / 255) + 0.0722 * linear((n & 255) / 255); };
export const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** Black or white, whichever can be read on this colour. */
export const ink = (ground: string) => (contrast(ground, '#ffffff') >= contrast(ground, '#12100f') ? '#ffffff' : '#12100f');
/** Moves a colour away from the ground until it can be read there. */
export function readable(colour: string, ground: string, wanted = 4.5): string {
  const up = lightness(ground) < 0.6;
  for (let l = lightness(colour), c = colour; ; l += up ? 0.05 : -0.05) {
    if (contrast(c, ground) >= wanted) return c;
    if (l <= 0.05 || l >= 0.98) return ink(ground);
    c = shade(colour, Math.min(0.98, Math.max(0.05, l)));
  }
}
/** The same colour as strong as wanted, or as strong as a screen can show it. */
export function vivid(h: string, to: number): string {
  const [L, a, b] = fromHex(h), c = Math.hypot(a, b);
  if (c < 0.01) return h;
  for (let want = to; want > 0.02; want -= 0.01) { const out = hex([L, (a * want) / c, (b * want) / c]); if (gap(fromHex(out), [L, (a * want) / c, (b * want) / c]) < 0.012) return out; }
  return h;
}
