<script lang="ts">
  import { fit } from '../../lib/title';
  import { number, sign } from './sign';
  // A name as a sign. It fills `width` by `height`, and is scaled by whoever shows it. A name that this lettering cannot
  // write, such as one in Japanese, is set in the heaviest ordinary letters in the same box.
  // It is a picture of the name, so it is hidden from screen readers. The plain name always stands beside it.
  let { text, seed = text, width, height, least = 0, rows = 0, disc = true, arrive = false, flip = false, outline = 0 }: {
    text: string; seed?: string; width: number; height: number; /** The narrowest letter that may appear. */ least?: number; rows?: number; disc?: boolean;
    /** Its lines slide in and lock. */ arrive?: boolean; /** It shows its other set of corners. */ flip?: boolean;
    /** A thick edge in the colour `--edge-colour`, for a sign that crosses a picture. */ outline?: number;
  } = $props();
  const cut = $derived((number(seed) % 2 === 1) !== flip), made = $derived(sign(text, { width, height }, { cut, disc, least, rows }));
  let ready = $state(false);
  const FACE = "900 100px 'Big Shoulders Variable', 'Noto Sans CJK JP', 'Yu Gothic UI', 'Hiragino Sans', system-ui, sans-serif";
  $effect(() => { if (!made && !ready) document.fonts.load(FACE, 'Aa').finally(() => { ready = true; }); });
  const set = $derived.by(() => {
    if (made || !ready) return null;
    const c = document.createElement('canvas').getContext('2d')!;
    c.font = FACE;
    return fit(text, { width, height }, (l) => c.measureText(l).width / 100, { leading: 0.98, min: 8, max: height, most: 4 });
  });
  const W = $derived(made?.width ?? width), H = $derived(made?.height ?? height);
</script>

<svg class={{ arrive }} data-sign aria-hidden="true" viewBox="{-outline} {-outline} {W + outline * 2} {H + outline * 2}" style:aspect-ratio="{W + outline * 2} / {H + outline * 2}">
  {#if made}
    {#if outline}<g class="edge" stroke-width={outline * 2}>{#each made.lines as l}<path d={l.path} />{/each}</g>{/if}
    {#each made.lines as l, n}<g class="line" style:--way={n % 2 ? 1 : -1} style:--n={n}><path d={l.path} />{#if l.disc}<circle class="disc" cx={l.disc.x} cy={l.disc.y} r={l.disc.r} /><circle cx={l.disc.x} cy={l.disc.y} r={l.disc.r * 0.24} />{/if}</g>{/each}
  {:else if set}{#each set.lines as l, n}<text class={['line', { edged: outline }]} style:--way={n % 2 ? 1 : -1} style:--n={n} style:font-size="{set.size}px" stroke-width={outline * 2 || null} x="0" y={set.size * (0.84 + n * 0.98)}>{l}</text>{/each}{/if}
</svg>

<style>
  svg { display: block; width: 100%; fill: currentColor; overflow: visible; }
  .disc { fill: var(--disc, #151517); }
  .edge { stroke: var(--edge-colour); fill: var(--edge-colour); stroke-linejoin: miter; } .edged { stroke: var(--edge-colour); paint-order: stroke; }
  text { font-family: 'Big Shoulders Variable', 'Noto Sans CJK JP', 'Yu Gothic UI', 'Hiragino Sans', system-ui, sans-serif; font-weight: 900; }
  .arrive .line { animation: lock 320ms calc(var(--n) * 45ms) cubic-bezier(0.2, 0.9, 0.1, 1) backwards; } .arrive .edge { animation: seen 1ms 300ms backwards; }
  @keyframes lock { from { transform: translateX(calc(var(--way) * var(--lock, 110%))); opacity: 0; } 30% { opacity: 1; } } @keyframes seen { from { opacity: 0; } }
</style>
