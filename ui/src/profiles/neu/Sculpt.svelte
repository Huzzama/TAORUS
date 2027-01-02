<script lang="ts">
  import { untrack } from 'svelte';
  import { app } from '../../lib/app.svelte';
  import { fit } from '../../lib/title';
  import { look, still } from './look.svelte';
  import { carve, type Shape } from './relief';
  // Large words, carved. They rise out of the surface when they arrive. Under the picture stand the same words as text,
  // for a screen reader, and for a computer that cannot carve.
  // `rise`: sunk at the left and raised at the right. `tilt`: each letter is sunk at its head and raised at its foot.
  // `down`: all sunk. `song`: raised as far as the song has come. `shape`: how large the words became.
  let { text, width, height, way = 'rise', most = 300, least = 26, lines = 3, glow = '#ff7a1a', lit = 0, dark = false, tag = 'h1', size = $bindable() }: { text: string; width: number; height: number; way?: 'rise' | 'tilt' | 'down' | 'song'; most?: number; least?: number; lines?: number; glow?: string; lit?: number; dark?: boolean; tag?: 'h1' | 'h2' | 'p'; size?: { w: number; h: number } } = $props();
  const FAMILY = "'Unbounded Variable', 'Noto Sans CJK JP', 'Yu Gothic UI', 'Hiragino Sans', sans-serif", LEAD = 0.98, TIGHT = -0.055, ROOM = 40;
  const WAY = { rise: [-0.95, 1], tilt: [-0.95, 1], down: [-0.95, -0.95], song: [1, 1] } as const;
  let ready = $state(0), el = $state<HTMLCanvasElement>(), plain = $state(matchMedia('(prefers-contrast: more), (forced-colors: active)').matches);
  // A typeface that does not come is no reason to show nothing: then another one is carved.
  $effect(() => { let on = true; const go = () => { if (on) ready++; }, late = setTimeout(go, 1200); document.fonts.load(`800 40px ${FAMILY}`, text).then(go, go).finally(() => clearTimeout(late)); return () => { on = false; clearTimeout(late); }; });
  const rule = document.createElement('canvas').getContext('2d')!;
  const set = $derived.by(() => {
    void ready;
    rule.font = `800 100px ${FAMILY}`; rule.letterSpacing = `${TIGHT * 100}px`;
    const known = new Map<string, number>(), wide = (t: string) => { let w = known.get(t); if (w === undefined) known.set(t, (w = Math.max(0.05, rule.measureText(t).width / 100 + 0.02))); return w; };
    const f = fit(text, { width, height }, wide, { leading: LEAD, min: 8, max: most, most: lines }), g = f.size < least ? fit(text, { width, height }, wide, { leading: LEAD, min: 8, max: most, most: lines + 2 }) : f;
    return { ...g, wide: g.lines.map((l) => wide(l) * g.size) };
  });
  const w = $derived(Math.ceil(Math.max(...set.wide)) + ROOM * 2), h = $derived(Math.ceil(set.lines.length * set.size * LEAD) + ROOM * 2);
  $effect(() => { size = { w: w - ROOM * 2, h: h - ROOM * 2 }; });
  const shape = (s: typeof set, from: number, to: number, grow: number, only?: number): Shape => ({ kind: 'words', font: `800 ${s.size}px ${FAMILY}`, size: s.size, spacing: `${TIGHT * s.size}px`, from, to, tilt: way === 'tilt', grow, lines: (only === undefined ? s.lines : [s.lines[only]]).map((l, n) => ({ text: l, x: ROOM, w: s.wide[only ?? n], y: ROOM + s.size * (0.82 + n * LEAD) })) });
  const room = $derived({ dark, glow, lit, face: dark ? '#eef1f7' : undefined });
  let grown = 0, name = '';
  $effect(() => {
    const c = el, s = set, [from, to] = WAY[way], r = room, size = [w, h];
    if (!c || !ready || way === 'song') return;
    if (name !== text) { name = text; grown = still() || !look.stands ? 1 : 0; }
    let frame = 0, begun = 0;
    const draw = (now: number) => {
      begun ||= now - grown * 460;
      const t = Math.min(1, Math.max(0, (now - begun) / 460)); grown = t;
      if (!carve(c, size[0], size[1], shape(s, from, to, 1 - (1 - t) ** 3), r)) { plain = true; return; }
      if (t < 1) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  });

  // The name as a progress line. Each line of it is carved twice, raised and sunk. While the song goes on, only these
  // pictures are laid over each other, so it can move in steps too small to see.
  let heard = 0, when = 0;
  $effect(() => { heard = app.shown; when = performance.now(); wake(); });
  $effect(() => { void app.playing; void app.playback.duration; wake(); });
  let wake = () => {};
  $effect(() => {
    const c = el, s = set, r = room, [W, H] = [w, h];
    if (!c || !ready || way !== 'song') return;
    const high = Math.ceil(s.size * LEAD) + ROOM * 2, sheet = () => document.createElement('canvas');
    const rows = s.lines.map((_, n) => ({ up: sheet(), down: sheet(), mix: sheet(), at: -1, from: s.wide.slice(0, n).reduce((a, b) => a + b, 0) }));
    for (const [n, o] of rows.entries()) if (!carve(o.up, W, high, shape(s, 0.9, 0.9, 1, n), r) || !carve(o.down, W, high, shape(s, -0.62, -0.62, 1, n), r)) { plain = true; return; }
    const x = c.getContext('2d')!, side = sheet(), whole = s.wide.reduce((a, b) => a + b, 0), soft = s.size * 0.62, k = rows[0].up.width / W;
    for (const o of rows) { o.mix.width = o.up.width; o.mix.height = o.up.height; }
    side.width = rows[0].up.width; side.height = rows[0].up.height; c.width = Math.round(W * k); c.height = Math.round(H * k);
    let timer = 0, frame = 0, last = performance.now(), part = -1;
    const lay = (to: HTMLCanvasElement, from: HTMLCanvasElement, edge: number, raised: boolean) => {
      const t = to.getContext('2d')!, g = t.createLinearGradient((edge - soft / 2) * k, 0, (edge + soft / 2) * k, 0);
      g.addColorStop(0, raised ? '#0000' : '#000'); g.addColorStop(1, raised ? '#000' : '#0000');
      t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, to.width, to.height); t.drawImage(from, 0, 0);
      t.globalCompositeOperation = 'destination-out'; t.fillStyle = g; t.fillRect(0, 0, to.width, to.height);
      return t;
    };
    const draw = () => {
      // The edge begins before the first letter and ends behind the last one.
      const at = -soft / 2 + part * (whole + soft);
      x.clearRect(0, 0, c.width, c.height);
      rows.forEach((o, n) => {
        // Only the line with the edge in it changes.
        const edge = Math.min(s.wide[n] + soft, Math.max(-soft, at - o.from));
        if (edge !== o.at) { o.at = edge; lay(side, o.up, ROOM + edge, true); const t = lay(o.mix, o.down, ROOM + edge, false); t.globalCompositeOperation = 'lighter'; t.drawImage(side, 0, 0); }
        x.drawImage(o.mix, 0, Math.round(s.size * LEAD * n * k));
      });
    };
    const step = () => {
      timer = frame = 0;
      const now = performance.now(), dt = Math.min(1, (now - last) / 1000), all = app.playback.duration, plays = app.playing && app.held === null;
      last = now;
      const to = all ? Math.min(1, (heard + (plays ? Math.min(2, (now - when) / 1000) : 0)) / all) : 0, was = part;
      if (part < 0 || still()) part = to; else { if (plays && all) part += dt / all; part += (to - part) * (1 - Math.exp(-dt * 7)); }
      if (part !== was) draw();
      const px = whole + soft, off = Math.abs(to - part) * px;
      if (off > 0.4) frame = requestAnimationFrame(step);
      // A quarter of a point at a time, and no more than that.
      else if (plays && all && part < 1) timer = window.setTimeout(step, Math.min(400, Math.max(30, (all * 1000 * 0.25) / px)));
    };
    wake = () => { if (!frame) { clearTimeout(timer); frame = requestAnimationFrame(step); } };
    untrack(step);
    return () => { wake = () => {}; clearTimeout(timer); cancelAnimationFrame(frame); };
  });
</script>

<span class="sculpt" style:width="{w - ROOM * 2}px" style:height="{h - ROOM * 2}px"><svelte:element this={tag} class={{ plain }} dir="auto" style:font-size="{set.size}px">{#each set.lines as l, n (n)}<span>{l}</span>{' '}{/each}</svelte:element>{#if !plain}<canvas class={{ song: way === 'song' }} bind:this={el} aria-hidden="true" style:width="{w}px" style:height="{h}px"></canvas>{/if}</span>

<style>
  .sculpt { position: relative; display: block; } canvas { position: absolute; left: -40px; top: -40px; pointer-events: none; max-width: none; } .song { animation: come 420ms; } @keyframes come { from { opacity: 0; } } :global(.still) .song { animation: none; }
  .sculpt > :first-child { margin: 0; font: 800 1em/0.98 'Unbounded Variable', sans-serif; letter-spacing: -0.055em; color: transparent; white-space: nowrap; } .sculpt > :first-child > span { display: block; } .sculpt > .plain { color: inherit; }
</style>
