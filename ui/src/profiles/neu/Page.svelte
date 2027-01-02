<script lang="ts">
  import { untrack } from 'svelte';
  import type { Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { PageDesk } from '../../lib/pageview.svelte';
  import PageState from '../../kit/PageState.svelte';
  import Album from './Album.svelte';
  import Artist from './Artist.svelte';
  import { PORCELAIN } from './colour';
  import Front from './Front.svelte';
  import Ground from './Ground.svelte';
  import { look } from './look.svelte';
  import Sculpt from './Sculpt.svelte';
  import Tiles from './Tiles.svelte';
  // One page, from its arrival to its end.
  let { places }: { places: WeakMap<object, number> } = $props();
  const desk = new PageDesk(), route = app.route, here = $derived(app.route === route);
  let tall = $state(0), wide = $state(0);
  const NAMES = { tracks: 'Songs', playlists: 'Playlists', albums: 'Albums', artists: 'Artists', mixes: 'Mixes', recent: 'Recent', videos: 'Videos' };
  const fine = $derived(app.page.status !== 'error' && !app.provider.attention && app.provider.connection !== 'unreachable');
  const head = $derived(fine && route.view === 'open' ? desk.header : null);
  const record = $derived(head && ['album', 'playlist', 'mix'].includes(head.kind) && head.title ? head : null), artist = $derived(head?.kind === 'artist' ? head : null);
  const title = $derived(route.view === 'home' ? 'Home' : route.view === 'explore' ? 'Explore' : route.view === 'search' ? route.query || 'Browse' : route.view === 'library' ? NAMES[route.section] : route.view === 'open' ? (desk.page?.header?.title ?? route.item.title) : '');
  const first = $derived(route.view === 'home' ? [...new Map((desk.page?.sections ?? []).filter((s) => s.layout !== 'links').flatMap((s) => s.items).filter((i) => i.artwork && ['album', 'playlist', 'mix'].includes(i.kind)).map((i) => [i.title, i])).values()].slice(0, 5) : []);
  const front = $derived(first.length === 5), seeks = route.view === 'search' || route.view === 'explore';
  $effect(() => { if (here && !record && !artist) look.room = PORCELAIN; });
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
    {#if front}<Front items={first} {tall} {wide} />
    {:else}<div class={['top', { seeks }]}>{#if seeks}<div class="field"><Ground shape={(w) => ({ kind: 'comb', cell: Math.max(64, Math.min(104, w / 9)), seed: 31, start: 0.02 })} glow={look.song.lamp} lit={0.5} /></div>{/if}
      {#if wide}<Sculpt text={title} way={seeks ? 'rise' : 'down'} width={(wide - 100) * (seeks ? 0.62 : 0.94)} height={tall * (seeks ? 0.24 : 0.2)} lines={2} most={seeks ? 190 : 210} />{/if}</div>{/if}
    <div class="rest">
      {#if route.view === 'library' && app.provider.info.library.length > 1}<div class="row">{#each app.provider.info.library as s}<button class="key word" aria-current={s === route.section ? 'page' : undefined} onclick={() => app.go({ view: 'library', section: s })}>{NAMES[s]}</button>{/each}</div>{/if}
      {#if desk.page?.filters.length}<div class="row">{#each desk.page.filters as f}<button class="key word" aria-pressed={f.selected} onclick={() => app.useFilter(f)}>{f.label}</button>{/each}</div>{/if}
      <PageState skeleton={waiting}>
        {#snippet children(page: Page)}
          {#each page.sections as s, n (n + s.title)}{const f = $derived(desk.filterFor(page, s))}{#if s.items.length}<Tiles section={s} tray={route.view === 'home' && n % 2 === 0} whole={f ? () => app.useFilter(f) : null} />{/if}{/each}
          {#if page.description}<p class="text">{page.description}</p>{/if}
          {#if page.more}<button class="key word" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
        {/snippet}
      </PageState>
    </div>
  {/if}
</div>

{#snippet waiting()}<div class="wait" role="status" aria-label="Asking {app.provider.info.name}">{#each { length: 6 } as _}<i></i>{/each}</div>{/snippet}

<style>
  .pane { position: absolute; inset: 0; container-type: size; overflow-x: hidden; scrollbar-width: none; }
  .top { position: relative; display: flex; align-items: flex-end; padding: 112px var(--edge) 0; min-height: 30cqh; } .seeks { min-height: 42cqh; } .top > :global(.sculpt) { z-index: 1; } .field { position: absolute; inset: 0 0 -60px 44%; -webkit-mask: linear-gradient(#000 70%, #0000); mask: linear-gradient(#000 70%, #0000); }
  .rest { position: relative; padding: 38px var(--edge) calc(var(--dock) + 50px); } .row { display: flex; flex-wrap: wrap; gap: 14px 16px; margin-bottom: 38px; }
  .text { max-width: 64ch; padding: 10px 0 50px; line-height: 1.55; white-space: pre-line; user-select: text; }
  .wait { display: grid; grid-template-columns: repeat(6, 1fr); gap: 30px; animation: late 300ms 350ms backwards; } .wait i { aspect-ratio: 1; border-radius: 26px; background: var(--floor); box-shadow: var(--in); } @keyframes late { from { opacity: 0; } }
</style>
