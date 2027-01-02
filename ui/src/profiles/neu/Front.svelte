<script lang="ts">
  import type { Item } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { detail, kindName } from '../../lib/format';
  import { parts } from '../../lib/title';
  import Artwork from '../../kit/Artwork.svelte';
  import Ground from './Ground.svelte';
  import { Lit, number } from './look.svelte';
  import Sculpt from './Sculpt.svelte';
  // The first view: five records of the service. The name of the first is carved, sunk at its beginning and raised at
  // its end. To the right the surface breaks up into keys, and the light of the cover comes through between them.
  let { items, tall, wide }: { items: Item[]; tall: number; wide: number } = $props();
  const first = $derived(items[0]), lit = new Lit(() => items[0]?.artwork), high = $derived(wide < tall * 1.05 || wide < 860);
  let room = $state({ w: 0, h: 0 });
  const under = (i: Item) => i.subtitle || detail(i) || kindName(i);
</script>

<div class={['front', { high }]} style:height="{high ? Math.max(700, tall - 40) : Math.max(600, tall - 20)}px">
  <div class="field"><Ground shape={(w) => ({ kind: 'comb', cell: Math.max(84, Math.min(150, w / 7.5)), seed: number(first.title), start: high ? 0.1 : 0.14 })} glow={lit.now.lamp} lit={0.6} /></div>
  <div class="title" bind:clientWidth={room.w} bind:clientHeight={room.h}>{#if room.w}<Sculpt text={parts(first.title).main} width={room.w} height={room.h} lines={3} most={230} />{/if}</div>
  <div class="lead"><p class="clip">{under(first)}</p><button class="key word" onclick={() => app.activate(first)}>Open</button></div>
  <button class="key slab" aria-label="Open {first.title}" onclick={() => app.activate(first)} oncontextmenu={(e) => app.openMenu(e, { item: first })}><Artwork item={first} size={1000} /></button>
  <ul>{#each items.slice(1, 5) as i (i.id)}<li><button class="key pick" onclick={() => app.activate(i)} oncontextmenu={(e) => app.openMenu(e, { item: i })}><span class="art"><Artwork item={i} size={240} /></span><span class="names"><span class="name">{i.title}</span><span class="clip under">{under(i)}</span></span></button></li>{/each}</ul>
</div>

<style>
  .front { --picks: calc(var(--dock) + 46px + clamp(64px, 5.4cqw, 104px)); position: relative; overflow: hidden; } .field { position: absolute; inset: 0 0 0 46%; -webkit-mask: linear-gradient(#000 78%, #0000); mask: linear-gradient(#000 78%, #0000); }
  .title { position: absolute; left: var(--edge); top: 124px; width: 54%; bottom: calc(var(--picks) + 104px); } .lead { position: absolute; left: var(--edge); bottom: calc(var(--picks) + 28px); width: 54%; display: flex; align-items: center; gap: 24px; font-size: 19px; color: var(--soft); } .lead p { min-width: 0; } .lead .key { order: -1; flex: none; height: 54px; padding: 0 32px; font-size: 18px; }
  .slab { position: absolute; right: calc(var(--edge) + 3cqw); top: 128px; width: min(33cqw, 100cqh - 365px - clamp(64px, 5.4cqw, 104px)); padding: 14px; border-radius: 40px; --art-radius: 28px; } .slab::before { box-shadow: var(--up-l) !important; }
  ul { position: absolute; inset: auto var(--edge) calc(var(--dock) + 24px); display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 26px; } .pick { display: flex; align-items: center; gap: 16px; width: 100%; padding: 11px; border-radius: 26px; text-align: start; } .art { flex: none; width: clamp(64px, 5.4cqw, 104px); --art-radius: 16px; } .names { display: grid; min-width: 0; padding-right: 10px; } .name { font-weight: 680; line-height: 1.2; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; } .under { font-size: 14.5px; font-weight: 480; color: var(--soft); }
  .high .field { inset: 36% 0 0; -webkit-mask: linear-gradient(#0000, #000 14% 78%, #0000); mask: linear-gradient(#0000, #000 14% 78%, #0000); } .high .title { width: calc(100% - var(--edge) * 2); height: 21cqh; top: 104px; bottom: auto; } .high .lead { bottom: auto; top: calc(104px + 22cqh); width: 80%; } .high .slab { right: var(--edge); top: calc(104px + 29cqh); width: min(60cqw, 25cqh); } .high ul { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
</style>
