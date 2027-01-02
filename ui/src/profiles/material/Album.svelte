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
  import Block from './Block.svelte';
  import { look, Seed } from './look.svelte';
  import { pick, shape, type ShapeName } from './shapes';
  import Songs from './Songs.svelte';
  import Tiles from './Tiles.svelte';
  // A record: a poster in the colours of its cover. The name fills the head of the sheet from edge to edge, a large shape
  // stands behind the sleeve, and the songs run down beside it.
  let { item, page, desk, tall, wide }: { item: Item; page: Page | null; desk: PageDesk; tall: number; wide: number } = $props();
  const route = app.route, seed = new Seed(() => item.artwork);
  $effect(() => { if (app.route === route) look.page = seed.now; });
  const view = $derived(page && albumView(page)), rows = $derived(page ? lead(page) : null), listed = $derived(rows?.items ?? []);
  const by = $derived(item.artists.map((a) => a.name).join(', ') || null);
  const form = $derived(page ? (view ? view.form : formOf(page, item)) : ''), facts = $derived(!page ? [] : view ? once([view.about.join(', '), view.size, view.released, item.quality ? (/\d|\s/.test(item.quality) ? item.quality : `Quality: ${item.quality}`) : '']) : once(page.facts.filter((f) => !legal(f))));
  const high = $derived(wide < 820), start = $derived(!!page && (!!item.play || listed.some((i) => i.play)));
  const others = $derived(page?.sections.filter((s) => s !== rows && s.items.length) ?? []), t = $derived(parts(item.title)), band = $derived(Math.round(Math.max(170, Math.min(400, tall * 0.3))));
  const BACKS: ShapeName[] = ['cookie9', 'sunny', 'flower', 'cookie4', 'burst', 'clover', 'gem'];
</script>

<div class={['record', { high }]}>
  <header style:height="{band}px">{#if wide}<Block text={t.main} width={wide - 76} height={band - 52} lines={3} most={380} />{/if}</header>
  <div class="left">
    <i class={['back', { on: app.playing && page && desk.playsHere(page) }]} style:clip-path={shape(pick(item.title, BACKS))}></i>
    {#if form}<span class="label" aria-hidden="true">{form}</span>{/if}
    {#if item.artwork || app.collages(item)}<div class="sleeve"><Artwork {item} size={1000} wide={!!page?.album?.video} />{#if item.motion && app.settings.movingCovers}{#key item.motion}<Moving list={item.motion} />{/key}{/if}</div>{/if}
  </div>
  <div class="side">
    <p class="by">{#if by || item.subtitle}<Links {item} />{/if}</p>{#if t.aside}<p class="aside">{t.aside}</p>{/if}
    <ul>{#if form}<li>{form}</li>{/if}{#each facts as f}{#if f}<li>{f}</li>{/if}{/each}</ul>
    <div class="acts"><Acts {item} {page} {desk} {start} shuffle /></div>
    {#if rows}<Songs items={listed} {by} playlist={app.editing} drag={app.editing ? desk.drag : null} />{/if}
    {#if page?.more}<button class="btn further" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
    {#if page?.description}<p class="text">{page.description}</p>{/if}
    {#if view?.rights.length}<p class="rights">{view.rights.join(' ')}</p>{/if}
  </div>
</div>
{#if others.length}<div class="more">{#each others as s, n (n + s.title)}<Tiles section={s} reel={n % 2 === 0} />{/each}</div>{/if}

<style>
  .record { display: grid; grid-template: auto 1fr / 44% minmax(0, 1fr); min-height: 100%; } header { grid-column: 1 / -1; display: flex; align-items: center; margin: 12px 12px 0; padding: 0 26px; border-radius: 28px; background: var(--pri-c); color: var(--on-pri-c); overflow: hidden; }
  .left { position: sticky; top: 0; align-self: start; display: grid; place-items: center; height: min(100cqh, 46cqw); min-height: 320px; overflow: clip; overflow-clip-margin: 20px; } .back { position: absolute; width: min(94%, 90cqh); aspect-ratio: 1; background: var(--pri); animation: land 800ms var(--spatial) backwards, turn 90s linear infinite paused; } .back.on { animation-play-state: running; } @keyframes land { from { scale: 0.3; opacity: 0; } } @keyframes turn { to { rotate: 1turn; } }
  .sleeve { position: relative; width: min(64%, 62cqh); aspect-ratio: 1; display: grid; align-items: center; border-radius: 30px; --art-radius: 30px; overflow: clip; animation: put 620ms 80ms var(--spatial) backwards; } @keyframes put { from { opacity: 0; transform: translateY(60px) rotate(-5deg); } }
  /* The kind of record on a tape, glued over the corner. */
  .label { position: absolute; z-index: 2; left: 9%; bottom: 13%; rotate: -8deg; padding: 7px 18px 8px; border-radius: 10px; background: var(--ter); color: var(--on-ter); font-size: clamp(20px, 2cqw, 36px); font-weight: 880; font-stretch: 145%; letter-spacing: -0.03em; line-height: 1; }
  .side { padding: 30px 38px 40px 14px; min-width: 0; } .by { font-size: clamp(24px, 2.5cqw, 46px); font-weight: 800; font-stretch: 112%; letter-spacing: -0.03em; line-height: 1.06; } .aside { margin-top: 8px; font-weight: 560; color: var(--on-var); }
  ul { display: flex; flex-wrap: wrap; gap: 6px; margin: 16px 0 24px; } li { padding: 6px 14px; border-radius: 10px; background: var(--sec-c); color: var(--on-sec-c); font-size: 14.5px; font-weight: 600; } .acts { margin-bottom: 26px; } .further { margin-top: 18px; }
  .text { margin: 36px 0 0; line-height: 1.55; max-width: 60ch; white-space: pre-line; user-select: text; } .rights { margin: 20px 0 0; color: var(--on-var); font-size: 14.5px; } .more { padding: 30px 38px 40px; }
  .high { display: block; } .high .left { position: relative; height: 74cqw; max-height: 60cqh; margin-top: 12px; } .high .side { padding: 24px 18px 30px; } .high .sleeve { width: min(50cqw, 40cqh); } .high .back { width: min(74cqw, 60cqh); } .high .label { left: calc(50% - min(40cqw, 32cqh)); } .high + .more { padding: 20px 18px; } :global(.still) :is(.back, .sleeve) { animation: none; }
</style>
