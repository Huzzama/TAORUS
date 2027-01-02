<script lang="ts">
  import { lines as split, pieces } from '../../lib/title';
  // Poster type. One typeface goes from very narrow to very wide, so each line is given exactly the width that fills its
  // place: a short word becomes broad and a long one tall. Nothing is stretched, the letters are drawn for it.
  let { text, width, height, lines = 3, most = 400, least = 26, tag = 'h1' }: { text: string; width: number; height: number; lines?: number; most?: number; least?: number; tag?: 'h1' | 'h2' | 'span' } = $props();
  const FAMILY = "'Google Sans Flex Variable', 'Noto Sans CJK JP', 'Yu Gothic UI', 'Hiragino Sans', sans-serif", STEPS = [30, 50, 75, 100, 125, 151];
  const LEAD = $derived(/^[\x20-\x7e\u2018-\u201d]*$/.test(text) ? 0.805 : 0.94);
  let ready = $state(0), rule = $state<HTMLElement>();
  $effect(() => { let on = true; document.fonts.load(`900 40px ${FAMILY}`, text).catch(() => {}).then(() => { if (on) ready++; }); return () => { on = false; }; });
  // Measured on the page itself: a canvas does not know wide and narrow letters everywhere.
  const set = $derived.by(() => {
    void ready;
    const el = rule, known = new Map<string, number[]>();
    let best = { size: least, rows: [{ text, at: 100 }], ink: 0 };
    if (!el || width < 20 || height < 20) return best;
    const sizes = (t: string) => { let w = known.get(t); if (!w) { el.textContent = t; known.set(t, (w = STEPS.map((s) => { el.style.fontStretch = `${s}%`; return Math.max(0.05, el.offsetWidth / 100); }))); } return w; };
    const { list, join } = pieces(text);
    for (let n = 1; n <= Math.min(Math.max(lines, 1), list.length); n++) {
      const rows = split(list, n, (t) => sizes(t)[3], join), size = Math.max(least, Math.min(most, height / (n * LEAD), ...rows.map((r) => width / sizes(r)[0])));
      const set = rows.map((r) => {
        const w = sizes(r), want = width / size;
        let i = 1; while (i < STEPS.length - 1 && w[i] < want) i++;
        const t = w[i] === w[i - 1] ? 0 : Math.min(1, Math.max(0, (want - w[i - 1]) / (w[i] - w[i - 1])));
        return { text: r, at: Math.floor((STEPS[i - 1] + (STEPS[i] - STEPS[i - 1]) * t) * 10) / 10, w: Math.min(want, w[STEPS.length - 1]) };
      });
      // The setting that covers the most of its place wins. One with squeezed letters has to be clearly better.
      const ink = set.reduce((a, r) => a + r.w * size * size * (r.at < 45 ? 0.72 : r.at < 62 ? 0.9 : 1), 0);
      if (ink > best.ink) best = { size, rows: set, ink };
    }
    return best;
  });
</script>

<span class="rule" bind:this={rule} aria-hidden="true"></span>
<svelte:element this={tag} class="block" dir="auto" style:font-size="{set.size}px" style:line-height={LEAD} style:visibility={rule ? null : 'hidden'}>{#each set.rows as r, n (n)}<span class="line" style:font-stretch="{r.at}%" style:--n={n}>{r.text}</span>{' '}{/each}</svelte:element>

<style>
  .rule { position: absolute; left: 0; top: 0; visibility: hidden; white-space: nowrap; pointer-events: none; font-size: 100px; font-weight: 900; line-height: 1; letter-spacing: -0.02em; text-transform: uppercase; contain: paint; }
  .block { display: block; margin: 0 0 0 -0.03em; font-weight: 900; letter-spacing: -0.02em; text-transform: uppercase; max-width: 100%; } .line { display: block; white-space: nowrap; }
  .line { animation: set 560ms calc(var(--n) * 50ms) var(--spatial) backwards; } @keyframes set { from { opacity: 0; transform: translateX(-0.18em); } } :global(.still) .line { animation: none; }
</style>
