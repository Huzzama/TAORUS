<script lang="ts">
  import { carve, type Shape } from './relief';
  // A carved surface that lies behind something. It is made once for its size and then it is an ordinary picture.
  let { shape, glow, lit = 0, dark = false }: { /** `null` while its place is not known. */ shape: (w: number, h: number) => Shape | null; glow: string; lit?: number; dark?: boolean } = $props();
  let el = $state<HTMLCanvasElement>(), w = $state(0), h = $state(0), later = 0, first = true;
  $effect(() => {
    const c = el, s = w && h ? shape(w, h) : null, room = { dark, glow, lit }, size = [w, h];
    if (!c || !s) return;
    const draw = () => { first = false; carve(c, size[0], size[1], s, room, 1.25); };
    // A window that is being pulled does not ask for a new surface at every step.
    clearTimeout(later);
    if (first) { const f = requestAnimationFrame(draw); return () => cancelAnimationFrame(f); }
    later = window.setTimeout(draw, 140);
    return () => clearTimeout(later);
  });
</script>

<div bind:clientWidth={w} bind:clientHeight={h} aria-hidden="true"><canvas bind:this={el}></canvas></div>

<style>div { position: absolute; inset: 0; pointer-events: none; overflow: hidden; } canvas { width: 100%; height: 100%; display: block; animation: come 500ms; } @keyframes come { from { opacity: 0; } } :global(.still) canvas { animation: none; }</style>
