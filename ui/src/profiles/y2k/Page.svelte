<script lang="ts">
  import { untrack } from 'svelte';
  import type { TransitionConfig } from 'svelte/transition';
  import type { Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { PageDesk } from '../../lib/pageview.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import PageState from '../../kit/PageState.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Artist from './Artist.svelte';
  import { EXPLORE, HOME, LIBRARY, SEARCH } from './colour';
  import Home from './Home.svelte';
  import { look } from './look.svelte';
  import Mix from './Mix.svelte';
  import Record from './Record.svelte';
  import Shelf from './Shelf.svelte';
  // One page, from its arrival to its end. Records, artists and home are posters of their own. Others share a plain one.
  let { places }: { places: WeakMap<object, number> } = $props();
  const desk = new PageDesk(), route = app.route;
  const NAMES = { tracks: 'Songs', playlists: 'Playlists', albums: 'Albums', artists: 'Artists', mixes: 'Mixes', recent: 'Recently played', videos: 'Videos' };
  let tall = $state(0), wide = $state(0);
  const fine = $derived(app.page.status !== 'error' && !app.provider.attention && app.provider.connection !== 'unreachable');
  const head = $derived(fine && route.view === 'open' ? desk.header : null);
  const record = $derived(head && head.title && ['album', 'playlist', 'mix'].includes(head.kind) ? head : null);
  const artist = $derived(head && head.title && head.kind === 'artist' ? head : null);
  const home = $derived(fine && route.view === 'home' && desk.page?.sections.some((s) => s.items.length) ? desk.page : null);
  const name = $derived(route.view === 'home' ? 'Home' : route.view === 'explore' ? 'Explore' : route.view === 'search' ? route.query || 'Browse' : route.view === 'library' ? NAMES[route.section] : route.view === 'open' ? route.item.title : '');
  untrack(() => { look.page = route.view === 'library' ? LIBRARY : route.view === 'search' ? SEARCH : route.view === 'explore' ? EXPLORE : HOME; look.metal = {}; look.scrolled = false; });
  $effect(() => { if (app.route === route) look.plain = !artist && !home && (!record || wide < 1100 || tall < 690); });

  // A page of lists has blades at its upper edge, which leave with the title.
  $effect(() => {
    const el = desk.pane, k = tall / 1080;
    if (app.route === route && look.plain && !record && el && wide > 900) look.metal = { right: { name: 'wingRight', at: () => (el.scrollTop > tall ? null : { x: wide + 250 * k, y: -430 * k - el.scrollTop, scale: k }) } };
  });

  let settled = false;
  $effect(() => {
    if (settled || app.page.status !== 'ready') return;
    settled = true;
    const y = places.get(route);
    if (!y) return;
    const go = () => untrack(() => desk.pane)?.scrollTo(0, y);
    go(); requestAnimationFrame(go);
  });
  function scrolled(pane: HTMLElement) {
    if (app.route !== route) return;
    look.scrolled = pane.scrollTop > 4;
    look.stir();
    if (settled) places.set(route, pane.scrollTop);
  }
  /** The old page gives way at once and takes no more clicks. */
  function away(el: HTMLElement): TransitionConfig { el.inert = true; return { duration: 150, css: (t) => `opacity: ${t}` }; }
</script>

<div class="pane scroll" data-page out:away bind:this={desk.pane} bind:clientHeight={tall} bind:clientWidth={wide} onscroll={(e) => scrolled(e.currentTarget)}>
  {#if record}{#key record.id}<Record item={record} page={desk.page} {desk} {wide} {tall} />{/key}
  {:else if artist}{#key artist.id}<Artist item={artist} page={desk.page} {desk} {wide} {tall} />{/key}
  {:else if home}<Home page={home} {wide} {tall} />
  {:else}
    <div class="plain">
      <PageState skeleton={waiting}>
        {#snippet children(page: Page)}
          {const h = $derived(page.header)}
          <div class="head">{#if h?.artwork}<span class="face"><Artwork item={h} size={640} /></span>{/if}<Mix text={h?.title ?? name} width={wide * (h?.artwork ? 0.58 : 0.78)} height={tall * 0.27} /></div>
          {#if h}<div class="acts">{#if h.play}<button class="go" onclick={() => desk.press(page)}><Icon name={desk.playsHere(page) ? 'pause' : 'play'} size={24} />{desk.playsHere(page) ? 'Pause' : 'Play'}</button>{/if}<SaveButton item={h} size={24} /><button aria-label="More for {h.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: h })}><Icon name="more" size={24} /></button></div>{/if}
          {#if route.view === 'library' && app.provider.info.library.length > 1}<div class="filters">{#each app.provider.info.library as s}<button aria-pressed={route.section === s} onclick={() => app.go({ view: 'library', section: s })}>{NAMES[s]}</button>{/each}</div>{/if}
          {#if page.filters.length}<div class="filters">{#each page.filters as f}<button aria-pressed={f.selected} onclick={() => app.useFilter(f)}>{f.label}</button>{/each}</div>{/if}
          {#each page.sections as s, n (n + s.title)}{#if s.items.length}{const f = $derived(desk.filterFor(page, s))}<Shelf section={s} whole={f ? () => app.useFilter(f) : null} />{/if}{/each}
          {#if page.description}<p class="text">{page.description}</p>{/if}
          {#if page.more}<button class="further" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
        {/snippet}
      </PageState>
    </div>
  {/if}
</div>

{#snippet waiting()}<Mix text={name} width={wide * 0.86} height={tall * 0.27} /><p class="wait">Asking {app.provider.info.name}</p>{/snippet}

<style>
  .pane { position: absolute; inset: 0; container-type: size; overflow-x: hidden; scrollbar-color: color-mix(in srgb, currentColor 46%, transparent) transparent; }
  .plain { display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(36px, 5cqh, 72px); padding: calc(var(--head) + 20px) var(--edge) calc(300px * var(--dock)); }
  .head { display: flex; align-items: center; gap: 4cqw; } .face { flex: none; width: 24cqw; }
  .acts { display: flex; align-items: center; gap: 6px; } .acts button { padding: 10px; } .acts button:hover { background: var(--hover); }
  .acts .go, .acts .go:hover { display: flex; align-items: center; gap: 10px; padding: 12px 30px 12px 24px; font-weight: 800; font-size: 21px; background: var(--accent); color: var(--on-accent); clip-path: polygon(14px 0, 100% 0, calc(100% - 14px) 100%, 0 100%); }
  .filters { display: flex; flex-wrap: wrap; gap: 6px; font-weight: 700; font-size: 18px; } .filters button { padding: 8px 20px; clip-path: polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%); } .filters button:hover { background: var(--hover); } .filters [aria-pressed='true'], .filters [aria-pressed='true']:hover { background: var(--accent); color: var(--on-accent); }
  .text { max-width: 64ch; font-size: 18px; line-height: 1.5; white-space: pre-line; user-select: text; }
  .wait { margin-top: 20px; font: 500 15px/1.5 'Martian Mono Variable', monospace; animation: late 200ms 900ms backwards; } @keyframes late { from { opacity: 0; } }
  .further { justify-self: start; font-weight: 800; padding: 11px 26px; background: var(--accent); color: var(--on-accent); clip-path: polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%); }
</style>
