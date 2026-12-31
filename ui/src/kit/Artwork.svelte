<script lang="ts">
  import type { Item } from '../../../shared';
  import { app } from '../lib/app.svelte';
  import { tiles } from '../lib/covers.svelte';
  import { sized } from '../lib/format';
  import Icon from './Icon.svelte';

  let { item, size = 320, stage = false, round = false, wide = false }: { item: Item | null; size?: number; stage?: boolean; round?: boolean; wide?: boolean } = $props();
  let broken = $state.raw<string[]>([]);
  let el = $state<HTMLElement>();
  const lost = (url: string) => { broken = [...broken, url]; };

  // Never more points than its place on this screen has. A place that grows gets more, one that shrinks keeps what it has.
  let width = $state(0), most = 0;
  const px = $derived.by(() => {
    if (!width) return size;
    most = Math.max(most, Math.ceil((width * (window.devicePixelRatio || 1)) / 40) * 40);
    return Math.min(size, most);
  });

  // The size that fits, then the address as the service gave it.
  const url = $derived([sized(item?.artwork ?? null, px, !wide), item?.artwork].find((u) => u && !broken.includes(u)) ?? null);
  // TIDAL shows a playlist without its own picture as the covers of its first four tracks.
  const collage = $derived(!!item && !url && app.collages(item));
  const covers = $derived(collage ? tiles(app.covers.of(item!).filter((u) => !broken.includes(sized(u, px / 2)!))) : []);
  $effect(() => {
    if (!collage || !el || !item) return;
    const it = item, seen = new IntersectionObserver((all) => { if (all.some((e) => e.isIntersecting)) { seen.disconnect(); app.covers.want(it); } }, { rootMargin: '200px' });
    seen.observe(el);
    return () => seen.disconnect();
  });
</script>

<span class={['art', { round, wide }]} data-stage={stage ? 'artwork' : undefined} bind:this={el} bind:clientWidth={width}>
  {#if !el}<!-- Measured first, so that no size is loaded in vain. -->
  {:else if url}
    <img src={url} alt="" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" onerror={() => lost(url)} />
  {:else if covers.length}
    <span class={{ four: covers.length === 4 }}>
      {#each covers as c, n (n)}{const u = $derived(sized(c, covers.length === 4 ? px / 2 : px)!)}<img src={u} alt="" decoding="async" draggable="false" referrerpolicy="no-referrer" onerror={() => lost(sized(c, px / 2)!)} />{/each}
    </span>
  {:else}
    <span class="none"><Icon name={item?.kind === 'artist' ? 'person' : item?.kind === 'video' ? 'film' : 'note'} size={24} /></span>
  {/if}
</span>

<style>
  .art { display: block; position: relative; aspect-ratio: 1; width: 100%; overflow: hidden; border-radius: var(--art-radius, 0); background: var(--art-empty, #1c1c1c); }
  .wide { aspect-ratio: 16 / 9; }
  .round { border-radius: 50%; }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .four { position: absolute; inset: 0; display: grid; grid-template: 1fr 1fr / 1fr 1fr; }
  .four img { position: static; min-width: 0; min-height: 0; }
  .none { position: absolute; inset: 0; display: grid; place-items: center; opacity: 0.4; }
</style>
