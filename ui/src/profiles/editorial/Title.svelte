<script lang="ts">
  import { fit, parts } from '../../lib/title';
  // The name of a record as the picture of the page: as large as its place allows, broken where it reads well.
  // `voice`: a record speaks in Bodoni, an artist in the narrow heavy cut, like a name on a poster.
  let { text, width, height, voice = 'record', max = 460 }: { text: string; width: number; height: number; voice?: 'record' | 'artist'; max?: number } = $props();
  const loud = $derived(voice === 'artist');
  const NAME = "'Archivo Variable', 'Noto Sans CJK JP', 'Yu Gothic', 'Noto Sans', sans-serif";
  const FACE = "'Bodoni Moda Variable', 'Source Serif 4 Variable', 'Yu Mincho', 'Hiragino Mincho ProN', 'Noto Serif CJK JP', 'Noto Serif', serif";
  /** Bodoni has a cut for each size, and in the largest one the thin strokes nearly vanish. This one keeps them. */
  const CUT = 28;
  const pen = document.createElement('canvas').getContext('2d')!;
  let loaded = $state(0);
  $effect(() => {
    let gone = false;
    void document.fonts.load(loud ? `900 extra-condensed 100px ${NAME}` : `500 100px ${FACE}`, text).catch(() => {}).then(() => { if (!gone) loaded++; });
    return () => { gone = true; };
  });
  const name = $derived(loud ? { main: text.toLocaleUpperCase(), aside: '' } : parts(text));
  /** Letters that other typefaces have to draw, or that stand taller, need more air. */
  const tall = $derived(/[^\u0000-\u024f\u2010-\u2027]/u.test(name.main)), leading = $derived(loud ? (tall ? 1.1 : /[\u00c0-\u00de]/u.test(name.main) ? 0.98 : 0.8) : tall ? 1.12 : /[\u00c0-\u00de]/u.test(name.main) ? 1 : /[gjpqy].* /u.test(name.main) ? 1.07 : 0.9);
  const set = $derived.by(() => {
    void loaded;
    // The canvas picks the cut by the size too, so this measures the one that is shown.
    const at = loud ? 100 : CUT;
    pen.font = loud ? `900 extra-condensed ${at}px ${NAME}` : `500 ${at}px ${FACE}`;
    const measure = (s: string) => pen.measureText(s).width / at - (tall ? 0 : (loud ? 0.015 : 0.03) * s.length) + 0.04;
    return { ...fit(name.main, { width, height: height * (name.aside ? 0.86 : 1) }, measure, { leading, max: Math.min(width * (loud ? 0.62 : 0.32), max), most: loud ? 2 : name.main.length > 44 ? 5 : 3 }), measure };
  });
  /** The last line moves across, as far as it has room and never far enough to lose the first one. */
  const shift = (n: number) => (n && !loud && set.lines.length > 1 ? Math.max(0, Math.min((width - set.measure(set.lines[n]) * set.size) * (n / (set.lines.length - 1)), width * 0.34)) : 0);
</script>

<h1 dir="auto" class={{ tall, loud, capped: leading === 1 }} style:font-size="{set.size}px" style:line-height={leading} aria-label={text}>
  {#each set.lines as l, n}<span class="line" style:margin-inline-start="{shift(n)}px"><span>{l}</span></span>{/each}
  {#if name.aside}<span class="aside">{name.aside}</span>{/if}
</h1>

<style>
  h1 { font-family: 'Bodoni Moda Variable', 'Source Serif 4 Variable', 'Yu Mincho', 'Hiragino Mincho ProN', 'Noto Serif CJK JP', 'Noto Serif', serif; font-weight: 500; letter-spacing: -0.03em; font-variation-settings: 'opsz' 28; color: var(--words); overflow-wrap: anywhere; }
  .loud { font-family: 'Archivo Variable', 'Noto Sans CJK JP', 'Yu Gothic', 'Noto Sans', sans-serif; font-weight: 900; font-stretch: var(--thin); letter-spacing: -0.015em; font-variation-settings: normal; } .loud.tall { letter-spacing: 0; }
  .capped { padding-top: 0.14em; }
  .tall { letter-spacing: 0; }
  .line { display: block; clip-path: inset(-34% -20% -36%); }
  .line > span { display: inline-block; white-space: pre-wrap; animation: rise 620ms cubic-bezier(0.16, 1, 0.3, 1) backwards; }
  .line:nth-child(2) > span { animation-delay: 60ms; } .line:nth-child(n + 3) > span { animation-delay: 120ms; }
  .aside { display: block; font: 420 clamp(18px, 0.2em, 34px)/1.3 'Source Serif 4 Variable', serif; letter-spacing: 0; margin-top: 0.9em; }
  @keyframes rise { from { transform: translateY(140%); } }
  @media (prefers-reduced-motion: reduce) { .line > span { animation: none; } }
  :global(.still) .line > span { animation: none; }
</style>
