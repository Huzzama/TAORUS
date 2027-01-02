<script lang="ts">
  import type { Item } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { detail, kindName, sized } from '../../lib/format';
  import { parts } from '../../lib/title';
  import Artwork from '../../kit/Artwork.svelte';
  import { drops, look } from './look.svelte';
  import Words from './Words.svelte';
  // Home begins as a poster on ruled paper: the name of what the service offers first, as large as the window allows,
  // and glass that lies across it. Under it stand five records in the cells of the ruling.
  let { items, tall, wide, ride }: { items: Item[]; tall: number; wide: number; ride: () => number } = $props();
  const route = app.route, high = $derived(wide < tall * 1.05 || wide < 820), lead = $derived(items[0]);
  let poster = $state<HTMLElement>(), room = $state({ w: 0, h: 0 });
  $effect(() => {
    const el = poster, tip = high;
    if (!el || app.route !== route) return;
    look.page = { mol: () => drops(el, tip ? [[0.86, 0.14, 0.085], [0.72, 0.27, 0.055], [0.9, 0.4, 0.11], [0.68, 0.5, 0.045], [0.5, 0.58, 0.06]] : [[0.91, 0.15, 0.1], [0.835, 0.27, 0.05], [0.752, 0.375, 0.112], [0.862, 0.425, 0.05], [0.655, 0.425, 0.04], [0.6, 0.375, 0.022], [0.96, 0.36, 0.03]], 0.1, ride()) };
  });
  const under = (i: Item) => i.subtitle || detail(i) || kindName(i);
  const on = (e: Event) => { look.focus = (e.currentTarget as HTMLElement).parentElement!.querySelector('.cover'); };
  const off = () => { look.focus = null; };
</script>

<div class={['front', { high }]} style:height="{Math.max(620, tall)}px" bind:this={poster}>
  {#each [0.2, 0.4, 0.6, 0.8] as x}<i class="v" data-lens="fill" style:left="calc(var(--edge) + (100% - 2 * var(--edge)) * {x})"></i>{/each}<i class="h" data-lens="fill"></i>
  <div class="name" bind:clientWidth={room.w} bind:clientHeight={room.h}>{#if room.w}{#key lead.id}<Words text={parts(lead.title).main} width={room.w} height={room.h} most={wide * 0.3} />{/key}{/if}</div>
  <div class="cells">{#each items.slice(0, high ? 3 : 5) as i, n (i.id)}
    <div class="cell" role="group" oncontextmenu={(e) => app.openMenu(e, { item: i })}>
      <button class="hit" aria-label="Open {i.title}" onclick={() => app.activate(i)} onpointerenter={on} onpointerleave={off} onfocus={(e) => { if (e.currentTarget.matches(':focus-visible')) on(e); }} onblur={off}></button>
      <span class="label">{n ? kindName(i) : `${kindName(i)} to start with`}</span>
      <span class="cover" data-lens="picture" data-src={sized(i.artwork, 320)}><Artwork item={i} size={480} /></span>
      <span class="clip title" dir="auto">{i.title}</span><span class="clip under">{under(i)}</span>
    </div>{/each}</div>
</div>

<style>
  .front { position: relative; display: grid; grid-template-rows: minmax(0, 1fr) auto; padding: 88px var(--edge) calc(var(--dock) + 12px); overflow: hidden; }
  i { position: absolute; background: var(--line); } .v { top: 0; bottom: 0; width: 1px; } .h { left: 0; right: 0; height: 1px; top: calc(100% - var(--dock) - 12px - var(--cells)); } .front { --cells: calc(100cqh * 0.385); } .high { --cells: calc(34cqw + 74px); }
  .name { position: relative; min-width: 0; min-height: 0; display: grid; align-items: center; padding-bottom: 10px; overflow: visible; }
  .cells { position: relative; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); height: var(--cells); } .high .cells { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .cell { position: relative; display: grid; grid-template: auto minmax(0, 1fr) auto auto / minmax(0, 1fr); gap: 2px; padding: 12px 14px 8px 0; } .cell:not(:first-child) { padding-left: 14px; } .hit { position: absolute; inset: 0; z-index: 1; } .hit:focus-visible { outline-offset: -2px; }
  .label, .under { color: var(--soft); font-size: clamp(14.5px, 0.95cqw, 20px); } .label { margin-bottom: 8px; } .title { font-weight: 660; letter-spacing: -0.02em; font-size: clamp(17px, 1.15cqw, 26px); margin-top: 8px; }
  .cover { height: 100%; aspect-ratio: 1; max-width: 100%; justify-self: start; align-self: start; border-radius: 16px; --art-radius: 16px; display: grid; align-items: start; } .high .v:nth-child(n + 3) { display: none; }
</style>
