// Makes liquid metal: lines and rings are poured into a block of space, where they melt into each other,
// and the surface of that block becomes a shape. It knows nothing about three.js or the window, so it runs in
// a worker and can be tested. One unit is 100 pixels of a window that is 1080 pixels high. y goes up.
export type P3 = [x: number, y: number, z?: number];
/** A place along a line, and how thick it is there. */
type Knot = [number, number, number, number];
export interface Pour {
  /** How far it melts into what it meets. */
  melt?: number;
  /** Below 1 it is flat like a blade. */
  flat?: number;
}
export interface Shape {
  position: Float32Array; normal: Float32Array;
  /** For each point: how open the place is (1) or closed in (0), and how thick the metal is there. */
  more: Float32Array;
  index: Uint32Array;
}
const FAR = 0.9, NEAR = 0.55;

export class Forge {
  #n: [number, number, number]; #o: [number, number, number]; #d: Float32Array; #t: Float32Array;
  constructor(private cell: number, [x0, y0, x1, y1]: [number, number, number, number], deep: number) {
    this.#o = [x0, y0, -deep];
    this.#n = [Math.ceil((x1 - x0) / cell) + 1, Math.ceil((y1 - y0) / cell) + 1, Math.ceil((2 * deep) / cell) + 1];
    this.#d = new Float32Array(this.#n[0] * this.#n[1] * this.#n[2]).fill(FAR);
    this.#t = new Float32Array(this.#d.length);
  }
  #reach(low: number[], high: number[]) {
    return [0, 1, 2].map((i) => [Math.max(0, Math.floor((low[i] - NEAR - this.#o[i]) / this.cell)), Math.min(this.#n[i] - 1, Math.ceil((high[i] + NEAR - this.#o[i]) / this.cell))]);
  }
  /** Pours one line through all its knots. */
  chain(knots: Knot[], { melt = 0.14, flat = 1 }: Pour = {}): this {
    // Nothing may be thinner than most of a cell, or it falls into crumbs between the cells.
    const k = knots.map(([x, y, z, r]): Knot => [x, y, z, Math.max(r, (this.cell * 0.8) / flat)]), c = this.cell, [nx, ny] = this.#n, [ox, oy, oz] = this.#o, d = this.#d, t = this.#t;
    const low = [0, 1, 2].map((i) => Math.min(...k.map((p) => p[i] - p[3]))), high = [0, 1, 2].map((i) => Math.max(...k.map((p) => p[i] + p[3])));
    const [X, Y, Z] = this.#reach(low, high);
    if (X[0] > X[1] || Y[0] > Y[1] || Z[0] > Z[1]) return this;
    for (let z = Z[0]; z <= Z[1]; z++) for (let y = Y[0]; y <= Y[1]; y++) t.fill(9, (z * ny + y) * nx + X[0], (z * ny + y) * nx + X[1] + 1);
    for (let s = 0; s + 1 < k.length; s++) {
      const a = k[s], b = k[s + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], long = dx * dx + dy * dy + dz * dz || 1e-9;
      const [x, y, z] = this.#reach([0, 1, 2].map((i) => Math.min(a[i] - a[3], b[i] - b[3])), [0, 1, 2].map((i) => Math.max(a[i] + a[3], b[i] + b[3])));
      for (let K = z[0]; K <= z[1]; K++) for (let J = y[0]; J <= y[1]; J++) {
        const pz = oz + K * c - a[2], py = oy + J * c - a[1];
        for (let I = x[0], at = (K * ny + J) * nx + x[0]; I <= x[1]; I++, at++) {
          const px = ox + I * c - a[0], u = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / long)), ex = px - dx * u, ey = py - dy * u, ez = (pz - dz * u) / flat;
          const q = Math.sqrt(ex * ex + ey * ey + ez * ez) - a[3] - (b[3] - a[3]) * u;
          if (q < t[at]) t[at] = q;
        }
      }
    }
    for (let z = Z[0]; z <= Z[1]; z++) for (let y = Y[0]; y <= Y[1]; y++) for (let x = X[0], at = (z * ny + y) * nx + X[0]; x <= X[1]; x++, at++) {
      if (t[at] > 8) continue;
      const h = Math.max(melt - Math.abs(d[at] - t[at]), 0) / melt;
      d[at] = Math.min(d[at], t[at]) - h * h * melt * 0.25;
    }
    return this;
  }
  /** A curve from `a` to `c` that is pulled towards `b`, and becomes thinner. `belly`: thin at both ends. */
  curve(a: P3, b: P3, c: P3, from: number, to: number, { power = 1, belly = false, steps = 18, ...pour }: Pour & { power?: number; belly?: boolean; steps?: number } = {}): this {
    return this.chain(Array.from({ length: steps + 1 }, (_, i): Knot => {
      const t = i / steps, u = 1 - t, at = (j: 0 | 1 | 2) => u * u * (a[j] ?? 0) + 2 * u * t * (b[j] ?? 0) + t * t * (c[j] ?? 0);
      return [at(0), at(1), at(2), belly ? Math.max(to, from * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14)) ** 0.8) : from + (to - from) * t ** power];
    }), pour);
  }
  thorn(a: P3, b: P3, thick: number, bend = 0.15): this {
    return this.curve(a, [(a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend, ((a[2] ?? 0) + (b[2] ?? 0)) / 2], b, thick, 0.004, { melt: 0.3, power: 0.8, flat: 0.8 });
  }
  /** Thick at both ends and thin between, like something that was pulled apart. */
  strand(a: P3, b: P3, ends: number, middle: number, bend: number, out: number, pour: Pour): this {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    return this.chain(Array.from({ length: 17 }, (_, i): Knot => {
      const t = i / 16, s = Math.sin(Math.PI * t);
      return [a[0] + dx * t - dy * bend * s, a[1] + dy * t + dx * bend * s, out * s, middle + (ends - middle) * Math.abs(2 * t - 1) ** 2.2];
    }), pour);
  }
  ring(x: number, y: number, wide: number, thick: number, wave = 0, waves = 2, tilt = 0): this {
    return this.chain(Array.from({ length: 41 }, (_, i): Knot => { const t = (i / 40) * Math.PI * 2; return [x + Math.cos(t) * wide, y + Math.sin(t) * wide, tilt * Math.sin(t), thick * (1 + wave * Math.sin(t * waves + 1))]; }));
  }
  #at(x: number, y: number, z: number): number {
    const [nx, ny, nz] = this.#n, X = Math.round((x - this.#o[0]) / this.cell), Y = Math.round((y - this.#o[1]) / this.cell), Z = Math.round((z - this.#o[2]) / this.cell);
    return X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz ? FAR : this.#d[(Z * ny + Y) * nx + X];
  }

