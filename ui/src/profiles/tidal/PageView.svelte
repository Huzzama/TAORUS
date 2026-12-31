<script lang="ts">
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { clock, isTrack, isVideos, kindName, sized } from '../../lib/format';
  import { ArtistExtras } from '../../lib/artist.svelte';
  import ArtistBackdrop from '../../kit/ArtistBackdrop.svelte';
  import ArtistName from '../../kit/ArtistName.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Concerts from '../../kit/Concerts.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import LibraryTabs from '../../kit/LibraryTabs.svelte';
  import PageState from '../../kit/PageState.svelte';
  import RowTools from '../../kit/RowTools.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import { Reorder } from '../../lib/reorder.svelte';
  import Wash from '../../kit/Wash.svelte';

  let pane = $state<HTMLElement>();
  const more = new ArtistExtras(() => (app.page.status === 'ready' ? app.page.value.header : app.route.view === 'open' ? app.route.item : null), () => (app.page.status === 'ready' ? app.page.value : null));
  $effect(() => { void app.route; pane?.scrollTo(0, 0); });
  const drag = new Reorder((from, to) => { if (app.editing) app.moveInPlaylist(app.editing, from, to); });
  const isLibrary = $derived(app.route.view === 'library');
  const year = (i: Item) => /\u2022 (\d{4})$/.exec(i.subtitle)?.[1] ?? '';
  const isNow = app.isNow;
</script>

