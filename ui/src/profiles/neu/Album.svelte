<script lang="ts">
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { albumView, formOf } from '../../lib/album';
  import { once } from '../../lib/facts';
  import { lead, legal } from '../../lib/pages';
  import type { PageDesk } from '../../lib/pageview.svelte';
  import { parts } from '../../lib/title';
  import Artwork from '../../kit/Artwork.svelte';
  import Links from '../../kit/Links.svelte';
  import Moving from '../../kit/Moving.svelte';
  import Acts from './Acts.svelte';
  import { Lit, look } from './look.svelte';
  import Sculpt from './Sculpt.svelte';
  import Songs from './Songs.svelte';
  import Tiles from './Tiles.svelte';
  // A record: its sleeve lies in a bed that was cut for it, lit from below in the colour of the cover. Its name rises
  // letter by letter: each one is sunk at its head and stands at its foot. The songs are long keys at the right.
  let { item, page, desk, tall, wide }: { item: Item; page: Page | null; desk: PageDesk; tall: number; wide: number } = $props();
  const route = app.route, lit = new Lit(() => item.artwork);
  $effect(() => { if (app.route === route) look.room = lit.now.room; });
  const view = $derived(page && albumView(page)), rows = $derived(page ? lead(page) : null), listed = $derived(rows?.items ?? []);
  const by = $derived(item.artists.map((a) => a.name).join(', ') || null);
  const facts = $derived(!page ? [] : view ? once([[view.form, ...view.about].join(', '), view.size, view.released, item.quality ? (/\d|\s/.test(item.quality) ? item.quality : `Quality: ${item.quality}`) : '']) : once([formOf(page, item), ...page.facts.filter((f) => !legal(f))]));
  const high = $derived(wide < tall * 1.05 || wide < 860), start = $derived(!!page && (!!item.play || listed.some((i) => i.play)));
  const others = $derived(page?.sections.filter((s) => s !== rows && s.items.length) ?? []), t = $derived(parts(item.title));
  let room = $state({ w: 0, h: 0 });
</script>

<div class={['record', { high }]} style:--spot={lit.now.lamp} style:--on={lit.now.on} style:--live={lit.now.live[0]} style:--high="{Math.max(600, tall)}px">
  <div class="left">
    <div class="title" bind:clientWidth={room.w} bind:clientHeight={room.h}>{#if room.w}<Sculpt text={t.main} way="tilt" width={room.w} height={room.h} lines={3} most={220} glow={lit.now.lamp} lit={0.25} />{/if}</div>
    {#if item.artwork || app.collages(item)}<div class="bed"><div class="sleeve"><Artwork {item} size={1000} wide={!!page?.album?.video} />{#if item.motion && app.settings.movingCovers}{#key item.motion}<Moving list={item.motion} />{/key}{/if}</div></div>{/if}
  </div>
  <div class="side">
    <p class="by">{#if by || item.subtitle}<Links {item} />{/if}</p>{#if t.aside}<p>{t.aside}</p>{/if}
    <ul>{#each facts as f}<li>{f}</li>{/each}</ul>
    <div class="acts"><Acts {item} {page} {desk} {start} shuffle /></div>
    {#if rows}<Songs items={listed} {by} playlist={app.editing} drag={app.editing ? desk.drag : null} />{/if}
    {#if page?.more}<button class="key word further" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
    {#if page?.description}<p class="text">{page.description}</p>{/if}
    {#if view?.rights.length}<p class="rights">{view.rights.join(' ')}</p>{/if}
  </div>
</div>
{#if others.length}<div class="more">{#each others as s, n (n + s.title)}<Tiles section={s} tray={n % 2 === 0} />{/each}</div>{/if}

<style>
  .record { display: grid; grid-template-columns: 50cqw minmax(0, 1fr); min-height: 100%; }
  .left { position: sticky; top: 0; height: var(--high); } .title { position: absolute; left: var(--edge); right: 1cqw; top: 104px; height: calc(var(--high) * 0.24); }
  .bed { position: absolute; left: var(--edge); bottom: calc(var(--dock) + 30px); width: min(40cqw, var(--high) * 0.76 - 286px); padding: 22px; border-radius: 44px; background: linear-gradient(145deg, color-mix(in srgb, var(--spot) 62%, #0a1020), var(--spot) 75%); box-shadow: inset 9px 11px 20px #0007, inset -5px -5px 12px #ffffff59, -5px -5px 12px var(--hi), 5px 6px 12px var(--lo); transition: background 420ms; }
  .sleeve { position: relative; aspect-ratio: 1; --art-radius: 26px; border-radius: 26px; overflow: clip; box-shadow: 10px 14px 26px #0008, 2px 3px 5px #0006; display: grid; align-items: center; }
  .side { padding: 112px var(--edge) calc(var(--dock) + 40px) 2.5cqw; min-width: 0; } .by { font-size: clamp(23px, 1.9cqw, 44px); font-weight: 720; letter-spacing: -0.035em; line-height: 1.12; }
  ul { display: flex; flex-wrap: wrap; gap: 2px 20px; margin: 9px 0 26px; color: var(--soft); } .acts { margin-bottom: 30px; } .further { margin-top: 20px; }
  .text { margin: 40px 0 0; line-height: 1.55; max-width: 60ch; white-space: pre-line; user-select: text; } .rights { margin: 22px 0 0; color: var(--soft); font-size: 14.5px; } .more { position: relative; padding: 20px var(--edge) calc(var(--dock) + 40px); }
  .high { display: block; } .high .left { position: relative; height: calc(var(--high) * 0.66); } .high .title { height: calc(var(--high) * 0.17); right: var(--edge); } .high .bed { bottom: 0; width: min(70cqw, var(--high) * 0.36); } .high .side { padding: 34px var(--edge) calc(var(--dock) + 40px); }
</style>