  /** The surface. `only`: a slice between two heights, whose ends fit onto each other. `rise`: how much higher the slice lies at `x`. */
  shape(only?: [number, number], rise: (x: number) => number = () => 0): Shape {
    const c = this.cell, [nx, ny, nz] = this.#n, [ox, oy, oz] = this.#o, d = this.#d;
    const id = new Int32Array(d.length).fill(-1), p: number[] = [], tri: number[] = [], rows: number[] = [], g = new Float32Array(8);
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], dy = nx, dz = nx * ny, O = [0, 1, dy, dy + 1, dz, dz + 1, dz + dy, dz + dy + 1];
    for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0, at = (z * ny + y) * nx; x < nx - 1; x++, at++) {
      let inside = 0;
      for (let q = 0; q < 8; q++) if ((g[q] = d[at + O[q]]) < 0) inside++;
      if (!inside || inside === 8) continue;
      let X = 0, Y = 0, Z = 0, n = 0;
      for (const [a, b] of E) if (g[a] < 0 !== g[b] < 0) { const t = g[a] / (g[a] - g[b]); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
      id[at] = p.length / 3;
      p.push(ox + (x + X / n) * c, oy + (y + Y / n) * c, oz + (z + Z / n) * c);
    }
    const up = only ? Array.from({ length: nx }, (_, x) => Math.round(rise(ox + x * c) / c)) : [];
    let row = 0;
    const quad = (a: number, b: number, e: number, f: number, out: boolean) => { if (a < 0 || b < 0 || e < 0 || f < 0) return; tri.push(...(out ? [a, b, e, a, e, f] : [a, e, b, a, f, e])); rows.push(row, row); };
    for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) { row = y; for (let x = 1, at = (z * ny + y) * nx + 1; x < nx - 1; x++, at++) {
      if (only) row = y - up[x];
      const a = d[at] < 0;
      if (a !== d[at + 1] < 0) quad(id[at - dy - dz], id[at - dz], id[at], id[at - dy], a);
      if (a !== d[at + dy] < 0) quad(id[at - 1 - dz], id[at - 1], id[at], id[at - dz], a);
      if (a !== d[at + dz] < 0) quad(id[at - 1 - dy], id[at - dy], id[at], id[at - 1], a);
    } }
    // What is not joined to the large body is a crumb, and goes.
    const root = Int32Array.from({ length: p.length / 3 }, (_, i) => i), top = (v: number) => { while (root[v] !== v) v = root[v] = root[root[v]]; return v; };
    for (let i = 0; i < tri.length; i += 3) { const a = top(tri[i]); root[top(tri[i + 1])] = a; root[top(tri[i + 2])] = a; }
    const size = new Map<number, number>();
    for (let i = 0; i < tri.length; i += 3) { const a = top(tri[i]); size.set(a, (size.get(a) ?? 0) + 1); }
    const least = Math.max(...size.values()) * 0.02;
    let kept = 0;
    for (let i = 0; i < tri.length; i += 3) if (size.get(top(tri[i]))! >= least) { tri[kept] = tri[i]; tri[kept + 1] = tri[i + 1]; tri[kept + 2] = tri[i + 2]; rows[kept / 3] = rows[i / 3]; kept += 3; }
    tri.length = kept; rows.length = kept / 3;
    const V = p.length / 3, near = new Float32Array(V);
    for (const v of tri) near[v] += 2;
    const around = (s: Float32Array, w: number) => {
      const r = new Float32Array(s.length);
      for (let i = 0; i < tri.length; i += 3) { const a = tri[i] * w, b = tri[i + 1] * w, e = tri[i + 2] * w; for (let j = 0; j < w; j++) { r[a + j] += s[b + j] + s[e + j]; r[b + j] += s[a + j] + s[e + j]; r[e + j] += s[a + j] + s[b + j]; } }
      for (let i = 0; i < V; i++) for (let j = 0; j < w; j++) r[i * w + j] /= near[i] || 1;
      return r;
    };
    // The steps of the block are smoothed away, or every reflection would show them. In and out by turns, so nothing shrinks.
    const pos = Float32Array.from(p);
    for (let r = 0; r < 10; r++) { const a = around(pos, 3), w = r % 2 ? -0.52 : 0.5; for (let i = 0; i < pos.length; i++) pos[i] += w * (a[i] - pos[i]); }
    let nor: Float32Array = new Float32Array(pos.length);
    for (let i = 0; i < tri.length; i += 3) {
      const [a, b, e] = [tri[i] * 3, tri[i + 1] * 3, tri[i + 2] * 3], ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[e] - pos[a], vy = pos[e + 1] - pos[a + 1], vz = pos[e + 2] - pos[a + 2];
      const q = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (const v of [a, b, e]) for (let j = 0; j < 3; j++) nor[v + j] += q[j];
    }
    const even = (s: Float32Array) => { for (let i = 0; i < s.length; i += 3) { const l = Math.hypot(s[i], s[i + 1], s[i + 2]) || 1; s[i] /= l; s[i + 1] /= l; s[i + 2] /= l; } return s; };
    even(nor);
    for (let r = 0; r < 7; r++) { const a = around(nor, 3); for (let i = 0; i < nor.length; i++) a[i] += nor[i]; nor = even(a); }
    // Metal is darker where other metal stands beside it, and it is good to know how thick it is, so that it can melt.
    let more: Float32Array = new Float32Array(V * 2);
    for (let i = 0; i < V; i++) {
      const at = (e: number) => this.#at(pos[i * 3] + nor[i * 3] * e, pos[i * 3 + 1] + nor[i * 3 + 1] * e, pos[i * 3 + 2] + nor[i * 3 + 2] * e);
      let shut = 0, deep = 0;
      for (let h = 1; h <= 5; h++) shut += Math.max(0, h * 0.11 - at(h * 0.11)) / 1.5 ** (h - 1);
      for (let e = c; e < 0.8; e += c) { const q = -at(-e); if (q < deep) break; deep = q; }
      more[i * 2] = Math.max(0.06, 1 - 2.1 * shut); more[i * 2 + 1] = deep;
    }
    for (let r = 0; r < 3; r++) more = around(more, 2);
    if (!only) return { position: pos, normal: nor, more, index: Uint32Array.from(tri) };
    const from = Math.round((only[0] - oy) / c), to = Math.round((only[1] - oy) / c), fresh = new Int32Array(V).fill(-1), used: number[] = [], index: number[] = [];
    tri.forEach((v, i) => { const r = rows[(i / 3) | 0]; if (r < from || r >= to) return; if (fresh[v] < 0) { fresh[v] = used.length; used.push(v); } index.push(fresh[v]); });
    const pick = (s: Float32Array, w: number) => Float32Array.from({ length: used.length * w }, (_, i) => s[used[(i / w) | 0] * w + (i % w)]);
    return { position: pick(pos, 3), normal: pick(nor, 3), more: pick(more, 2), index: Uint32Array.from(index) };
  }
}
