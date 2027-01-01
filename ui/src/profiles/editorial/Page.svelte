<script lang="ts">
  import { untrack } from 'svelte';
  import type { Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { isTrack, isVideos } from '../../lib/format';
  import { PageDesk } from '../../lib/pageview.svelte';
  import PageState from '../../kit/PageState.svelte';
  import Album from './Album.svelte';
  import Artist from './Artist.svelte';
  import Front from './Front.svelte';
  import { leave } from './flight';
  import Index from './Index.svelte';
  import { look } from './look.svelte';
  import Register from './Register.svelte';
  import { away } from './moves';
  // One page, from its arrival to its end. For a moment two of them stand, and only the new one listens.
  // Home, records and artists open with a whole window of colour. What is for finding things stands on paper.
  const desk = new PageDesk();
  let tall = $state(0), across = $state(0), around = $state(0);
  $effect(() => { look.bar = around - across; });
  const NAMES = { tracks: 'Songs', playlists: 'Playlists', albums: 'Albums', artists: 'Artists', mixes: 'Mixes', recent: 'Recently played', videos: 'Videos' };
  let { by, flown, places }: { by: () => number; flown: boolean; places: WeakMap<object, number> } = $props();
  /** It stays this page while it leaves. */
  const route = app.route, turned = untrack(() => by());
  /** What was pressed is shown at once. A page that could not be loaded says so instead. */
  const record = $derived.by(() => {
    const h = desk.header;
    if (!h || !['album', 'playlist', 'mix'].includes(h.kind) || app.page.status === 'error' || app.provider.attention || app.provider.connection === 'unreachable') return null;
    return h.title ? h : null;
  });
  const artist = $derived(!record && desk.header?.kind === 'artist' && app.page.status !== 'error' && !app.provider.attention && app.provider.connection !== 'unreachable' ? desk.header : null);
  /** What the service puts first on Home is the cover of the issue, if it has pictures for it. */
  const front = $derived(route.view === 'home' ? (desk.page?.sections.find((s) => s.layout !== 'list' && s.layout !== 'links' && s.items.length > 2 && s.items.slice(0, 3).every((i) => i.artwork && !isTrack(i))) ?? null) : null);
  const coloured = $derived(!!record || !!artist || !!front);
  const name = $derived(route.view === 'home' ? 'Home' : route.view === 'explore' ? 'Explore' : route.view === 'search' ? route.query || 'Browse' : route.view === 'library' ? NAMES[route.section] : '');

  const title = $derived(desk.page?.header?.title || name || (route.view === 'open' ? route.item.title : ''));

  // Back means back to the same place.
  let settled = false;
  $effect(() => {
    if (settled || app.page.status !== 'ready') return;
    settled = true;
    const y = places.get(route);
    if (!y) return;
    // At once, so that a cover on its way back knows where its place is, and again when everything has its height.
    const go = () => untrack(() => desk.pane)?.scrollTo(0, y);
    go(); requestAnimationFrame(go);
  });
  function scrolled(pane: HTMLElement) {
    if (app.route !== route) return;
    look.scrolled = pane.scrollTop > 4;
    look.past = coloured && (pane.querySelector('[data-field]')?.getBoundingClientRect().bottom ?? 999) < 72;
    if (settled) places.set(route, pane.scrollTop);
  }
  /** Remembers which cover was pressed, before its page opens. */
  function pressed(e: MouseEvent) {
    const hit = (e.target as HTMLElement).closest<HTMLElement>('[data-from]');
    if (hit) leave(hit.dataset.from!, hit.parentElement?.querySelector<HTMLElement>('[data-cover]'));
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class={['pane scroll', { flown }]} data-page out:away={by} style:--bar={coloured ? look.now.words : null} style:--under={coloured ? look.now.field : null} style:--turn="{turned * 3}" bind:this={desk.pane} bind:clientHeight={tall} bind:clientWidth={across} bind:offsetWidth={around} onclickcapture={pressed} onscroll={(e) => scrolled(e.currentTarget)}>
  {#if record}
    {#key record.id}<Album item={record} page={desk.page} {desk} {tall} />{/key}
  {:else if artist}
    {#key artist.id}<Artist item={artist} page={desk.page} {desk} wide={across} {tall} />{/key}
  {:else}
    <div class={['plain', { fronted: !!front }]}>
      <PageState skeleton={waiting}>
        {#snippet children(page: Page)}
          {#if front}<Front section={front} {tall} />
          {:else}<div class="top"><h1 dir="auto" class={{ long: title.length > 12 }}>{title}</h1></div>{/if}
          {#if route.view === 'library' && app.provider.info.library.length > 1}<div class="filters">{#each app.provider.info.library as s}<button aria-pressed={route.section === s} onclick={() => app.go({ view: 'library', section: s })}>{NAMES[s]}</button>{/each}</div>{/if}
          {#if page.filters.length}<div class="filters">{#each page.filters as f}<button aria-pressed={f.selected} onclick={() => app.useFilter(f)}>{f.label}</button>{/each}</div>{/if}
          {#each page.sections as s, n (n + s.title)}
            {const left = $derived(s === front ? { ...s, items: s.items.slice(3) } : s)}{const f = $derived(desk.filterFor(page, s))}
            {#if route.view === 'library' && s.items.length}<div class="inset"><Register section={s} wide={across} /></div>
            {:else if left.items.length}<Index section={left} {n} first={route.view === 'search' && n === 0 && left.items.length > 1 && !isVideos(left.items)} whole={f ? () => app.useFilter(f) : null} />{/if}
          {/each}
          {#if page.description}<p class="text">{page.description}</p>{/if}
          {#if page.more}<button class="further" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
        {/snippet}
      </PageState>
    </div>
  {/if}
</div>

{#snippet waiting()}<div class="top"><h1 dir="auto" class={{ long: title.length > 12 }}>{title}</h1><p class="wait">Asking {app.provider.info.name}</p></div>{/snippet}

<style>
  .pane { position: absolute; inset: 0; container-type: size; overflow-x: hidden; scrollbar-color: color-mix(in srgb, var(--bar, var(--ink)) 42%, var(--under, var(--paper))) var(--under, var(--paper)); }
  .plain { --words: var(--ink); --soft: #55524d; padding: calc(var(--head) + 2cqh) 0 72px; } .fronted { padding-top: 0; }
  /* Messages of the shared parts bring no margin of their own. */
  .top, .inset, .filters, .plain > :global(.state) { margin-inline: var(--edge); } .inset { margin-top: clamp(28px, 5cqh, 64px); }
  /* The page slides in when the old one has nearly gone, then its parts follow one after the other. When a cover
     travels it leads, and the page stands still. */
  .plain { animation: turn 480ms 70ms cubic-bezier(0.16, 1, 0.3, 1) backwards; } @keyframes turn { from { opacity: 0; transform: translateX(calc(var(--far) * var(--turn))); } }
  .filters, .text, .inset { animation: come 460ms cubic-bezier(0.16, 1, 0.3, 1) backwards; } @keyframes come { from { opacity: 0; transform: translateY(var(--far)); } }
  .flown .plain, .flown .filters, .flown .inset { animation: none; }
  h1 { font: 800 clamp(56px, 11.5cqw, 380px)/0.9 'Archivo Variable', sans-serif; font-stretch: var(--wide); letter-spacing: -0.065em; margin-left: -0.05em; padding-bottom: 0.08em; overflow-wrap: anywhere; } .long { font-size: clamp(44px, 6.8cqw, 220px); letter-spacing: -0.055em; }
  .filters { display: flex; flex-wrap: wrap; gap: 8px 30px; margin-top: clamp(20px, 3.4cqh, 44px); font-size: clamp(18px, 1.3cqw, 32px); font-weight: 560; }
  .filters button { padding: 4px 0; border-bottom: 3px solid transparent; color: var(--soft); } .filters button:hover { color: var(--ink); } .filters [aria-pressed='true'] { color: var(--ink); font-weight: 760; border-color: currentColor; }
  .text { margin: 48px var(--edge); font: 400 clamp(17px, 0.95cqw, 22px)/1.55 'Source Serif 4 Variable', serif; max-width: 62ch; white-space: pre-line; user-select: text; }
  .wait { font: 400 16px/1.5 'Courier Prime', monospace; color: var(--soft); margin-top: 20px; animation: late 200ms 900ms backwards; } @keyframes late { from { opacity: 0; } }
  .further { margin: 0 var(--edge); font-weight: 700; padding: 10px 0; }
</style>
