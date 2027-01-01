<script lang="ts">
  import { fit, parts } from '../../lib/title';
  import { CUTS, letters, type Cut } from './lettering';
  // A name in mixed lettering, as large as its place allows. It is real text: read aloud, it is one plain name.
  let { text, width, height, most = 420, tag = 'h1' }: { text: string; width: number; height: number; most?: number; tag?: 'h1' | 'div' } = $props();
  const LEADING = 0.94;
  let ready = $state(false);
  // It is measured with its own fonts, and never with the ones that stand in for them.
  $effect(() => {
    let stale = false;
    const all = Object.values(CUTS).map((c) => document.fonts.load(`${c.weight} 40px '${c.family}'`, 'Abc').catch(() => {}));
    void Promise.race([Promise.all(all), new Promise((r) => setTimeout(r, 900))]).then(() => { if (!stale) ready = true; });
    return () => { stale = true; };
  });
  const pen = document.createElement('canvas').getContext('2d')!, known = new Map<string, number>();
  function wide(char: string, c: Cut) {
    const key = c.family + char;
    let w = known.get(key);
    if (w === undefined) { pen.font = `${c.weight} 100px '${c.family}', sans-serif`; w = (pen.measureText(char).width / 100) * c.size; known.set(key, w); }
    return w;
  }
  const name = $derived(parts(text));
  const set = $derived(ready && width > 0 && height > 0 ? fit(name.main, { width: width * 0.97, height: height - (name.aside ? 62 : 0) }, (line) => line.split(' ').reduce((s, w, n) => s + (n ? 0.3 : 0) + letters(w, name.main).reduce((t, l) => t + wide(l.char, l.cut), 0), 0), { leading: LEADING, max: most, min: 30 }) : null);
  let count = 0;
  const lines = $derived.by(() => { count = 0; return set?.lines.map((l) => l.split(/[ \u00a0]/).map((w) => letters(w, name.main).map((x) => ({ ...x, n: count++ })))) ?? []; });
</script>

<svelte:element this={tag} class="mix" dir="auto" aria-label={text} style:font-size="{set?.size ?? 40}px" style:line-height={LEADING}>
  {#each lines as line, n (n)}<span class="line" aria-hidden="true">{#each line as word, k (k)}<span class="word">{#each word as l (l.n)}<span class="letter" style="font-family: '{l.cut.family}', sans-serif; font-weight: {l.cut.weight}; font-size: {l.cut.size}em; --n: {Math.min(l.n, 22)}">{l.char}</span>{/each}</span>{/each}</span>{/each}
  {#if set && name.aside}<span class="aside" aria-hidden="true">{name.aside}</span>{/if}
</svelte:element>

<style>
  .mix { display: block; font-weight: 400; overflow-wrap: anywhere; }
  .line { display: block; white-space: nowrap; }
  .word + .word { margin-left: 0.3em; }
  /* Each letter drops into its place like something that sets. */
  .letter { display: inline-block; line-height: 0.7; vertical-align: baseline; transform-origin: 50% 0; animation: pour 520ms calc(var(--n) * 22ms) cubic-bezier(0.22, 0.8, 0.2, 1) backwards; }
  @keyframes pour { from { opacity: 0; transform: translateY(calc(var(--far) * -1.6)) scaleY(calc(1 + var(--far-n) * 0.9)); } }
  .aside { display: block; font: 400 max(15px, 0.1em)/1.5 Michroma, sans-serif; letter-spacing: -0.03em; margin-top: 1.3em; white-space: normal; }
</style>
