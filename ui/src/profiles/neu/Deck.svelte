<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import type { Bounds } from '../../media/theater';
  import { MEDIA } from './media';
  // The bed of the object. It is the shared object, unchanged: the surface only makes room for it. A round platter with
  // its ring of dots opens below a record, and a bed with soft corners below a sleeve, a case or a cassette.
  let { large = false, quiet = false }: { large?: boolean; quiet?: boolean } = $props();
  const shown = $derived(app.settings.media.enabled && !!app.current);
  let bounds = $state<() => Bounds | null>(), at = $state.raw<Bounds | null>(null), box: HTMLElement;
  let rides = $state(true);
  $effect(() => {
    if (!shown) { at = null; return; }
    // It looks where the object is a few times in a second, and draws only when that has changed.
    const check = () => { const seen = bounds?.() ?? null, r = box.getBoundingClientRect(), b = seen && { ...seen, x: seen.x - r.left, y: seen.y - r.top }; if (!b !== !at || (b && at && (b.round !== at.round || Math.abs(b.x - at.x) + Math.abs(b.y - at.y) + Math.abs(b.w - at.w) + Math.abs(b.h - at.h) > (rides ? 0.5 : 7)))) at = b; }, beat = setInterval(check, 160);
    // While the place itself grows or shrinks, the bed goes along with the object in every picture.
    let frame = 0, until = 0;
    const ride = () => { check(); if (performance.now() < until) frame = requestAnimationFrame(ride); else { frame = 0; rides = false; } };
    const size = new ResizeObserver(() => { until = performance.now() + 500; if (!frame) { rides = true; frame = requestAnimationFrame(ride); } });
    size.observe(box);
    return () => { clearInterval(beat); cancelAnimationFrame(frame); size.disconnect(); };
  });
  const more = $derived(at?.round ? at.w * 0.085 : 26);
</script>

<div class="deck" bind:this={box}>
  {#if shown}
    {#if at}<i class={['dish', { round: at.round, rides }]} style:width="{at.w + more * 2}px" style:height="{at.h + more * 2}px" style:transform="translate({at.x - at.w / 2 - more}px, {at.y - at.h / 2 - more}px)"></i>{/if}
    <PhysicalMedia {...MEDIA} {large} {quiet} bind:bounds />
  {:else}<div class="bed"><div class="cover"><Artwork item={app.current} size={1200} stage /></div></div>{/if}
</div>

<style>
  .deck { position: absolute; inset: 0; } .deck > :global(.media) { position: relative; }
  .dish { position: absolute; left: 0; top: 0; border-radius: 46px; background: var(--dish); box-shadow: var(--in-l), -3px -3px 7px var(--hi), 4px 5px 11px var(--lo); transition: transform 420ms cubic-bezier(0.3, 0, 0.1, 1), width 420ms cubic-bezier(0.3, 0, 0.1, 1), height 420ms cubic-bezier(0.3, 0, 0.1, 1), border-radius 420ms; animation: open 360ms; } @keyframes open { from { opacity: 0; } }
  .rides { transition: none; }
  .round { border-radius: 50%; } .round::before { content: ''; position: absolute; inset: 1.6%; border-radius: 50%; background: repeating-conic-gradient(var(--lamp) 0 0.7deg, transparent 0.7deg 4deg); -webkit-mask: radial-gradient(closest-side, #0000 calc(100% - 5px), #000 calc(100% - 4px)); mask: radial-gradient(closest-side, #0000 calc(100% - 5px), #000 calc(100% - 4px)); opacity: 0.85; }
  .bed { position: absolute; inset: 0; margin: auto; width: min(88%, 62vh); height: min-content; padding: 26px; border-radius: 52px; background: var(--dish); box-shadow: var(--in-l); } .cover { --art-radius: 30px; border-radius: 30px; box-shadow: 10px 14px 28px #0007; } :global(.still) .dish { animation: none; }
</style>
