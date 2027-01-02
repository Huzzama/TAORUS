<script lang="ts">
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { isTrack } from '../../lib/format';
  import type { PageDesk } from '../../lib/pageview.svelte';
  import ArtistBackdrop from '../../kit/ArtistBackdrop.svelte';
  import Concerts from '../../kit/Concerts.svelte';
  import Icon from '../../kit/Icon.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Liquid from './Liquid.svelte';
  import { drops, look, number, PAPER, PEARL } from './look.svelte';
  import Songs from './Songs.svelte';
  import Tiles from './Tiles.svelte';
  import Words from './Words.svelte';
  // An artist: the photograph, as it is, in one large pane. Only the rim of the pane bends it. Nothing here can find a
  // face, so the drops keep to the side of the name and never lie on the picture.
  let { item, page, desk, tall, wide, ride }: { item: Item; page: Page | null; desk: PageDesk; tall: number; wide: number; ride: () => number } = $props();
  const route = app.route, high = $derived(wide < tall * 1.05 || wide < 860);
  const photo = $derived(desk.more.still);
  $effect(() => { void photo; look.soil(900); });
  const songs = $derived(page?.sections.find((s) => s.layout === 'list' && s.items.length > 0 && s.items.every(isTrack))), here = $derived(!!page && desk.playsHere(page));
  const fits = $derived(high ? 3 : Math.max(0, Math.min(5, Math.floor((tall * 0.58 - 210) / 57)))), rest = $derived(page?.sections.filter((s) => s.items.length && (s !== songs || s.items.length > fits)) ?? []);
  let pane = $state<HTMLElement>(), hero = $state<HTMLElement>(), room = $state({ w: 0, h: 0 });
  $effect(() => {
    const p = pane, h = hero, tip = high;
    if (!p || !h || app.route !== route) return;
    look.room = PAPER;
    look.page = {
      slab: () => { const r = p.getBoundingClientRect(); return [{ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2 - 34, h: r.height / 2 - 34, r: 50, deep: 32, pane: true, melt: 50, ride: ride() }]; },
      mol: () => drops(h, tip ? [] : [[0.395, 0.155, 0.055], [0.345, 0.255, 0.034], [0.385, 0.33, 0.02]], 0.05, ride()),
    };
  });
</script>

<div class={['hero', { high }]} bind:this={hero} style:height="{Math.max(600, tall)}px">
  <div class="photo" bind:this={pane} data-lens={photo ? 'picture' : undefined} data-src={photo} data-top="0.18"><ArtistBackdrop more={desk.more} always whole>{#snippet empty()}<Liquid tint={PEARL} seed={number(item.title)} />{/snippet}</ArtistBackdrop></div>
  <div class="name" bind:clientWidth={room.w} bind:clientHeight={room.h}>{#if room.w}<Words text={item.title} width={room.w} height={room.h} lines={3} />{/if}</div>
  <div class="low">
    <div class="acts">{#if page && (item.play || page.header?.play || songs)}<button class="go" onclick={() => desk.press(page)}><Icon name={here ? 'pause' : 'play'} size={22} />{here ? 'Pause' : 'Play'}</button>{/if}<SaveButton {item} size={22} /><button aria-label="More for {item.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item })}><Icon name="more" size={22} /></button></div>
    {#if songs && fits}<Songs items={songs.items.slice(0, fits)} by={item.title} />{/if}
  </div>
</div>
{#if page}<div class="after">
  {#each rest as s, n (n + s.title)}<Tiles section={s} />{/each}
  <Concerts more={desk.more} />
  {#if page.description}<p>{page.description}</p>{/if}
  {#if page.more}<button class="further" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
</div>{/if}

<style>
  .hero { position: relative; } .photo { position: absolute; inset: 36px 36px calc(var(--dock) + 30px) 44cqw; border-radius: 62px; overflow: hidden; background: var(--art-empty); } .photo { --photo-top: 18%; }
  .name { position: absolute; left: var(--edge); top: 96px; width: 37cqw; height: 31cqh; } .low { position: absolute; left: var(--edge); width: 38cqw; top: calc(96px + 33cqh); }
  .acts { display: flex; align-items: center; gap: 4px; margin-bottom: 14px; } .acts button { padding: 12px; border-radius: 50%; } .acts button:hover { background: var(--hover); } .acts .go, .acts .go:hover { display: flex; align-items: center; gap: 9px; margin-right: 6px; padding: 13px 26px 13px 19px; border-radius: 99px; background: var(--ink); color: var(--ground); font-size: 19px; font-weight: 700; }
  .after { padding: 50px var(--edge) calc(var(--dock) + 60px); } .after p { max-width: 62ch; line-height: 1.55; white-space: pre-line; user-select: text; } .further { padding: 13px 26px; border-radius: 99px; background: var(--ink); color: var(--ground); font-weight: 640; }
  .high .photo { inset: 84px 18px 52% 18px; } .high .name { top: 49%; width: calc(100% - 2 * var(--edge)); height: 15cqh; } .high .low { top: 65%; width: calc(100% - 2 * var(--edge)); }
</style>
