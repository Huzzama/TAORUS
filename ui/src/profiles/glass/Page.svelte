<script lang="ts">
  import { untrack } from 'svelte';
  import type { Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { PageDesk } from '../../lib/pageview.svelte';
  import PageState from '../../kit/PageState.svelte';
  import Album from './Album.svelte';
  import Artist from './Artist.svelte';
  import Front from './Front.svelte';
  import { drops, look, NIGHT, PAPER } from './look.svelte';
  import Tiles from './Tiles.svelte';
  import Words from './Words.svelte';
  // One page, from its arrival to its end.
  let { places }: { places: WeakMap<object, number> } = $props();
  const desk = new PageDesk(), route = app.route, here = $derived(app.route === route);
  let tall = $state(0), wide = $state(0), top = $state<HTMLElement>(), down = 0;
  const NAMES = { tracks: 'Songs', playlists: 'Playlists', albums: 'Albums', artists: 'Artists', mixes: 'Mixes', recent: 'Recent', videos: 'Videos' };
  const fine = $derived(app.page.status !== 'error' && !app.provider.attention && app.provider.connection !== 'unreachable');
  const head = $derived(fine && route.view === 'open' ? desk.header : null);
  const record = $derived(head && ['album', 'playlist', 'mix'].includes(head.kind) && head.title ? head : null), artist = $derived(head?.kind === 'artist' ? head : null);
  const title = $derived(route.view === 'home' ? 'Home' : route.view === 'explore' ? 'Explore' : route.view === 'search' ? route.query || 'Browse' : route.view === 'library' ? NAMES[route.section] : route.view === 'open' ? (desk.page?.header?.title ?? route.item.title) : '');
  const first = $derived(route.view === 'home' ? [...new Map((desk.page?.sections ?? []).filter((s) => s.layout !== 'links').flatMap((s) => s.items).filter((i) => i.artwork && ['album', 'playlist', 'mix'].includes(i.kind)).map((i) => [i.title, i])).values()].slice(0, 5) : []);
  const front = $derived(first.length === 5);
  const room = route.view === 'search' || route.view === 'explore' ? NIGHT : PAPER;
  $effect(() => { if (here && !record && !artist) look.room = room; });
  // The drops hang beside the large word and leave with it when the page is scrolled.
  $effect(() => {
    const el = top;
    if (!here || record || artist || front) return;
    look.page = el ? { mol: () => drops(el, [[0.9, 0.34, 0.25], [0.825, 0.66, 0.14], [0.965, 0.82, 0.11], [0.775, 0.42, 0.07]], 0.3, down) } : {};
  });

  let settled = false;
  $effect(() => {
    if (settled || app.page.status !== 'ready') return;
    settled = true;
    const y = places.get(route), go = () => untrack(() => desk.pane)?.scrollTo(0, y ?? 0);
    if (y) { go(); requestAnimationFrame(go); }
  });
  $effect(() => { void desk.page; look.soil(500); });
  const scrolled = (pane: HTMLElement) => { if (app.route !== route) return; down = pane.scrollTop; look.soil(); if (settled) places.set(route, down); };
</script>

<div class="pane scroll" data-page bind:this={desk.pane} bind:clientHeight={tall} bind:clientWidth={wide} onscroll={(e) => scrolled(e.currentTarget)} style:--ground={room.ground} style:--ink={room.ink}>
  {#if record}{#key record.id}<Album item={record} page={desk.page} {desk} {tall} {wide} ride={() => down} />{/key}
  {:else if artist}{#key artist.id}<Artist item={artist} page={desk.page} {desk} {tall} {wide} ride={() => down} />{/key}
  {:else}
    {#if front}<Front items={first} {tall} {wide} ride={() => down} />
    {:else}<div class="top" bind:this={top}>{#if wide}<Words text={title} width={(wide - 100) * (wide < 800 ? 1 : 0.76)} height={tall * 0.25} lines={2} />{/if}</div>{/if}
    <div class="rest">
      {#if route.view === 'library' && app.provider.info.library.length > 1}<div class="places">{#each app.provider.info.library as s}<button aria-current={s === route.section ? 'page' : undefined} onclick={() => app.go({ view: 'library', section: s })}>{NAMES[s]}</button>{/each}</div>{/if}
      {#if desk.page?.filters.length}<div class="places">{#each desk.page.filters as f}<button aria-pressed={f.selected} onclick={() => app.useFilter(f)}>{f.label}</button>{/each}</div>{/if}
      <PageState skeleton={waiting}>
        {#snippet children(page: Page)}
          {#each page.sections as s, n (n + s.title)}{const f = $derived(desk.filterFor(page, s))}{#if s.items.length}<Tiles section={s} whole={f ? () => app.useFilter(f) : null} />{/if}{/each}
          {#if page.description}<p class="text">{page.description}</p>{/if}
          {#if page.more}<button class="further" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
        {/snippet}
      </PageState>
    </div>
  {/if}
</div>

{#snippet waiting()}<p class="wait">Asking {app.provider.info.name}</p>{/snippet}

<style>
  .pane { position: absolute; inset: 0; container-type: size; overflow-x: hidden; background: var(--ground); color: var(--ink); scrollbar-width: none;
    --line: color-mix(in srgb, var(--ink) 20%, transparent); --soft: color-mix(in srgb, var(--ink) 70%, var(--ground)); --muted: var(--soft); --text: var(--ink); --accent: var(--ink); --action: var(--ink); --on-action: var(--ground); --art-empty: color-mix(in srgb, var(--ink) 10%, transparent); --hover: color-mix(in srgb, var(--ink) 9%, transparent); --gutter: 0px; }
  .top { display: flex; align-items: flex-end; padding: 96px var(--edge) 0; min-height: 40cqh; } .rest { padding: 34px var(--edge) calc(var(--dock) + 60px); }
  .places { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 26px -16px; font-weight: 600; font-size: 18px; } .places button { padding: 9px 16px; border-radius: 99px; } .places button:hover { background: var(--hover); } .places [aria-current], .places [aria-pressed='true'], .places [aria-current]:hover { background: var(--ink); color: var(--ground); }
  .text { max-width: 64ch; padding: 10px 0 50px; line-height: 1.5; white-space: pre-line; user-select: text; } .further { padding: 13px 26px; border-radius: 99px; background: var(--ink); color: var(--ground); font-weight: 640; }
  .wait { font: 400 16px/1.5 'Geist Mono', monospace; animation: late 1ms 900ms backwards; } @keyframes late { from { opacity: 0; } }
</style>
