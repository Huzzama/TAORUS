<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import type { Bounds } from '../../media/theater';
  import { MEDIA } from './media';
  import Ring from './Ring.svelte';
  import { shape } from './shapes';
  // The place of the object. The object is the shared one, unchanged. Behind it stands a shape that turns with the
  // music: a cookie for a record, a soft square for a case or a cassette. Around a record runs the progress line.
  let { large = false, quiet = false }: { large?: boolean; quiet?: boolean } = $props();
  const shown = $derived(app.settings.media.enabled && !!app.current);
  let bounds = $state<() => Bounds | null>(), at = $state.raw<Bounds | null>(null), box: HTMLElement, rides = $state(true);
  $effect(() => {
    if (!shown) { at = null; return; }
    // Where the object is, asked a few times in a second, and in every picture while the place changes its size.
    const check = () => {
      const s = bounds?.() ?? null, r = box.getBoundingClientRect(), b = s && { ...s, x: s.x - r.left, y: s.y - r.top };
      if (!b !== !at || (b && at && (b.round !== at.round || Math.abs(b.x - at.x) + Math.abs(b.y - at.y) + Math.abs(b.w - at.w) + Math.abs(b.h - at.h) > (rides ? 0.5 : 7)))) at = b;
    };
    let frame = 0, until = 0;
    const ride = () => { check(); if (performance.now() < until) frame = requestAnimationFrame(ride); else { frame = 0; rides = false; } };
    const beat = setInterval(check, 160), size = new ResizeObserver(() => { until = performance.now() + 500; if (!frame) { rides = true; frame = requestAnimationFrame(ride); } });
    size.observe(box);
    return () => { clearInterval(beat); cancelAnimationFrame(frame); size.disconnect(); };
  });
  const side = $derived(at ? Math.max(at.w, at.h) * (at.round ? 1.3 : 1.24) : 0), line = $derived(at ? at.w * 1.115 : 0);
</script>

<div class="stage" bind:this={box}>
  {#if shown}
    {#if at}<div class={['bed', { rides }]} style:width="{side}px" style:height="{side}px" style:transform="translate({at.x - side / 2}px, {at.y - side / 2}px)"><i class={{ on: app.playing }} style:clip-path={shape(at.round ? 'cookie12' : 'cookie4')}></i></div>
      {#if at.round}<div class={['bed', { rides }]} style:width="{line}px" style:height="{line}px" style:transform="translate({at.x - line / 2}px, {at.y - line / 2}px)"><Ring thick={large ? 1.9 : 2.2} waves={40} /></div>{/if}{/if}
    <PhysicalMedia {...MEDIA} {large} {quiet} bind:bounds />
  {:else}<div class="flat"><i class={{ on: app.playing }} style:clip-path={shape('cookie12')}></i><span><Artwork item={app.current} size={1200} stage /></span></div>{/if}
</div>

<style>
  .stage { position: absolute; inset: 0; } .stage > :global(.media) { position: relative; } .bed { position: absolute; left: 0; top: 0; transition: transform 460ms var(--settle), width 460ms var(--settle), height 460ms var(--settle); animation: open 420ms; } .rides { transition: none; } @keyframes open { from { opacity: 0; } }
  i { position: absolute; inset: 0; background: var(--bed, var(--ter)); transition: clip-path 600ms var(--settle); animation: turn 80s linear infinite paused; } i.on { animation-play-state: running; } @keyframes turn { to { rotate: 1turn; } }
  .flat { position: absolute; inset: 0; margin: auto; aspect-ratio: 1; max-height: 96%; max-width: 96%; display: grid; place-items: center; } .flat span { position: relative; width: 70%; --art-radius: 36px; } :global(.still) :is(i, .bed) { animation: none; }
  .stage :global(.tools) { padding: 4px 8px; border-radius: 26px; background: var(--c3); color: var(--on-sur); font-size: clamp(13px, 0.85vw, 15px); gap: 0; flex-wrap: nowrap; justify-content: safe center; max-width: 100%; overflow-x: auto; scrollbar-width: none; white-space: nowrap; } .stage :global(.tools :is(button, select)) { border-radius: 20px; } .stage :global(.note) { padding: 2px 16px; border-radius: 20px; background: var(--c3); }
</style>
