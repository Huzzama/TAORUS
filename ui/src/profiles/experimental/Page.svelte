<script lang="ts">
  import { untrack } from 'svelte';
  import type { Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { isTrack } from '../../lib/format';
  import { mine } from '../../lib/profile.svelte';
  import { PageDesk } from '../../lib/pageview.svelte';
  import PageState from '../../kit/PageState.svelte';
  import Album from './Album.svelte';
  import Artist from './Artist.svelte';
  import { DARK, PAIRS, type Pair } from './colour';
  import Front from './Front.svelte';
  import { leave, look } from './look.svelte';
  import Sign from './Sign.svelte';
  import Wall from './Wall.svelte';
  // One page, from its arrival to its end. At the left stands what it is, and the player. At the right, what it holds.
  let { places, lands }: { places: WeakMap<object, number>; lands: () => boolean } = $props();
  const desk = new PageDesk(), route = app.route, landed = untrack(() => lands());
  let tall = $state(0), across = $state(0);
  const NAMES = { tracks: 'Songs', playlists: 'Playlists', albums: 'Albums', artists: 'Artists', mixes: 'Mixes', recent: 'Recent', videos: 'Videos' };
  const fine = $derived(app.page.status !== 'error' && !app.provider.attention && app.provider.connection !== 'unreachable');
  const head = $derived(fine && route.view === 'open' ? desk.header : null);
  const record = $derived(head && ['album', 'playlist', 'mix'].includes(head.kind) && head.title ? head : null), artist = $derived(head?.kind === 'artist' ? head : null);
  const wall = $derived(route.view === 'library' && desk.page?.sections.some((s) => s.items.length && !s.items.every(isTrack)) ? (mine.values.wall as 'signs' | 'covers' | 'list') : null);
  const title = $derived(route.view === 'home' ? 'Home' : route.view === 'explore' ? 'Explore' : route.view === 'search' ? route.query || 'Browse' : route.view === 'library' ? NAMES[route.section] : route.view === 'open' ? (desk.page?.header?.title ?? route.item.title) : '');
  /** The left part wears a colour where the page is about finding something. */
  const pair: Pair = route.view === 'search' ? PAIRS[1] : route.view === 'explore' ? PAIRS[2] : DARK;
  /** What the service puts first on Home, if it has pictures for it. */
  const blocks = $derived(route.view === 'home' ? [...new Map((desk.page?.sections ?? []).filter((s) => s.layout !== 'links').flatMap((s) => s.items).filter((i) => i.artwork && ['album', 'playlist', 'mix'].includes(i.kind)).map((i) => [i.title, i])).values()].slice(0, 5) : []);
  const front = $derived(blocks.length === 5);
  $effect(() => { if (app.route === route && !record && !artist && !front) look.page = pair; });

  let settled = false;
  $effect(() => {
    if (settled || app.page.status !== 'ready') return;
    settled = true;
    const y = places.get(route);
    if (!y) return;
    const go = () => untrack(() => desk.pane)?.scrollTo(0, y);
    go(); requestAnimationFrame(go);
  });
  let down = $state(0);
  const scrolled = (pane: HTMLElement) => { if (app.route !== route) return; down = pane.scrollTop; if (settled) places.set(route, pane.scrollTop); };
  /** Remembers which sign was pressed, before its page opens. */
  function pressed(e: MouseEvent) {
    const hit = (e.target as HTMLElement).closest<HTMLElement>('[data-from]');
    if (hit) leave(hit.dataset.from!, hit.parentElement?.querySelector('[data-sign], [data-cover]'));
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class={['pane scroll', { landed, clear: !!record }]} data-page bind:this={desk.pane} bind:clientHeight={tall} bind:clientWidth={across} onclickcapture={pressed} onscroll={(e) => scrolled(e.currentTarget)}>
  {#if record}{#key record.id}<Album item={record} page={desk.page} {desk} {tall} wide={across} {landed} {down} />{/key}
  {:else if artist}{#key artist.id}<Artist item={artist} page={desk.page} {desk} {tall} wide={across} />{/key}
  {:else}
    {#if front}<Front items={blocks} {tall} wide={across} {down} more={() => desk.pane?.scrollTo({ top: tall, behavior: app.settings.reduceMotion ? 'auto' : 'smooth' })} />{/if}
    <div class={['plain', { coloured: pair !== DARK }]} style:--field={pair.field} style:--ink={pair.ink}>
      <div class="side"><div class="stay">
        {#if route.view === 'search' && route.query}<h1 class="hidden">{title}</h1><Sign text={title} width={440} height={230} least={16} arrive />
        {:else}<h1 dir="auto" style:--n={Math.max(...title.split(/\s+/).map((w) => w.length), 4)}>{title}</h1>{/if}
        {#if route.view === 'library' && app.provider.info.library.length > 1}<div class="places">{#each app.provider.info.library as s}{#if s !== route.section}<button onclick={() => app.go({ view: 'library', section: s })}>{NAMES[s]}</button>{/if}{/each}</div>{/if}
        {#if desk.page?.filters.length}<div class="places small">{#each desk.page.filters as f}<button aria-pressed={f.selected} onclick={() => app.useFilter(f)}>{f.label}</button>{/each}</div>{/if}
        {#if wall}<div class="views" role="group" aria-label="Show as">{#each [['signs', 'Signs'], ['covers', 'Covers'], ['list', 'List']] as [v, l]}<button aria-pressed={wall === v} onclick={() => mine.set('wall', v)}>{l}</button>{/each}</div>{/if}
      </div></div>
      <div class="main">
        <PageState skeleton={waiting}>
          {#snippet children(page: Page)}
            {#each page.sections as s, n (n + s.title)}{const f = $derived(desk.filterFor(page, s))}{#if s.items.length}<Wall section={s} show={wall} whole={f ? () => app.useFilter(f) : null} />{/if}{/each}
            {#if page.description}<p class="text">{page.description}</p>{/if}
            {#if page.more}<button class="further" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
          {/snippet}
        </PageState>
      </div>
    </div>
  {/if}
</div>

{#snippet waiting()}<p class="wait">Asking {app.provider.info.name}</p>{/snippet}

<style>
  .pane { position: absolute; inset: 0; container-type: size; overflow-x: hidden; background: #09090a; color: #f4f2cc; scrollbar-color: #6d6d70 #09090a; } .landed.clear { background: none; }
  .plain { display: grid; grid-template-columns: var(--side) minmax(0, 1fr); min-height: 100cqh; --accent: currentColor; --muted: currentColor; --soft: currentColor; --text: currentColor; --hover: color-mix(in srgb, currentColor 16%, transparent); --action: #f4f2cc; --on-action: #09090a; --art-empty: #2a2a2d; }
  .side { padding: 0 var(--edge); } .coloured .side { background: var(--field); color: var(--ink); } .stay { position: sticky; top: 84px; max-height: calc(100cqh - var(--plate) - var(--edge) - 104px); overflow: hidden auto; scrollbar-width: none; }
  h1 { font-size: clamp(26px, calc((var(--side) - var(--edge) * 2) / (var(--n) * 0.86)), calc(var(--side) * 0.18)); font-weight: 900; font-stretch: var(--wide); line-height: 0.95; letter-spacing: -0.045em; text-transform: uppercase; overflow-wrap: anywhere; margin-left: -0.04em; } .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .places { display: grid; justify-items: start; margin-top: 26px; font-size: clamp(22px, calc(var(--side) * 0.062), 42px); font-weight: 720; line-height: 1.32; letter-spacing: -0.02em; } .places button:hover { translate: 8px 0; } .places [aria-pressed='true'] { text-decoration: underline; text-decoration-thickness: 4px; text-underline-offset: 6px; } .small { font-size: clamp(19px, calc(var(--side) * 0.046), 32px); }
  .views { display: flex; gap: 20px; margin-top: 30px; font-weight: 640; } .views button { padding: 6px 0; } .views [aria-pressed='true'] { text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 6px; }
  .main { min-width: 0; padding: 34px var(--edge) 0 clamp(18px, 2cqw, 48px); --gutter: 0px; }
  .text { max-width: 60ch; padding-bottom: 60px; font: 420 19px/1.5 'Source Serif 4 Variable', serif; white-space: pre-line; user-select: text; } .further { padding: 14px 0 60px; font-weight: 720; text-decoration: underline; text-underline-offset: 5px; }
  .wait { font: 400 16px/1.5 'Geist Mono', monospace; animation: late 1ms 900ms backwards; } @keyframes late { from { opacity: 0; } }
  @container (max-aspect-ratio: 1/1) { .plain { display: block; } .side { padding-top: 76px; padding-bottom: 24px; } .stay { position: static; max-height: none; } .places { display: flex; flex-wrap: wrap; gap: 4px 24px; margin-top: 14px; } .views { margin-top: 14px; } .main { padding-inline: var(--edge); } }
</style>
