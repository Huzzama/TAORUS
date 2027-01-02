<script lang="ts">
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { isTrack } from '../../lib/format';
  import type { PageDesk } from '../../lib/pageview.svelte';
  import ArtistBackdrop from '../../kit/ArtistBackdrop.svelte';
  import Concerts from '../../kit/Concerts.svelte';
  import Acts from './Acts.svelte';
  import { PORCELAIN } from './colour';
  import Ground from './Ground.svelte';
  import type { Hole } from './relief';
  import Threads from './Threads.svelte';
  import { Lit, look, number } from './look.svelte';
  import Sculpt from './Sculpt.svelte';
  import Songs from './Songs.svelte';
  import Tiles from './Tiles.svelte';
  // An artist: an opening in the surface, and the photograph lies below it, whole. Threads have grown over the
  // whole page. They keep off the photograph and the name, and the songs lie on a plate above them. Nothing here can find a face, so nothing lies on the picture.
  let { item, page, desk, tall, wide }: { item: Item; page: Page | null; desk: PageDesk; tall: number; wide: number } = $props();
  const route = app.route, high = $derived(wide < tall * 1.05 || wide < 860), lit = new Lit(() => item.artwork);
  $effect(() => { if (app.route === route) look.room = PORCELAIN; });
  const songs = $derived(page?.sections.find((s) => s.layout === 'list' && s.items.length > 0 && s.items.every(isTrack)));
  const fits = $derived(high ? 3 : Math.max(0, Math.min(5, Math.floor((tall * 0.62 - 306) / 58)))), rest = $derived(page?.sections.filter((s) => s.items.length && (s !== songs || s.items.length > fits)) ?? []);
  let room = $state({ w: 0, h: 0 }), total = $state(0), words = $state<{ w: number; h: number }>();
  const hole = $derived.by((): [number, number, number, number] => (high ? [40, 100, wide - 80, tall * 0.34] : [wide * 0.49, 112, wide * 0.51 - 96, Math.max(600, tall) - 134 - 112 - 54]));
  // The place of the name is known when it is set. On a narrow page it stands below the picture.
  const holes = $derived<Hole[]>([[...hole, 48], ...(words && room.w ? [[wide * 0.01, (high ? 100 + tall * 0.39 - 10 : 100) + room.h - words.h, words.w + 60, words.h + 30, 40] as Hole] : [])]);
</script>

<div class="page" bind:clientHeight={total}>
{#if wide && total}<Threads tall={Math.max(600, tall)} {total} cell={high ? 110 : 190} seed={number(item.title)} {holes} glow={lit.now.lamp} />{/if}
<div class={['hero', { high }]} style:height="{high ? 'auto' : `${Math.max(600, tall)}px`}" style:--spot={lit.now.lamp} style:--on={lit.now.on} style:--live={lit.now.live[0]}>
  <div class="photo" style:left="{hole[0]}px" style:top="{hole[1]}px" style:width="{hole[2]}px" style:height="{hole[3]}px"><ArtistBackdrop more={desk.more} always whole>{#snippet empty()}<Ground shape={(w) => ({ kind: 'comb', cell: w / 7, seed: number(item.title), start: -0.3 })} glow={lit.now.lamp} lit={0.9} />{/snippet}</ArtistBackdrop></div>
  <div class="name" bind:clientWidth={room.w} bind:clientHeight={room.h}>{#if room.w}<Sculpt text={item.title} width={room.w} height={room.h} lines={3} most={190} bind:size={words} />{/if}</div>
  <div class="low">
    <div class="acts"><Acts {item} {page} {desk} start={!!(item.play || page?.header?.play || songs)} /></div>
    {#if songs && fits}<div class="plate"><Songs items={songs.items.slice(0, fits)} by={item.title} /></div>{/if}
  </div>
</div>
{#if page}<div class="after">
  {#each rest as s, n (n + s.title)}<Tiles section={s} tray={n % 2 === 0} />{/each}
  <Concerts more={desk.more} />
  {#if page.description}<p>{page.description}</p>{/if}
  {#if page.more}<button class="key word" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
</div>{/if}
</div>

<style>
  .page { position: relative; min-height: 100%; } .plate { padding: 9px 26px; border-radius: 34px; background: var(--face); box-shadow: var(--up); }
  .hero { position: relative; }
  .photo { position: absolute; border-radius: 48px; overflow: hidden; background: var(--floor); --photo-top: 18%; box-shadow: -3px -3px 7px var(--lo), 4px 4px 9px var(--hi); } .photo::after { content: ''; position: absolute; z-index: 3; inset: 0; border-radius: inherit; box-shadow: inset 11px 14px 24px #0e1626a6, inset -2px -2px 5px #ffffff80; pointer-events: none; }
  .name { position: absolute; left: var(--edge); top: 112px; width: 40cqw; height: 29cqh; display: grid; align-items: end; } .low { position: absolute; left: var(--edge); width: 41cqw; top: calc(112px + 31cqh); } .acts { margin-bottom: 20px; }
  /* Every part of the page is a plate of its own, and the threads are seen between them. */
  .after > :global(section), .after > p { margin-bottom: 44px; padding: 30px 34px 34px; border-radius: 44px; background: var(--face); box-shadow: var(--up-l); }
  .after { position: relative; padding: 40px var(--edge) calc(var(--dock) + 50px); } .after > p { max-width: 68ch; line-height: 1.55; white-space: pre-line; user-select: text; }
  .high { padding: calc(100px + 39cqh) var(--edge) 0; } .high .name, .high .low { position: static; width: auto; } .high .name { height: 17cqh; margin-bottom: 20px; }
</style>
