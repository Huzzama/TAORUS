<script lang="ts">
  import { untrack } from 'svelte';
  import type { Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { PageDesk } from '../../lib/pageview.svelte';
  import PageState from '../../kit/PageState.svelte';
  import Album from './Album.svelte';
  import Artist from './Artist.svelte';
  import Block from './Block.svelte';
  import Front from './Front.svelte';
  import { look } from './look.svelte';
  import { shape, type ShapeName } from './shapes';
  import Tiles from './Tiles.svelte';
  // One page, from its arrival to its end.
  let { places }: { places: WeakMap<object, number> } = $props();
  const desk = new PageDesk(), route = app.route, here = $derived(app.route === route);
  let tall = $state(0), wide = $state(0);
  const NAMES = { tracks: 'Songs', playlists: 'Playlists', albums: 'Albums', artists: 'Artists', mixes: 'Mixes', recent: 'Recent', videos: 'Videos' };
  // Each place has shapes of its own, so one knows where one is before reading.
  const MARKS: Record<string, [ShapeName, ShapeName]> = { tracks: ['pill', 'circle'], playlists: ['clover', 'square'], albums: ['cookie12', 'slant'], artists: ['flower', 'arch'], mixes: ['burst', 'pill'], recent: ['gem', 'circle'], videos: ['arch', 'burst'], search: ['sunny', 'pill'], explore: ['burst', 'clover'], home: ['cookie9', 'pill'], open: ['cookie6', 'slant'] };
  const fine = $derived(app.page.status !== 'error' && !app.provider.attention && app.provider.connection !== 'unreachable');
  const head = $derived(fine && route.view === 'open' ? desk.header : null);
  const record = $derived(head && ['album', 'playlist', 'mix'].includes(head.kind) && head.title ? head : null), artist = $derived(head?.kind === 'artist' ? head : null);
  const title = $derived(route.view === 'home' ? 'Home' : route.view === 'explore' ? 'Explore' : route.view === 'search' ? route.query || 'Browse' : route.view === 'library' ? NAMES[route.section] : route.view === 'open' ? (desk.page?.header?.title ?? route.item.title) : '');
  const first = $derived(route.view === 'home' ? [...new Map((desk.page?.sections ?? []).filter((s) => s.layout !== 'links').flatMap((s) => s.items).filter((i) => i.artwork && ['album', 'playlist', 'mix'].includes(i.kind)).map((i) => [i.title, i])).values()].slice(0, 6) : []);
  const marks = $derived(MARKS[route.view === 'library' ? route.section : route.view] ?? MARKS.open), band = $derived(Math.round(Math.max(150, Math.min(330, tall * 0.25))));
  $effect(() => { if (here && !record && !artist) look.page = null; });
  let settled = false;
  $effect(() => {
    if (settled || app.page.status !== 'ready') return;
    settled = true;
    const y = places.get(route), go = () => untrack(() => desk.pane)?.scrollTo(0, y ?? 0);
    if (y) { go(); requestAnimationFrame(go); }
  });
</script>

<div class="pane scroll" data-page bind:this={desk.pane} bind:clientHeight={tall} bind:clientWidth={wide} onscroll={(e) => { if (here && settled) places.set(route, e.currentTarget.scrollTop); }}>
  {#if record}{#key record.id}<Album item={record} page={desk.page} {desk} {tall} {wide} />{/key}
  {:else if artist}{#key artist.id}<Artist item={artist} page={desk.page} {desk} {tall} {wide} />{/key}
  {:else}
    {#if first.length > 3}<Front items={first} {tall} {wide} />
    {:else}<header class="top" style:height="{band}px"><i class="one" style:clip-path={shape(marks[0])}></i><i class="two" style:clip-path={shape(marks[1])}></i>{#if wide}<Block text={title} width={wide - 76 - band * 0.95} height={band - 64} lines={2} most={330} />{/if}</header>{/if}
    <div class="rest">
      {#if route.view === 'library' && app.provider.info.library.length > 1}<div class="group">{#each app.provider.info.library as s}<button class="btn" aria-current={s === route.section ? 'page' : undefined} onclick={() => app.go({ view: 'library', section: s })}>{NAMES[s]}</button>{/each}</div>{/if}
      {#if desk.page?.filters.length}<div class="group">{#each desk.page.filters as f}<button class="btn" aria-pressed={f.selected} onclick={() => app.useFilter(f)}>{f.label}</button>{/each}</div>{/if}
      <PageState skeleton={waiting}>
        {#snippet children(page: Page)}
          {#each page.sections as s, n (n + s.title)}{const f = $derived(desk.filterFor(page, s))}{#if s.items.length}<Tiles section={s} reel={route.view === 'home' && n % 2 === 0} whole={f ? () => app.useFilter(f) : null} />{/if}{/each}
          {#if page.description}<p class="text">{page.description}</p>{/if}
          {#if page.more}<button class="btn" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
        {/snippet}
      </PageState>
    </div>
  {/if}
</div>

{#snippet waiting()}<div class="wait" role="status" aria-label="Asking {app.provider.info.name}"><i></i></div>{/snippet}

<style>
  .pane { position: absolute; inset: 0; container-type: size; overflow-x: hidden; scrollbar-width: none; }
  .top { position: relative; display: flex; align-items: center; margin: 12px; padding: 0 26px; border-radius: 28px; overflow: hidden; background: var(--pri-c); color: var(--on-pri-c); } .top i { position: absolute; aspect-ratio: 1; animation: land 700ms var(--spatial) backwards; } @keyframes land { from { scale: 0; rotate: -90deg; } } .one { height: 118%; right: -3%; top: -28%; background: var(--pri); } .two { height: 62%; right: calc(-3% + 92px); bottom: -14%; background: var(--ter); animation-delay: 70ms !important; } .top > :global(.block) { position: relative; z-index: 1; }
  .rest { position: relative; padding: 26px 38px 60px; } .group { flex-wrap: wrap; margin-bottom: 34px; }
  .text { max-width: 64ch; padding: 10px 0 50px; line-height: 1.55; white-space: pre-line; user-select: text; }
  /* The one that waits changes its shape while it turns. */
  .wait { display: grid; place-items: center; height: 40cqh; animation: late 300ms 350ms backwards; } .wait i { width: 76px; height: 76px; background: var(--pri); animation: turn 2.6s var(--settle) infinite; } @keyframes turn { 0%, 100% { border-radius: 50%; rotate: 0deg; } 33% { border-radius: 22%; rotate: 120deg; } 66% { border-radius: 50% 50% 22% 22%; rotate: 240deg; } } @keyframes late { from { opacity: 0; } } :global(.still) :is(.wait i, .top i) { animation: none; }
  @container (max-width: 640px) { .rest { padding: 20px 18px 40px; } }
</style>
