<script lang="ts">
  import { fit } from '../../lib/title';
  import { look } from './look.svelte';
  // Large words that fill their place: as wide and as heavy as the letters allow. They stay real words, and each line
  // is marked so that the glass can bend it.
  let { text, width, height, most = 420, least = 30, lines = 4, tag = 'h1' }: { text: string; width: number; height: number; most?: number; least?: number; lines?: number; tag?: 'h1' | 'h2' | 'span' } = $props();
  const FAMILY = "'Mona Sans Variable', 'Noto Sans CJK JP', 'Yu Gothic UI', 'Hiragino Sans', sans-serif", LEAD = 0.86, TIGHT = (stretch: number) => (stretch === 125 ? -0.055 : stretch === 100 ? -0.042 : -0.026);
  let ready = $state(0);
  $effect(() => { let on = true; document.fonts.load(`800 40px ${FAMILY}`, text).catch(() => {}).then(() => { if (on) ready++; }); return () => { on = false; }; });
  // Measured on the page itself: a canvas in WebKit does not know wide and narrow letters.
  let rule = $state<HTMLElement>();
  const set = $derived.by(() => {
    void ready;
    const el = rule;
    let best = { lines: [text], size: least, stretch: 100, ink: 0 };
    if (el) for (const stretch of [125, 100, 75]) {
      el.style.fontStretch = `${stretch}%`; el.style.letterSpacing = `${TIGHT(stretch)}em`;
      const known = new Map<string, number>();
      const wide = (t: string) => { let w = known.get(t); if (w === undefined) { el.textContent = t; known.set(t, (w = Math.max(0.05, el.offsetWidth / 100 + 0.03))); } return w; }, f = fit(text, { width, height }, wide, { leading: LEAD, min: least, max: most, most: lines });
      // The setting that covers the most of its place. A wide one wins when they are nearly the same.
      const ink = f.lines.reduce((a, l) => a + wide(l), 0) * f.size * f.size * (stretch === 125 ? 1.12 : 1);
      if (ink > best.ink) best = { lines: f.lines, size: f.size, stretch, ink };
    }
    return best;
  });
  $effect(() => { void set; look.soil(200); });
</script>

<span class="rule" bind:this={rule} aria-hidden="true"></span>
<svelte:element this={tag} class="words" dir="auto" style:font-size="{set.size}px" style:font-stretch="{set.stretch}%" style:letter-spacing="{TIGHT(set.stretch)}em" style:visibility={rule ? null : 'hidden'}>{#each set.lines as l, n (n)}<span class="line" style:--n={n}><span data-lens="text">{l}</span></span>{' '}{/each}</svelte:element>

<style>
  .rule { position: absolute; left: 0; top: 0; visibility: hidden; white-space: nowrap; pointer-events: none; font-size: 100px; font-weight: 800; line-height: 1; contain: paint; }
  .words { display: block; margin: 0 0 0 -0.045em; font-weight: 800; line-height: 0.86; max-width: 100%; }
  .line { display: block; white-space: nowrap; animation: rise 620ms calc(var(--n) * 55ms) cubic-bezier(0.16, 1, 0.3, 1) backwards; } .line > span { display: inline-block; }
  @keyframes rise { from { opacity: 0; transform: translateY(0.28em); } } :global(.still) .line { animation: none; }
</style>
