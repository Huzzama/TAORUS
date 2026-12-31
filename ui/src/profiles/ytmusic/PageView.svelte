<script lang="ts">
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { clock, detail, isTrack, kindName, sized, isVideos } from '../../lib/format';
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
  let strips = $state<Record<number, HTMLElement>>({});
  $effect(() => { void app.route; pane?.scrollTo(0, 0); });
  const drag = new Reorder((from, to) => { if (app.editing) app.moveInPlaylist(app.editing, from, to); });
  const isLibrary = $derived(app.route.view === 'library');
  const isSearch = $derived(app.route.view === 'search');
  /** The best match gets a card of its own, the rest follow as rows. */
  const card = (p: Page) => (isSearch && !p.filters.some((f) => f.selected) && p.sections[0]?.title && p.sections[0].layout === 'list' ? (p.sections[0].items[0] ?? null) : null);
  const isNow = app.isNow;
  const tint = (p: Page) => p.sections.flatMap((s) => s.items).find((i) => i.artwork)?.artwork ?? null;
  const still = $derived(app.settings.reduceMotion);
  const slide = (n: number, by: number) => strips[n]?.scrollBy({ left: by * strips[n].clientWidth * 0.85, behavior: still ? 'auto' : 'smooth' });
</script>

{#snippet skeleton()}
  <div class="page">
    <div class="chips">{#each [0, 1, 2, 3, 4] as _}<span class="ghost chip"></span>{/each}</div>
    {#each [0, 1] as _}<div><div class="ghost title"></div><div class="strip">{#each [0, 1, 2, 3, 4, 5] as _}<div class="ghost card"></div>{/each}</div></div>{/each}
  </div>
{/snippet}

{#snippet row(i: Item, n: number, numbered: boolean, list: Item | null)}
  <li class={['row', list && drag.mark(n), { now: isNow(i), held: !!list && drag.from === n }]} data-row={n} oncontextmenu={(e) => app.openMenu(e, { item: i, index: n, playlist: list })}>
    <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button>
    {#if numbered}<span class="n time">{n + 1}</span>{:else}<span class="thumb"><Artwork item={i} size={120} round={i.kind === 'artist'} /></span>{/if}
    <span class="over"><Icon name={isTrack(i) ? 'play' : 'forward'} size={20} /></span>
    <span class="names">
      <span class="clip name">{i.title}{#if i.explicit}<abbr title="Explicit">E</abbr>{/if}</span>
      <span class="clip under">{#if isSearch}{detail(i)}{:else if isTrack(i)}<Links item={i} />{:else}{i.subtitle || kindName(i)}{/if}</span>
    </span>
    <RowTools item={i} index={n} playlist={list} drag={list && drag} />
    <span class="time under">{clock(i.duration)}</span>
  </li>
{/snippet}

<div class="pane scroll" bind:this={pane}>
  {#if app.route.view === 'home' && app.page.status === 'ready' && tint(app.page.value)}<div class="tint"><Wash src={sized(tint(app.page.value), 120)} blur={90} tone="saturate(1.4)" /></div>{/if}
  {#if isLibrary}<div class="library"><LibraryTabs /></div>{/if}
  <PageState {skeleton}>
    {#snippet children(page: Page)}
      <div class={['page', { split: page.header && page.header.kind !== 'artist' }]}>
        {#if page.header}
          {const h = $derived(page.header!)}
          <div class={['head', { artist: h.kind === 'artist', pictured: !!more.now?.photo }]}>
            {#if more.now}<ArtistBackdrop extras={more.now} />{/if}
            <div class={['cover', { still: !!page.album?.video }]}><Artwork item={h} size={544} wide={!!page.album?.video} round={h.kind === 'artist'} /></div>
            <div class="about">
              <ArtistName extras={more.now}><h1>{h.title}</h1></ArtistName>
              {#if h.kind !== 'artist' && (h.artists.length || h.subtitle)}<p class="by"><Links item={h} /></p>{/if}
              {#each page.facts as f}<p class="under">{f}</p>{/each}
              <div class="actions">
                {#if h.play}
                  <button class="solid" onclick={() => app.play(h)}><Icon name="play" size={22} />Play</button>
                  {#if app.shuffles(h)}<button class="outline" onclick={() => app.play(h, true)}><Icon name="shuffle" size={20} />Shuffle</button>{/if}
                {/if}
                <SaveButton item={h} size={24} />
                <button class="round" aria-label="More for {h.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: h })}><Icon name="more" size={24} /></button>
              </div>
              {#if page.description}<details><summary>About</summary><p class="description">{page.description}</p></details>{/if}
            </div>
          </div>
        {/if}
        <div class="sections">
          {#if app.route.view === 'open' && !page.header}<h1 class="plain">{app.route.item.title}</h1>{/if}
          {#if page.filters.length}
            <div class="chips">{#each page.filters as f}<button class="chip" aria-pressed={f.selected} onclick={() => app.useFilter(f)}>{f.label}</button>{/each}</div>
          {/if}
          {const best = $derived(card(page))}
          {#if best}
            <div class="best" role="group" aria-label="Top result" oncontextmenu={(e) => app.openMenu(e, { item: best })}>
              {#if best.artwork}<Wash src={sized(best.artwork, 120)} blur={44} />{/if}
              <button class="hit" aria-label="{isTrack(best) ? 'Play' : 'Open'} {best.title}" onclick={() => app.activate(best)}></button>
              <span class="big"><Artwork item={best} size={320} round={best.kind === 'artist'} /></span>
              <span class="names"><span class="two-lines headline">{best.title}</span><span class="clip under">{detail(best)}</span></span>
              <span class="calls">
                {#if best.play}
                  {#if !isTrack(best)}<button class="solid" onclick={() => app.play(best, true)}><Icon name="shuffle" size={20} />Shuffle</button>{/if}
                  <button class={isTrack(best) ? 'solid' : 'outline'} onclick={() => app.play(best)}><Icon name="play" size={20} />Play</button>
                {/if}
                {#if !isTrack(best)}<Icon name="forward" size={20} />{/if}
              </span>
            </div>
          {/if}
          {#each page.sections as s, n}
            <section>
              {#if (s.title && !(best && n === 0)) || (s.layout === 'shelf' && page.sections.length > 1)}
                <div class="top">
                  <h2>{s.title}</h2>
                  {#if s.all}<button class="all" onclick={() => app.go({ view: 'open', item: s.all! })}>Show all</button>{/if}
                  {#if s.layout === 'shelf' && s.items.length > 4 && page.sections.length > 1}
                    <span class="arrows">
                      <button aria-label="Earlier in {s.title}" onclick={() => slide(n, -1)}><Icon name="back" size={18} /></button>
                      <button aria-label="Later in {s.title}" onclick={() => slide(n, 1)}><Icon name="forward" size={18} /></button>
                    </span>
                  {/if}
                </div>
              {/if}
              {#if s.layout === 'list' || s.layout === 'grid' || s.layout === 'shortcuts'}
                <ol data-rows class={['rows', { found: isSearch, three: s.layout === 'grid' || s.layout === 'shortcuts', two: !page.header && s.items.length > 4 && app.route.view === 'home' }]}>
                  {#each best && n === 0 ? s.items.slice(1) : s.items as i, k (k + i.id)}{@render row(i, k, n === 0 && page.header?.kind === 'album', n === 0 ? app.editing : null)}{/each}
                </ol>
              {:else if s.layout === 'links'}
                <div class="links">{#each s.items as i}<button onclick={() => app.activate(i)}>{i.title}</button>{/each}</div>
              {:else}
                <ul class={['strip', { wall: page.sections.length === 1, clips: isVideos(s.items) }]} bind:this={strips[n]}>
                  {#each s.items as i, k (k + i.id)}
                    <li class={['item', { person: i.kind === 'artist' }]} oncontextmenu={(e) => app.openMenu(e, { item: i })}>
                      <div class="face">
                        <button data-main aria-label={i.title} onclick={() => app.activate(i)}><Artwork item={i} size={320} round={i.kind === 'artist'} wide={isVideos(s.items)} /></button>
                        {#if i.play && i.kind !== 'artist'}<button class="quick" aria-label="Play {i.title}" onclick={() => app.play(i)}><Icon name="play" size={22} /></button>{/if}
                        <button class="dots" aria-label="More for {i.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: i })}><Icon name="more" size={22} /></button>
                      </div>
                      <span class="name two-lines">{i.title}</span><span class="under two-lines">{i.subtitle}</span>
                    </li>
                  {/each}
                </ul>
              {/if}
            </section>
          {/each}
          {#if page.header?.kind === 'artist'}<Concerts {more} />{/if}
          {#if page.more}<button class="outline more" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
        </div>
      </div>
    {/snippet}
  </PageState>
</div>

<style>
  .pane { position: absolute; inset: 0; }
  .page { padding: 20px var(--gutter) 64px; max-width: 1480px; }
  .library { padding: 24px var(--gutter) 0; max-width: 1480px; --state-top: 40px; }
  .sections { display: grid; gap: 44px; grid-template-columns: minmax(0, 1fr); min-width: 0; }
  h1 { font-size: 30px; font-weight: 750; letter-spacing: -0.02em; line-height: 1.15; text-wrap: balance; }
  h2 { font-size: 24px; font-weight: 720; letter-spacing: -0.015em; }
  .all { margin-left: auto; flex: none; padding: 7px 14px; border-radius: 99px; border: 1px solid color-mix(in srgb, var(--t-ink, #fff) 14%, transparent); font-size: 14px; font-weight: 620; }
  .all:hover, .round:hover { background: var(--hover); }
  .round { padding: 8px; border-radius: 50%; }
  .strip.wall { grid-auto-flow: row; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); row-gap: 30px; overflow: visible; }
  .top { display: flex; align-items: end; gap: 12px; justify-content: space-between; margin-bottom: 18px; min-height: 36px; }
  .arrows { display: flex; gap: 8px; }
  .arrows button { padding: 8px; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--t-ink, #fff) 14%, transparent); }
  .arrows button:hover { background: var(--hover); }

  .chips { display: flex; gap: 10px; overflow-x: auto; scrollbar-width: none; margin: 0 calc(var(--gutter) * -1); padding: 2px var(--gutter); }
  .chip { flex: none; padding: 8px 13px; border-radius: 8px; background: var(--t3, #272424); font-size: 14px; font-weight: 600; }
  .chip:hover { background: var(--t4, #383434); }
  .chip[aria-pressed='true'] { background: var(--action); color: var(--on-action); }
  .links { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 10px; }
  .links button { padding: 14px 16px; background: var(--t3, #272424); border-radius: 6px; font-weight: 600; }
  .links button:hover { background: var(--t4, #383434); }

  .strip { display: grid; grid-auto-flow: column; grid-auto-columns: clamp(150px, 16.5%, 200px); gap: 22px; overflow-x: auto; scrollbar-width: none; margin: 0 calc(var(--gutter) * -1); padding: 4px var(--gutter); }
  .clips { grid-auto-columns: clamp(220px, 25%, 310px); }
  .clips.wall { grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); }
  .item { display: grid; align-content: start; gap: 3px; min-width: 0; }
  .face { position: relative; margin-bottom: 9px; }
  .face > button:first-child { display: block; width: 100%; }
  .face:hover :global(.art) { filter: brightness(0.72); }
  .quick { position: absolute; right: 10px; bottom: 10px; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; background: #0a0909d9; color: #f4f1ef; opacity: 0; transition: opacity 140ms, transform 160ms; }
  .face:hover .quick, .quick:focus-visible { opacity: 1; }
  .dots { position: absolute; right: 8px; top: 8px; padding: 6px; border-radius: 50%; background: #0a0909b3; color: #f4f1ef; opacity: 0; transition: opacity 140ms; }
  .face:hover .dots, .dots:focus-visible { opacity: 1; }
  .quick:hover { transform: scale(1.1); }
  .person { text-align: center; }
  .name { font-weight: 620; }
  .under { color: var(--muted); font-size: 14px; }
  .two-lines { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }

  .rows { display: grid; grid-template-columns: minmax(0, 1fr); }
  .two { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 32px; }
  .row { position: relative; display: grid; grid-template-columns: 48px minmax(0, 1fr) auto auto; gap: 16px; align-items: center; padding: 8px 10px 8px 0; border-bottom: 1px solid color-mix(in srgb, var(--t-ink, #fff) 7%, transparent); min-height: 60px; }
  .held { opacity: 0.45; }
  .before { box-shadow: 0 -2px var(--accent); }
  .after { box-shadow: 0 2px var(--accent); }
  .hit { position: absolute; inset: 0; border-radius: 6px; }
  .row:hover { background: linear-gradient(90deg, transparent, var(--hover) 12%); }
  .n { text-align: center; color: var(--muted); }
  .over { position: absolute; left: 14px; opacity: 0; pointer-events: none; }
  .row:hover .over, .hit:focus-visible ~ .over { opacity: 1; }
  .row:hover .n { opacity: 0; }
  .row:hover .thumb { filter: brightness(0.5); }
  .names { display: grid; min-width: 0; pointer-events: none; }
  .names :global(button) { pointer-events: auto; position: relative; }
  .now .name { color: var(--accent); }
  abbr { font-size: 10px; font-weight: 700; background: color-mix(in srgb, var(--t-ink, #fff) 20%, transparent); border-radius: 3px; padding: 1px 4px; margin-left: 8px; text-decoration: none; }

  .three { grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 28px; }
  .found .row { grid-template-columns: 60px minmax(0, 1fr) auto auto; min-height: 78px; padding-left: 8px; border: 0; border-radius: 8px; }
  .found .over { left: 28px; }
  .best { position: relative; isolation: isolate; overflow: hidden; display: flex; align-items: center; gap: 20px; padding: 18px 20px; border-radius: 9px; background: var(--t2, #1c1a1a); margin-bottom: -20px; }
  .best :global(.wash) { position: absolute; z-index: -1; inset: -80% 0; width: 100%; height: 260%; object-fit: cover; opacity: 0.34; pointer-events: none; }
  .big { width: 112px; flex: none; pointer-events: none; }
  .best .names { flex: 1; gap: 6px; }
  .headline { font-size: 23px; font-weight: 720; letter-spacing: -0.015em; line-height: 1.2; }
  .calls { position: relative; display: flex; align-items: center; gap: 14px; pointer-events: none; }
  .calls button { pointer-events: auto; }
  .tint :global(.wash) { width: 100%; height: 100%; object-fit: cover; }
  .tint { position: absolute; inset: -40px 0 auto; width: 100%; height: 420px; opacity: 0.2; mask-image: linear-gradient(transparent, #000 34%, transparent); pointer-events: none; }
  .page { position: relative; }

  .split { display: grid; grid-template-columns: minmax(220px, 300px) minmax(0, 1fr); gap: 56px; padding-top: 32px; }
  .split .head { position: sticky; top: 32px; align-self: start; text-align: center; display: grid; gap: 20px; }
  .artist { display: flex; align-items: center; gap: 32px; margin: 12px 0 44px; }
  .pictured { position: relative; isolation: isolate; min-height: 340px; align-items: end; margin: -20px calc(var(--gutter) * -1) 36px; padding: 48px var(--gutter) 28px; color: #fff; --muted: #ffffffd9; }
  .pictured .outline { border-color: #ffffff59; }
  .head > :global(.backdrop) { z-index: -1; } .head > :global(.backdrop)::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, #00000080, #0000 70%), linear-gradient(#0000 20%, #000000a6); }
  .sections :global(#concerts) { margin-top: 0; }
  .artist .cover { width: 200px; flex: none; }
  .artist h1 { font-size: 48px; }
  .about { display: grid; gap: 5px; min-width: 0; }
  .by { font-weight: 600; }
  .actions { display: flex; align-items: center; gap: 10px; margin-top: 14px; }
  .split .actions { justify-content: center; }
  .solid, .outline { display: inline-flex; align-items: center; gap: 8px; padding: 10px 20px; border-radius: 99px; font-weight: 680; }
  .solid { background: var(--action); color: var(--on-action); }
  .outline { border: 1px solid color-mix(in srgb, var(--t-ink, #fff) 24%, transparent); }
  .solid:hover { filter: brightness(0.9); }
  .outline:hover { background: var(--hover); }
  .more { justify-self: start; }
  details { margin-top: 14px; }
  summary { cursor: pointer; color: var(--muted); font-size: 14px; font-weight: 600; }
  .description { color: var(--muted); font-size: 14px; line-height: 1.55; margin-top: 8px; text-align: left; user-select: text; white-space: pre-line; max-width: 64ch; }
  .ghost { background: var(--t2, #1c1a1a); border-radius: 6px; }
  .ghost.chip { width: 84px; height: 36px; }
  .ghost.title { width: 260px; height: 28px; margin: 40px 0 20px; }
  .ghost.card { aspect-ratio: 1; }

  @media (max-aspect-ratio: 1/1), (max-width: 900px) {
    .page { padding-top: 12px; }
    .split { grid-template-columns: minmax(0, 1fr); gap: 28px; }
    .split .head { position: static; justify-items: center; }
    .split .cover { width: min(60vw, 320px); }
    .strip { grid-auto-columns: min(40%, 220px); gap: 14px; }
    .strip.wall { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .two, .three { grid-template-columns: minmax(0, 1fr); }
    .best { flex-wrap: wrap; }
    .big { width: 84px; }
    .calls { width: 100%; }
    .calls button { flex: 1; justify-content: center; }
    .arrows { display: none; }
    .artist { gap: 18px; }
    .artist .cover { width: 112px; }
    .artist h1 { font-size: 30px; }
    h2 { font-size: 21px; }
  }
</style>