{#snippet skeleton()}
  <div class="page">
    <div class="ghost title"></div>
    {#each [0, 1] as _}<div class="shelf">{#each [0, 1, 2, 3, 4, 5] as _}<div class="ghost card"></div>{/each}</div>{/each}
  </div>
{/snippet}

{#snippet rows(items: Item[], numbered: boolean, list: Item | null)}
  <div class="rows" data-rows role="table" aria-label="Tracks">
    <div class="row head" role="row">
      <span role="columnheader" class="num">#</span><span role="columnheader">Title</span><span role="columnheader" class="wide">Artist</span><span role="columnheader" class="wide">Album</span><span role="columnheader"><span class="visually-hidden">Actions</span></span><span role="columnheader">Time</span>
    </div>
    {#each items as i, n (n + i.id)}
      <div class={['row', list && drag.mark(n), { now: isNow(i), held: !!list && drag.from === n }]} data-row={n} role="row" tabindex="-1" oncontextmenu={(e) => app.openMenu(e, { item: i, index: n, playlist: list })}>
        <span class="num time" role="cell">
          <span class="n">{n + 1}</span>
          <button data-main aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}><Icon name={isTrack(i) ? 'play' : 'forward'} size={18} /></button>
        </span>
        <span class="lead" role="cell">
          {#if !numbered}<span class="thumb"><Artwork item={i} size={80} round={i.kind === 'artist'} /></span>{/if}
          <span class="names"><span class="clip name">{i.title}{#if i.explicit}<abbr title="Explicit">E</abbr>{/if}</span><span class="clip under">{isTrack(i) ? i.subtitle : kindName(i)}</span></span>
        </span>
        <span class="clip wide soft" role="cell">{#if isTrack(i)}<Links item={i} />{:else}{kindName(i)}{/if}</span>
        <span class="clip wide soft" role="cell">{#if i.album}{#if i.album.id}<button class="link" onclick={() => app.openLink(i.album!, 'album')}>{i.album.name}</button>{:else}{i.album.name}{/if}{/if}</span>
        <span role="cell"><RowTools item={i} index={n} playlist={list} drag={list && drag} /></span>
        <span class="time soft" role="cell">{clock(i.duration)}</span>
      </div>
    {/each}
  </div>
{/snippet}

<div class="pane scroll" bind:this={pane}>
  {#if isLibrary}<div class="library"><h1 class="top">Collection</h1><LibraryTabs /></div>{/if}
  <PageState {skeleton}>
    {#snippet children(page: Page)}
      {#if page.header}
        {const h = $derived(page.header!)}
        <div class={['hero', { pictured: !!more.now?.photo }]}>
          {#if more.now}<ArtistBackdrop extras={more.now} />{/if}
          {#if app.backdrop(h) && !more.now?.photo}<Wash src={sized(app.backdrop(h), 640)} blur={36} tone="saturate(1.1)" />{/if}
          <div class="lead-in">
            <div class={['cover', { still: !!page.album?.video }]}><Artwork item={h} size={544} wide={!!page.album?.video} round={h.kind === 'artist'} /></div>
            <div class="about">
              <ArtistName extras={more.now}><h1>{h.title}</h1></ArtistName>
              {#if h.kind !== 'artist' && (h.artists.length || h.subtitle)}<p class="by"><Links item={h} /></p>{/if}
              {#each page.facts as f}<p class="fact">{f}</p>{/each}
              {#if h.quality}<p class="quality">{h.quality}</p>{/if}
            </div>
          </div>
          <div class="actions">
            {#if h.play}
              <button class="go" onclick={() => app.play(h)}><Icon name="play" size={22} />Play</button>
              {#if app.shuffles(h)}<button class="go second" onclick={() => app.play(h, true)}><Icon name="shuffle" size={20} />Shuffle</button>{/if}
            {/if}
            <SaveButton item={h} size={24} />
            <button class="round" aria-label="More for {h.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: h })}><Icon name="more" size={24} /></button>
          </div>
        </div>
      {/if}
      <div class={['page', { after: !!page.header || isLibrary }]}>
        {#if !page.header && !isLibrary && app.route.view !== 'search'}<h1 class="top">{app.route.view === 'open' ? app.route.item.title : app.route.view === 'explore' ? 'Explore' : 'Home'}</h1>{/if}
        {#if page.filters.length}
          <div class={['filters', { pills: app.route.view === 'search' }]}>{#each page.filters as f}<button aria-pressed={f.selected} onclick={() => app.useFilter(f)}>{f.label}</button>{/each}</div>
        {/if}
        {#each page.sections as s, n}
          <section>
            {#if s.title && !(app.route.view === 'search' && n === 0 && page.filters.some((f) => f.selected))}<div class="title-row"><h2>{s.title}</h2>{#if s.all}<button class="all" onclick={() => app.go({ view: 'open', item: s.all! })}>View all</button>{/if}</div>{/if}
            {#if s.layout === 'shortcuts' || s.layout === 'grid' || (app.route.view === 'search' && s.layout === 'list' && s.items.some((i) => !isTrack(i)))}
              {const kind = $derived(s.layout === 'shortcuts' ? 'shortcuts' : s.layout === 'grid' ? 'grid' : 'results')}
              <ul class={['tiles', kind]}>
                {#each s.items as i, k (k + i.id)}
                  <li class="tile" oncontextmenu={(e) => app.openMenu(e, { item: i })}>
                    <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button>
                    <span class="pic"><Artwork item={i} size={160} round={i.kind === 'artist'} />{#if isTrack(i)}<span class="over"><Icon name="play" size={24} /></span>{/if}</span>
                    <span class="text">
                      <span class={['clip name', { playing: isNow(i) }]}>{i.title}{#if i.explicit}<abbr title="Explicit">E</abbr>{/if}</span>
                      {#if i.kind !== 'artist' || kind !== 'results'}<span class="clip under">{#if kind === 'results'}{kindName(i).replace('Song', 'Track')}{' \u00b7 '}{/if}{#if i.artists.length}<Links item={i} />{:else}{i.subtitle}{/if}</span>{/if}
                      {#if kind === 'results' && year(i)}<span class="year">{year(i)}</span>{/if}
                    </span>
                    {#if kind !== 'shortcuts'}<button class="tail" aria-label="More for {i.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: i })}><Icon name="more" size={22} /></button>{/if}
                  </li>
                {/each}
              </ul>
            {:else if s.layout === 'list'}
              {@render rows(s.items, n === 0 && page.header?.kind === 'album', n === 0 ? app.editing : null)}
            {:else if s.layout === 'links'}
              <div class="filters">{#each s.items as i}<button onclick={() => app.activate(i)}>{i.title}</button>{/each}</div>
            {:else}
              <ul class={['shelf', { wall: page.sections.length === 1, clips: isVideos(s.items) }]}>
                {#each s.items as i, k (k + i.id)}
                  <li class={{ person: i.kind === 'artist' }} oncontextmenu={(e) => app.openMenu(e, { item: i })}>
                    <div class="card">
                      <button data-main class="face" aria-label={i.title} onclick={() => app.activate(i)}><Artwork item={i} size={isVideos(s.items) ? 480 : 320} round={i.kind === 'artist'} wide={isVideos(s.items)} /></button>
                      {#if i.play && i.kind !== 'artist'}<button class="quick" aria-label="Play {i.title}" onclick={() => app.play(i)}><Icon name="play" size={20} /></button>{/if}
                      <button class="dots" aria-label="More for {i.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: i })}><Icon name="more" size={20} /></button>
                    </div>
                    <span class="clip name">{i.title}</span><span class="clip under">{i.subtitle}</span>
                  </li>
                {/each}
              </ul>
            {/if}
          </section>
        {/each}
        {#if page.header?.kind === 'artist'}<Concerts {more} />{/if}
        {#if page.more}<button class="more" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
        {#if page.description}<p class="description">{page.description}</p>{/if}
      </div>
    {/snippet}
  </PageState>
</div>

<style>
  .pane { position: relative; min-height: 0; }
  .page { padding: 84px var(--gutter) 48px; display: grid; gap: 40px; grid-template-columns: minmax(0, 1fr); }
  .library { padding: 84px var(--gutter) 0; display: grid; gap: 24px; }
  .page.after { padding-top: 32px; }
  h1 { font-size: 40px; font-weight: 700; letter-spacing: -0.025em; line-height: 1.08; text-wrap: balance; }
  .top { font-size: 32px; }
  h2 { font-size: 21px; font-weight: 680; letter-spacing: -0.01em; }
  .title-row { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
  .all { flex: none; color: var(--muted); font-weight: 600; font-size: 14px; }
  .all:hover { color: var(--t-ink, #fff); }
  .round { padding: 8px; border-radius: 10px; }
  .round:hover { background: var(--hover); }

  .hero { position: relative; padding: 92px var(--gutter) 0; isolation: isolate; }
  .hero :global(.wash) { position: absolute; inset: 0; z-index: -1; width: 100%; height: 140%; object-fit: cover; opacity: 0.42; mask-image: linear-gradient(#000 20%, transparent 92%); pointer-events: none; }
  .hero { overflow: clip; overflow-clip-margin: 160px; }
  .pictured { padding-bottom: 28px; color: #fff; --muted: #ffffffd9; --logo-width: 420px; }
  .pictured .fact { color: #ffffffe6; } .pictured .second { background: #ffffff2e; color: #fff; backdrop-filter: blur(12px); }
  .hero > :global(.backdrop) { z-index: -1; } .hero > :global(.backdrop)::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, #0000008c, #0000 70%), linear-gradient(#0000004d, #0000 30%, #000000a6); }
  .page :global(#concerts) { margin-top: 0; }
  .lead-in { display: flex; gap: 32px; align-items: center; }
  .cover { width: 232px; flex: none; } .cover.still { width: 380px; }
  .about { display: grid; gap: 6px; min-width: 0; }
  .by { font-weight: 650; font-size: 17px; margin: 4px 0 8px; }
  .fact { color: var(--t-ink, #cfcecb); font-size: 14px; }
  .quality { color: var(--accent); font-weight: 700; font-size: 13px; }
  .actions { display: flex; align-items: center; gap: 12px; margin-top: 28px; }
  .go { display: flex; align-items: center; justify-content: center; gap: 8px; min-width: 156px; padding: 12px 20px; border-radius: var(--button-radius); background: var(--action); color: var(--on-action); font-weight: 680; font-size: 16px; }
  .second { background: color-mix(in srgb, var(--t5, #3a3a38) 80%, transparent); color: var(--t-ink, #fff); }
  .go:hover { filter: brightness(0.9); }

  .filters { display: flex; flex-wrap: wrap; gap: 8px; }
  .filters button { padding: 9px 14px; border-radius: 8px; background: var(--t2, #1f1f1e); font-weight: 600; font-size: 14px; }
  .filters button:hover { background: var(--t4, #2f2f2d); }
  .filters [aria-pressed='true'] { background: var(--action); color: var(--on-action); }

  .pills { gap: 10px; padding-bottom: 24px; margin-bottom: -16px; border-bottom: 1px solid var(--t2, #1f1f1e); }
  .pills button { padding: 11px 19px; border-radius: 99px; font-weight: 680; font-size: 15px; }

  .tiles { display: grid; gap: 8px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .tile { position: relative; display: flex; align-items: center; gap: 14px; }
  .hit { position: absolute; inset: 0; border-radius: 8px; }
  .pic { position: relative; flex: none; width: 56px; }
  .over { position: absolute; inset: 0; display: grid; place-items: center; background: #050505a6; color: #f5f4f0; opacity: 0; pointer-events: none; }
  .tile:hover .over { opacity: 1; }
  .text { flex: 1; min-width: 0; display: grid; gap: 3px; pointer-events: none; }
  .text :global(button) { pointer-events: auto; position: relative; }
  .playing { color: var(--accent); }
  .year { color: var(--muted); font-size: 12px; font-weight: 650; letter-spacing: 0.05em; margin-top: 4px; }
  .tail { position: relative; padding: 8px; border-radius: 50%; color: var(--muted); }
  .tail:hover { background: var(--hover); color: var(--t-ink, #fff); }
  .shortcuts .tile { padding: 8px; border-radius: 6px; background: var(--t2, #161616); }
  .shortcuts .tile:hover { background: var(--t3, #222221); }
  .shortcuts .pic { width: 46px; }
  .grid { gap: 16px 40px; }
  .results { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .results .pic { width: 68px; }
  .results .tile { gap: 18px; }

  .shelf { display: grid; grid-auto-flow: column; grid-auto-columns: clamp(140px, 17%, 196px); gap: 20px; overflow-x: auto; scrollbar-width: none; margin: 0 calc(var(--gutter) * -1); padding: 4px var(--gutter); scroll-padding: var(--gutter); }
  li { display: grid; gap: 2px; align-content: start; min-width: 0; }
  .card { position: relative; margin-bottom: 8px; }
  .face { display: block; width: 100%; }
  .quick { position: absolute; right: 10px; bottom: 10px; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--action); color: var(--on-action); opacity: 0; transform: translateY(6px); transition: opacity 140ms, transform 200ms cubic-bezier(0.2, 0.9, 0.3, 1); }
  .card:hover .quick, .quick:focus-visible { opacity: 1; transform: none; }
  .dots { position: absolute; right: 8px; top: 8px; padding: 6px; border-radius: 8px; background: #050505b3; color: #f5f4f0; opacity: 0; transition: opacity 140ms; }
  .card:hover .dots, .dots:focus-visible { opacity: 1; }
  .shelf.wall { grid-auto-flow: row; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); row-gap: 28px; overflow: visible; }
  .clips { grid-auto-columns: clamp(220px, 25%, 300px); }
  .clips.wall { grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); }
  .person { text-align: center; }
  .name { font-weight: 620; }
  .under, .soft { color: var(--muted); font-size: 14px; }

  .row { display: grid; grid-template-columns: 36px minmax(0, 3fr) minmax(0, 2fr) minmax(0, 2fr) 112px 48px; gap: 16px; align-items: center; min-height: 52px; padding: 5px 12px; border-radius: 8px; }
  .row > :last-child { text-align: right; }
  .row:not(.head) { cursor: pointer; }
  .row:not(.head):hover { background: var(--hover); }
  .head { min-height: 32px; color: var(--muted); font-size: 13px; border-bottom: 1px solid var(--t3, #222); border-radius: 0; margin-bottom: 6px; }
  .held { opacity: 0.45; }
  .before { box-shadow: 0 -2px var(--accent); }
  .after { box-shadow: 0 2px var(--accent); }
  .num { position: relative; color: var(--muted); }
  .num button { position: absolute; inset: 50% auto auto -7px; translate: 0 -50%; padding: 6px; color: var(--t-ink, #fff); opacity: 0; }
  .row:hover .num button, .num button:focus-visible { opacity: 1; }
  .row:hover .n, .num:focus-within .n { opacity: 0; }
  .now .name, .now .n { color: var(--accent); }
  .lead { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .lead .names { display: grid; min-width: 0; }
  .lead .under { display: none; }
  .thumb { width: 40px; flex: none; }
  .link:hover { text-decoration: underline; text-underline-offset: 2px; }
  abbr { font-size: 10px; font-weight: 700; border: 1px solid var(--muted); color: var(--muted); border-radius: 3px; padding: 0 3px; margin-left: 8px; text-decoration: none; }

  .more { justify-self: start; padding: 11px 18px; border-radius: 10px; background: var(--t2, #1f1f1e); font-weight: 600; }
  .description { color: var(--muted); line-height: 1.6; max-width: 68ch; user-select: text; white-space: pre-line; }
  .ghost { background: var(--t2, #171716); border-radius: 4px; }
  .ghost.title { width: 220px; height: 34px; }
  .ghost.card { aspect-ratio: 1; }

  @media (max-aspect-ratio: 1/1), (max-width: 760px) {
    .page { padding-top: 76px; gap: 32px; }
    .hero { padding-top: 84px; }
    .lead-in { flex-direction: column; align-items: flex-start; gap: 20px; }
    .cover { width: min(66vw, 340px); }
    h1 { font-size: 32px; }
    .actions .go { flex: 1; min-width: 0; }
    .shelf { grid-auto-columns: min(42%, 220px); gap: 14px; }
    .clips { grid-auto-columns: min(68%, 300px); }
    .shelf.wall { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .tiles { grid-template-columns: minmax(0, 1fr); }
    .shortcuts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .pills { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; margin-inline: calc(var(--gutter) * -1); padding-inline: var(--gutter); }
    .pills button { flex: none; }
    .head, .wide { display: none; }
    .row { grid-template-columns: 24px minmax(0, 1fr) auto auto; gap: 8px; padding: 5px 0; min-height: 56px; }
    .lead .under { display: block; }
  }
</style>
