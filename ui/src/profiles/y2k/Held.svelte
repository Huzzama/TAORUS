<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import type { Bounds } from '../../media/theater';
  import { look } from './look.svelte';
  import { MEDIA } from './media';
  import { RIM, SIDE } from './stage/objects';
  // The record, disc or cassette in its ring of liquid metal, for the large player and for the full screen.
  let { large = false, quiet = false }: { large?: boolean; quiet?: boolean } = $props();
  let flat = $state<HTMLElement>();
  const shown = $derived(app.settings.media.enabled && !!app.current);
  // The metal surrounds the record itself and follows it. While the record is inside, it surrounds the cover.
  // Paper and the list inside a sleeve are for reading: then there is none.
  let bounds = $state<() => Bounds | null>(), kind = $state<'crown' | 'frame' | null>(null);
  const cover = () => { const r = flat?.getBoundingClientRect(); return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, round: false } : null; };
  const where = () => (shown ? (bounds?.() ?? null) : cover());
  $effect(() => {
    const check = () => { const b = where(); kind = b ? (b.round ? 'crown' : 'frame') : null; }, beat = setInterval(check, 120);
    check();
    return () => clearInterval(beat);
  });
  $effect(() => {
    const k = kind;
    look.held = !k ? {} : { ring: { name: k, at: () => {
      const b = where();
      if (!b || b.round !== (k === 'crown')) return null;
      // Its thickness belongs to the size of the whole, and the sides take what is left.
      if (k === 'crown') return { x: b.x, y: b.y, scale: b.w / 2 / ((RIM - 0.17) * 100), turns: app.playing };
      const scale = Math.min(b.w, b.h) / 2 / (SIDE * 100);
      return { x: b.x, y: b.y, scale, pull: [b.w / 2 / (scale * 100) - SIDE, b.h / 2 / (scale * 100) - SIDE] as [number, number] };
    } } };
    return () => { look.held = {}; };
  });
</script>

{#if shown}<div class="held"><PhysicalMedia {...MEDIA} {large} {quiet} bind:bounds /></div>
{:else}<div class="flat"><div bind:this={flat}><Artwork item={app.current} size={1200} stage /></div></div>{/if}

<style>
  .held, .flat { position: absolute; inset: 0; } .flat { display: grid; place-items: center; container-type: size; } .flat > div { width: 74cqmin; }
  /* The buttons of the object lie above the metal, and a little lower than its flames. */
  .held :global(.media > :nth-child(n + 2)) { position: relative; z-index: 3; max-width: 440px; } .held :global(.media > :nth-child(2)) { margin-top: 44px; }
</style>
