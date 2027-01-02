<script lang="ts">
  import type { Item } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { detail, isTrack, kindName } from '../../lib/format';
  import { parts } from '../../lib/title';
  import Artwork from '../../kit/Artwork.svelte';
  import { onBlack } from './colour';
  import { dress, measure } from './dress.svelte';
  import Sign from './Sign.svelte';
  // One record on a wall: its sign, or its cover. `seen`: it is near the window. Before that only its place is there.
  let { item: i, signs, seen, wide = false }: { item: Item; signs: boolean; seen: boolean; wide?: boolean } = $props();
  const p = $derived(signs && seen ? dress(i) : null), under = $derived(i.kind === 'artist' ? '' : i.subtitle || detail(i) || kindName(i));
  let near = $state(false);
  $effect(() => { if (signs && seen) measure(i); });
</script>

<button class="hit" data-from={i.id} aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)} onpointerenter={() => (near = true)} onpointerleave={() => (near = false)} onfocus={() => (near = true)} onblur={() => (near = false)}></button>
{#if signs}<span class={['sign', { known: p }]} style:color={p ? onBlack(p) : null} style:--disc={p ? p.spot : null}>{#if seen}<Sign text={parts(i.title).main} seed={i.id} width={350} height={154} least={11} flip={near} />{/if}</span>
{:else}<span class={['cover', { film: wide }]} data-cover>{#if seen}<Artwork item={i} size={480} {wide} />{/if}</span>{/if}
<span class="foot"><span class="clip name" dir="auto">{i.title}</span>{#if under}<span class="clip under">{under}</span>{/if}</span>

<style>
  .hit { position: absolute; inset: -8px; z-index: 1; } .hit:focus-visible { outline-offset: 2px; }
  .sign { display: flex; align-items: flex-end; aspect-ratio: 350 / 154; color: #6d6d70; transition: color 180ms; } .sign > :global(svg) { max-height: 100%; }
  .cover { display: block; aspect-ratio: 1; clip-path: polygon(0 0, 100% 0, 100% 0, 100% 100%, 0 100%); transition: clip-path 160ms cubic-bezier(0.2, 0.9, 0.1, 1); } .film { aspect-ratio: 16 / 9; }
  .hit:hover ~ .cover, .hit:focus-visible ~ .cover { clip-path: polygon(0 0, 82% 0, 100% 18%, 100% 100%, 0 100%); }
  .foot { display: grid; grid-template-columns: minmax(0, 1fr); margin-top: 9px; } .name { font-weight: 640; } .hit:hover ~ .foot .name { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }
  .under { font: 400 0.84em/1.4 'Geist Mono', monospace; letter-spacing: -0.03em; opacity: 0.82; }
  :global(.still) .cover, :global(.still) .sign { transition: none; }
</style>
