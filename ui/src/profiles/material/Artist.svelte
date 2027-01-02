<script lang="ts">
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { isTrack } from '../../lib/format';
  import type { PageDesk } from '../../lib/pageview.svelte';
  import ArtistBackdrop from '../../kit/ArtistBackdrop.svelte';
  import Concerts from '../../kit/Concerts.svelte';
  import Acts from './Acts.svelte';
  import Block from './Block.svelte';
  import { look, Seed } from './look.svelte';
  import { pick, shape } from './shapes';
  import Songs from './Songs.svelte';
  import Tiles from './Tiles.svelte';
  // An artist: a slanted cut through the sheet. The photograph fills its side of it, natural and with nothing on top,
  // and the name fills the other side.
  let { item, page, desk, tall, wide }: { item: Item; page: Page | null; desk: PageDesk; tall: number; wide: number } = $props();
  const route = app.route, high = $derived(wide < 820), seed = new Seed(() => item.artwork);
  $effect(() => { if (app.route === route) look.page = seed.now; });
  const songs = $derived(page?.sections.find((s) => s.layout === 'list' && s.items.length > 0 && s.items.every(isTrack))), FEW = 5;
  const rest = $derived(page?.sections.filter((s) => s.items.length && (s !== songs || s.items.length > FEW)) ?? []);
  const hero = $derived(Math.round(Math.max(430, tall * 0.68)));
</script>

<div class={['hero', { high }]} style:--hero="{hero}px">
  <i class="one"></i><i class="two"></i>
  <div class="photo"><div class="inner"><ArtistBackdrop more={desk.more} always whole>{#snippet empty()}<span class="none"><i style:clip-path={shape(pick(item.title, ['flower', 'sunny', 'cookie9', 'clover'] as const))}></i></span>{/snippet}</ArtistBackdrop></div></div>
  <i class="mark" style:clip-path={shape(pick(item.title, ['sunny', 'flower', 'cookie9', 'burst', 'clover'] as const))}></i>
  <div class="name">{#if wide}<Block text={item.title} width={high ? wide - 48 : Math.max(160, (wide - 24) * 0.5 - 104 - hero * 0.07)} height={high ? 150 : hero - 240} lines={4} most={300} />{/if}</div>
  <div class="acts"><Acts {item} {page} {desk} start={!!(item.play || page?.header?.play || songs)} /></div>
</div>
{#if page}<div class="after">
  {#if songs}<div class="pair"><section><h2>{songs.title || 'Songs'}</h2><Songs items={songs.items.slice(0, FEW)} by={item.title} /></section></div>{/if}
  {#each rest as s, n (n + s.title)}<Tiles section={s} reel={n % 2 === 0} />{/each}
  <Concerts more={desk.more} />
  {#if page.description}<p>{page.description}</p>{/if}
  {#if page.more}<button class="btn" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
</div>{/if}

<style>
  .hero { position: relative; height: var(--hero); margin: 12px; border-radius: 28px; overflow: hidden; background: var(--pri-c); color: var(--on-pri-c); }
  /* The cut leans like the panels of the first page. Two bands of colour go along it. */
  .photo { position: absolute; inset: 0 -12% 0 50%; transform: skewX(-8deg); overflow: hidden; background: var(--c4); animation: slide 620ms var(--settle); } .inner { position: absolute; inset: 0 11% 0 -10%; transform: skewX(8deg); --photo-top: 20%; }
  .one, .two { position: absolute; top: 0; bottom: 0; transform: skewX(-8deg); animation: slide 620ms var(--settle); } .one { left: calc(50% - 64px); width: 40px; background: var(--pri); } .two { left: calc(50% - 24px); width: 24px; background: var(--ter); } @keyframes slide { from { translate: 60% 0; opacity: 0; } }
  .mark { position: absolute; left: -5cqw; top: -7cqw; width: 23cqw; aspect-ratio: 1; background: var(--pri); animation: land 700ms var(--spatial) backwards; } @keyframes land { from { scale: 0; rotate: -90deg; } } .name { position: absolute; left: 26px; bottom: 122px; } .acts { position: absolute; left: 26px; bottom: 28px; } .none { display: grid; place-items: center; width: 100%; height: 100%; background: var(--ter-c); } .none i { width: 46%; aspect-ratio: 1; background: var(--ter); }
  .after { padding: 26px 38px 50px; } .after > p { max-width: 68ch; line-height: 1.55; white-space: pre-line; user-select: text; } .pair { margin-bottom: 52px; } h2 { font-size: clamp(26px, 2.5cqw, 46px); font-weight: 860; font-stretch: 130%; letter-spacing: -0.035em; line-height: 1.02; margin-bottom: 18px; }
  .high { height: auto; padding: 72cqw 14px 22px; } .high .photo { inset: 0 0 auto; height: 68cqw; transform: none; } .high .inner { inset: 0; transform: none; } .high .mark, .high .one, .high .two { display: none; } .high .name, .high .acts { position: static; margin-top: 14px; } .high + .after { padding: 22px 18px; } :global(.still) :is(.photo, .mark, .one, .two) { animation: none; }
</style>
