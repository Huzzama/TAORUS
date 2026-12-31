<script lang="ts">
  import type { Item, Page, Section } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { clock, detail, isTrack, isVideos, kindName, saveLabel } from '../../lib/format';
  import { albumView } from '../../lib/album';
  import { Reorder } from '../../lib/reorder.svelte';
  import ArtistOffer from '../../kit/ArtistOffer.svelte';
  import { sized } from '../../media/artist';
  import { ArtistExtras } from '../../lib/artist.svelte';
  import ArtistBackdrop from '../../kit/ArtistBackdrop.svelte';
  import ArtistName from '../../kit/ArtistName.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Concerts from '../../kit/Concerts.svelte';
  import Bars from '../../kit/Bars.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Moving from '../../kit/Moving.svelte';
  import PageState from '../../kit/PageState.svelte';
  import RowTools from '../../kit/RowTools.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Wash from '../../kit/Wash.svelte';

  let pane = $state<HTMLElement>();
  const more = new ArtistExtras(() => (app.page.status === 'ready' ? app.page.value.header : app.route.view === 'open' ? app.route.item : null), () => (app.page.status === 'ready' ? app.page.value : null));
  let strips = $state<Record<number, HTMLElement>>({});
  let long = $state(false);
  $effect(() => { void app.route; pane?.scrollTo(0, 0); long = false; });

  const NAMES = { tracks: 'Songs', playlists: 'Playlists', albums: 'Albums', artists: 'Artists', mixes: 'Made for You', recent: 'Recently Added', videos: 'Music Videos' };
  const isSearch = $derived(app.route.view === 'search');
  const browsing = $derived(app.route.view === 'search' && !app.route.query);
  const isNow = app.isNow;
  const name = $derived.by(() => {
    const r = app.route;
    if (r.view === 'home') return 'Home';
    if (r.view === 'explore') return 'New';
    if (r.view === 'library') return r.section === 'recent' && app.provider.info.id !== 'apple-music' ? 'Recently Played' : NAMES[r.section];
    return r.view === 'open' ? r.item.title : '';
  });
  /** An empty search shows only the categories, where the service has any. */
  const parts = (p: Page) => { const cards = browsing ? p.sections.filter((s) => s.layout === 'links') : []; return cards.length ? cards : p.sections; };
  const lead = (p: Page) => (p.sections[0]?.layout === 'list' ? p.sections[0] : null);
  const playsHere = (p: Page) => app.playing && !!lead(p)?.items.some(isNow);
  const filterFor = (p: Page, s: Section) => (isSearch && (!p.filters.some((f) => f.selected) || p.filters[0]?.selected) ? p.filters.find((f, n) => n > 0 && f.label === s.title) : undefined);
  const songs = (items: Item[]) => items.length > 0 && items.every(isTrack);
  const legal = (f: string) => /^[℗©]/.test(f);
  // Some services already begin the line with the kind.
  const said = (i: Item) => i.subtitle.toLowerCase().startsWith(kindName(i).toLowerCase());
  const under = (i: Item) => (isSearch ? [said(i) && i.kind !== 'artist' ? '' : kindName(i), i.kind === 'artist' ? '' : i.subtitle] : [i.subtitle || kindName(i)]).filter(Boolean).join(' \u00b7 ');

  const drag = new Reorder((from, to) => { if (app.editing) app.moveInPlaylist(app.editing, from, to); });
  const slide = (n: number, by: number) => strips[n]?.scrollBy({ left: by * strips[n].clientWidth * 0.9, behavior: app.settings.reduceMotion ? 'auto' : 'smooth' });
</script>

{#snippet skeleton()}
  <div class="page" aria-hidden="true">
    {#if app.route.view === 'open' && ['album', 'playlist', 'mix'].includes(app.route.item.kind)}<div class="head"><div class="ghost pic"></div><div class="about"><div class="ghost big"></div><div class="ghost small"></div></div></div>{#each [0, 1, 2, 3, 4] as _}<div class="ghost line"></div>{/each}
    {:else}{#each [0, 1] as _}<div><div class="ghost title"></div><div class="strip">{#each [0, 1, 2, 3, 4, 5] as _}<div class="ghost square"></div>{/each}</div></div>{/each}{/if}
  </div>
{/snippet}

{#snippet table(s: Section, main: boolean, of: Item['kind'] | null)}
  {const album = $derived(main && of === 'album')}
  {const list = $derived(main ? app.editing : null)}
  {const all = $derived(songs(s.items))}
  <div class={['table', { album, songs: all, zebra: !main || !of }]}>
    {#if all && !album}<div class="cols" aria-hidden="true"><span>Song</span><span class="mid">Artist</span><span class="mid">Album</span><span></span><span class="time">Time</span></div>{/if}
    <ol data-rows>
      {#each s.items as i, k (k + i.id)}
        <li class={[list && drag.mark(k), { now: isNow(i), held: !!list && drag.from === k, off: isTrack(i) && !i.play }]} data-row={k} oncontextmenu={(e) => app.openMenu(e, { item: i, index: k, playlist: list })}>
          <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" aria-current={isNow(i) ? 'true' : undefined} disabled={isTrack(i) && !i.play} onclick={() => app.activate(i)}></button>
          {#if album}<span class="n">{#if isNow(i)}<Bars />{:else}<span>{k + 1}</span><i><Icon name="play" size={14} /></i>{/if}</span>{/if}
          <span class="first">
            {#if !album}<span class="thumb"><Artwork item={i} size={120} round={i.kind === 'artist'} />{#if isNow(i)}<i><Bars /></i>{/if}</span>{/if}
            <span class="names"><span class="clip name">{i.title}{#if i.explicit}<abbr title="Explicit">E</abbr>{/if}</span>{#if !all}<span class="clip under">{detail(i)}</span>{:else}<span class={['clip', 'under', { small: !album }]}><Links item={i} /></span>{/if}</span>
          </span>
          {#if all && !album}<span class="clip mid"><Links item={i} /></span><span class="clip mid">{#if i.album?.id}<button onclick={() => app.openLink(i.album!, 'album')}>{i.album.name}</button>{:else}{i.album?.name ?? ''}{/if}</span>{/if}
          <RowTools item={i} index={k} playlist={list} drag={list ? drag : null} />
          {#if isTrack(i)}<span class="time">{clock(i.duration)}</span>{/if}
        </li>
      {/each}
    </ol>
  </div>
{/snippet}

<div class="pane scroll" bind:this={pane}>
  <PageState {skeleton}>
    {#snippet children(page: Page)}
      {const h = $derived(page.header)}
      {const view = $derived(albumView(page))}
      {const artist = $derived(h?.kind === 'artist')}
      {const shown = $derived(parts(page))}
      {#if h && artist}
        <header class={['star', { photo: !!page.banner }]}>
          {#if page.banner}<img src={page.banner} alt="" referrerpolicy="no-referrer" />{:else}
            {const face = $derived(more.now?.face ? sized(more.now.face, 800, 800, 'cc') : h.artwork)}
            {#if face}<div class={['haze', { away: !!more.now?.photo }]} aria-hidden="true"><Wash src={more.now?.face ? sized(more.now.face, 120, 120, 'cc') : face} blur={48} tone="saturate(1.25)" /></div>{/if}
            <div class={['face', { away: !!more.now?.photo }]}><Artwork item={more.now?.face ? { ...h, artwork: face } : h} size={800} round /></div>
          {/if}
          {#if more.now}<ArtistBackdrop extras={more.now} />{/if}
          <ArtistName extras={more.now} pictured={!!page.banner}><h1>{h.title}</h1></ArtistName>
          <div class="keys">
            {#if page.description}<button class="disc" aria-label="About {h.title}" aria-expanded={long} onclick={() => { long = !long; if (long) requestAnimationFrame(() => document.getElementById('am-about')?.scrollIntoView({ block: 'center', behavior: app.settings.reduceMotion ? 'auto' : 'smooth' })); }}><Icon name="info" size={20} /></button>{/if}
            {#if h.play}<button class="disc large" aria-label={playsHere(page) ? 'Pause' : `Play ${h.title}`} onclick={() => (playsHere(page) ? app.toggle() : app.play(h))}><Icon name={playsHere(page) ? 'pause' : 'play'} size={28} /></button>{/if}
            {#if app.canSave(h)}<button class={['disc', { on: app.isSaved(h) }]} aria-pressed={app.isSaved(h)} aria-label="{saveLabel(app.provider.info.id, h, app.isSaved(h))}: {h.title}" title={saveLabel(app.provider.info.id, h, app.isSaved(h))} onclick={() => app.toggleSave(h)}><Icon name={app.isSaved(h) ? 'starFull' : 'star'} size={20} /></button>{:else}<button class="disc" aria-label="More for {h.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: h })}><Icon name="more" size={20} /></button>{/if}
          </div>
        </header>
        <ArtistOffer />
      {/if}

      <div class={['page', { below: artist, searching: isSearch, pair: artist && shown.length > 1 && shown[0].items.length === 1 && shown[1].layout === 'list' }]}>
        {#if h && !artist}
          <header class="head">
            <div class={['pic', { still: !!page.album?.video }]}><Artwork item={h} size={640} wide={!!page.album?.video} />{#if h.motion && app.settings.movingCovers}{#key h.motion}<Moving list={h.motion} back />{/key}{/if}</div>
            <div class="about">
              <h1>{h.title}</h1>
              {#if h.artists.length || h.subtitle}<p class="by"><Links item={h} /></p>{/if}
              <p class="facts">{(view ? [view.form, ...view.about] : [kindName(h), ...page.facts.filter((f) => !legal(f) && f !== kindName(h))].slice(0, 4)).join(' \u00b7 ')}{#if h.quality}{' \u00b7 '}{h.quality}{/if}</p>
              {#if page.description}<button class={['words', { long }]} aria-expanded={long} onclick={() => (long = !long)}>{page.description}</button>{/if}
              <div class="keys">
                {#if h.play}{#if app.shuffles(h)}<button class="disc" aria-label="Shuffle {h.title}" title="Shuffle" onclick={() => app.play(h, true)}><Icon name="shuffle" size={18} /></button>{/if}
                  <button class="go" onclick={() => (playsHere(page) ? app.toggle() : app.play(h))}><Icon name={playsHere(page) ? 'pause' : 'play'} size={18} />{playsHere(page) ? 'Pause' : 'Play'}</button>{/if}
                {#if app.canSave(h)}<span class="disc"><SaveButton item={h} size={18} /></span>{/if}
                <button class="disc" aria-label="More for {h.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: h })}><Icon name="more" size={18} /></button>
              </div>
            </div>
          </header>
        {:else if !h && name}<h1 class="alone">{name}</h1>{/if}

        {#if page.filters.length && app.route.view !== 'explore' && !browsing}
          <div class="pills">{#each page.filters as f, n}<button aria-pressed={f.selected || (isSearch && !n && !page.filters.some((x) => x.selected))} onclick={() => app.useFilter(f)}>{f.label}</button>{/each}</div>
        {/if}

        {#each shown as s, n (s.title + n)}
          {#if s.items.length}
            {const main = $derived(n === 0 && !!h && !artist)}
            {const whole = $derived(filterFor(page, s))}
            {const only = $derived(shown.length === 1)}
            {const tops = $derived(isSearch && !songs(s.items) && s.layout === 'list')}
            {const rows = $derived(s.layout === 'list' && !main && !only && !tops)}
            {const strip = $derived(!tops && s.layout !== 'links' && s.layout !== 'shortcuts' && (rows || s.layout !== 'list'))}
            <section>
              {#if s.title || s.all}
                <div class="top">
                  {#if s.all || whole}<h2><button onclick={() => (whole ? app.useFilter(whole) : app.go({ view: 'open', item: s.all! }))}>{s.title}<Icon name="forward" size={16} /></button></h2>{:else}<h2>{s.title}</h2>{/if}
                  {#if strip && !only && s.items.length > 4}<span class="arrows"><button aria-label="Earlier in {s.title}" onclick={() => slide(n, -1)}><Icon name="back" size={18} /></button><button aria-label="Later in {s.title}" onclick={() => slide(n, 1)}><Icon name="forward" size={18} /></button></span>{/if}
                </div>
              {/if}
              {#if tops || s.layout === 'shortcuts'}
                <ul class="tops">{#each s.items.slice(0, tops ? 9 : 12) as i, k (k + i.id)}
                  <li class={{ now: isNow(i) }} oncontextmenu={(e) => app.openMenu(e, { item: i })}><button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button><span class="thumb"><Artwork item={i} size={160} round={i.kind === 'artist'} /></span><span class="names"><span class="two name">{i.title}</span><span class="clip under">{under(i)}</span></span></li>
                {/each}</ul>
              {:else if rows}
                <ul class="rows" bind:this={strips[n]}>{#each s.items as i, k (k + i.id)}
                  <li class={{ now: isNow(i), off: isTrack(i) && !i.play }} oncontextmenu={(e) => app.openMenu(e, { item: i })}><button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" disabled={isTrack(i) && !i.play} onclick={() => app.activate(i)}></button><span class="thumb"><Artwork item={i} size={120} round={i.kind === 'artist'} />{#if isNow(i)}<i><Bars /></i>{/if}</span><span class="names"><span class="clip name">{i.title}{#if i.explicit}<abbr title="Explicit">E</abbr>{/if}</span><span class="clip under">{#if artist && i.album}{i.album.name}{:else if isTrack(i)}<Links item={i} />{:else}{detail(i)}{/if}</span></span><button class="more" aria-label="More for {i.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: i })}><Icon name="more" size={18} /></button></li>
                {/each}</ul>
              {:else if s.layout === 'list'}{@render table(s, main, main ? (h?.kind ?? null) : null)}
                {#if main && view}<p class="fine">{[view.released, view.size, ...view.rights].filter(Boolean).join('\n')}</p>{:else if main && !page.more}<p class="fine">{[`${s.items.length} ${s.items.length === 1 ? 'song' : 'songs'}`, ...page.facts.filter(legal)].join('\n')}</p>{/if}
              {:else if s.layout === 'links'}
                <div class="cards">{#each s.items as i, k (k + i.id)}<button class={{ flat: !i.artwork }} style:background-color={i.tint ?? undefined} onclick={() => app.activate(i)}>{#if i.artwork}<Artwork item={i} size={400} wide />{/if}<b>{i.title}</b></button>{/each}</div>
              {:else}
                <ul class={['strip', { wall: only, clips: isVideos(s.items), faces: s.items.every((i) => i.kind === 'artist'), hero: n === 0 && (app.route.view === 'home' || app.route.view === 'explore') }]} bind:this={strips[n]}>
                  {#each s.items as i, k (k + i.kind + i.id)}
                    <li class={{ now: isNow(i) }} oncontextmenu={(e) => app.openMenu(e, { item: i })}>
                      <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button>
                      <span class="art"><Artwork item={i} size={480} round={i.kind === 'artist'} wide={isVideos(s.items)} />{#if i.kind !== 'artist'}<span class="quick">{#if i.play}<button aria-label="Play {i.title}" onclick={() => app.play(i)}><Icon name="play" size={16} /></button>{/if}<button aria-label="More for {i.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: i })}><Icon name="more" size={16} /></button></span>{/if}</span>
                      <span class="clip name">{i.title}{#if i.explicit}<abbr title="Explicit">E</abbr>{/if}</span>{#if i.kind !== 'artist'}<span class="under two">{i.subtitle || kindName(i)}</span>{/if}
                    </li>
                  {/each}
                </ul>
              {/if}
            </section>
          {/if}
        {/each}
        {#if artist}<Concerts {more} />{/if}
        {#if artist && page.description}
          <section class="tell" id="am-about"><h2>About {h!.title}</h2><button class={['words', { long }]} aria-expanded={long} onclick={() => (long = !long)}>{page.description}</button>{#if page.facts.length}<p class="facts">{page.facts.join(' \u00b7 ')}</p>{/if}</section>
        {/if}
        {#if page.more}<button class="further" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show More'}</button>{/if}
      </div>
    {/snippet}
  </PageState>
</div>

<style>
  .pane { position: absolute; inset: 0; container-type: inline-size; }
  .page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 34px; padding: 28px var(--gutter) 120px; max-width: 1700px; }
  .page.searching { padding-top: 72px; } .page.below { padding-top: 20px; }
  h1 { letter-spacing: -0.022em; line-height: 1.15; text-wrap: balance; overflow-wrap: anywhere; }
  .alone { font-size: 30px; font-weight: 720; margin-bottom: -10px; }

  .head { display: flex; align-items: center; gap: 34px; padding-top: 24px; }
  .pic { position: relative; flex: none; width: clamp(150px, 27cqi, 270px); --art-radius: 10px; filter: drop-shadow(0 14px 34px #00000059); }
  .still { width: clamp(220px, 40cqi, 420px); }
  .about { display: grid; justify-items: start; gap: 4px; min-width: 0; }
  .about h1 { font-size: 26px; font-weight: 720; }
  .by { font-size: 24px; line-height: 1.25; letter-spacing: -0.015em; }
  .facts { font-size: 12.5px; font-weight: 580; color: var(--muted); }
  .words { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; max-width: 62ch; margin-top: 14px; color: var(--muted); text-align: left; white-space: pre-line; line-height: 1.45; }
  .words.long { display: block; user-select: text; }
  .words:hover { color: var(--text); }
  .keys { display: flex; align-items: center; gap: 12px; margin-top: 16px; }
  .disc { display: grid; place-items: center; flex: none; width: 34px; height: 34px; border-radius: 50%; background: var(--selected); }
  .disc:hover { background: var(--picked); } .disc :global(.save) { padding: 8px; }
  .disc.on { color: #ffd83d; }
  .go { display: flex; align-items: center; justify-content: center; gap: 6px; min-width: 124px; height: 36px; border-radius: 99px; background: var(--action); color: var(--on-action); font-weight: 650; }
  .go:hover, .disc.large:hover { filter: brightness(0.9); }

  .star { position: relative; display: grid; justify-items: center; padding: 64px var(--gutter) 8px; }
  .star.photo { padding-top: 0; min-height: min(62vh, 52cqi); align-content: end; }
  .star { --logo-left: 50%; --logo-shift: -50% 0; --logo-width: 560px; } .star > :global(.name) { width: 100%; } .star > :global(.backdrop) { mask-image: linear-gradient(#000 48%, #0000 98%); }
  .star > img { transition: opacity 500ms; } .star:has(> :global(.backdrop.loaded)) > img { opacity: 0; }
  .star > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 20%; mask-image: linear-gradient(#000 48%, #0000 98%); }
  .star h1 { position: relative; font-size: clamp(38px, 7cqi, 84px); font-weight: 800; letter-spacing: -0.045em; line-height: 1; text-align: center; text-shadow: 0 2px 30px var(--t-glow, #0000008c); }
  .star .keys { position: relative; gap: 16px; }
  .star .disc { backdrop-filter: blur(16px); }
  .star .large { width: 56px; height: 56px; background: var(--action); color: var(--on-action); }
  /* Without a wide photograph the portrait is large, and its colours fill the head. */
  .haze { position: absolute; inset: 0; overflow: hidden; opacity: 0.55; mask-image: linear-gradient(#000 30%, #0000 98%); transition: opacity 500ms; } .haze :global(.wash) { position: absolute; inset: -20%; width: 140%; height: 140%; object-fit: cover; }
  .away { opacity: 0; } .face { position: relative; transition: opacity 500ms; }
  .face { width: clamp(180px, 34cqi, 340px); margin-bottom: 20px; filter: drop-shadow(0 14px 34px #00000059); }

  /* The newest record stands beside the songs people know. */
  @container (min-width: 700px) {
    .pair { grid-template-columns: clamp(150px, 20cqi, 230px) minmax(0, 1fr); column-gap: 36px; } .pair > :global(*) { grid-column: 1 / -1; }
    .pair > section:nth-of-type(1) { grid-column: 1; } .pair > section:nth-of-type(2) { grid-column: 2; }
    .pair > section:nth-of-type(1) .strip { grid-auto-columns: 100%; margin: 0; padding: 0; } .pair > section:nth-of-type(2) .rows { margin-left: 0; padding-left: 0; grid-template-rows: repeat(4, 54px); }
    .pair > section:nth-of-type(2) .rows li { margin: 0; box-shadow: 0 -1px var(--line); } .pair > section:nth-of-type(2) .rows li:nth-child(4n + 1) { box-shadow: none; }
  }

  .top { display: flex; align-items: center; justify-content: space-between; min-height: 28px; margin-bottom: 12px; }
  h2 { font-size: 17px; font-weight: 700; letter-spacing: -0.012em; }
  h2 button { display: flex; align-items: center; gap: 3px; } h2 button :global(svg) { color: var(--muted); } h2 button:hover :global(svg) { color: var(--text); translate: 2px 0; }
  .arrows { display: flex; gap: 2px; opacity: 0; transition: opacity 140ms; }
  section:hover .arrows, .arrows:focus-within { opacity: 1; }
  .arrows button { padding: 5px; border-radius: 50%; color: var(--muted); } .arrows button:hover { background: var(--hover); color: var(--text); }

  .hit { position: absolute; inset: 0; border-radius: inherit; }
  .name { pointer-events: none; }
  .under { color: var(--muted); font-size: 12.5px; pointer-events: none; }
  .names { display: grid; min-width: 0; flex: 1; pointer-events: none; }
  .names :global(button), .mid :global(button) { pointer-events: auto; position: relative; }
  .two { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
  .now .name { font-weight: 620; }
  abbr { display: inline-block; margin-left: 6px; padding: 0 3.5px; border-radius: 3px; background: color-mix(in srgb, var(--t-ink, #fff) 34%, transparent); color: #000; font-size: 9px; font-weight: 750; line-height: 13px; text-decoration: none; vertical-align: 1px; }

  .strip { display: grid; grid-auto-flow: column; grid-auto-columns: clamp(140px, 18.2cqi, 220px); gap: 20px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; margin: 0 calc(var(--gutter) * -1); padding: 0 var(--gutter); scroll-padding: 0 var(--gutter); }
  .strip.hero { grid-auto-columns: clamp(190px, 24cqi, 300px); }
  .strip.wall { grid-auto-flow: row; grid-template-columns: repeat(auto-fill, minmax(156px, 1fr)); row-gap: 26px; overflow: visible; }
  .strip.faces { grid-auto-columns: clamp(96px, 11.5cqi, 140px); } .strip.faces.wall { grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); } .faces .name { text-align: center; font-size: 13px; }
  .strip.clips { grid-auto-columns: clamp(220px, 29cqi, 340px); } .strip.clips.wall { grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); }
  .strip li { position: relative; display: grid; align-content: start; min-width: 0; scroll-snap-align: start; border-radius: 8px; }
  .art { position: relative; margin-bottom: 7px; pointer-events: none; }
  .art::after { content: ''; position: absolute; inset: 0; border-radius: var(--art-radius); background: #00000059; opacity: 0; transition: opacity 140ms; }
  .faces .art::after { border-radius: 50%; }
  .strip li:hover .art::after, .strip li:focus-within .art::after { opacity: 1; }
  .quick { position: absolute; z-index: 1; inset: auto 9px 9px; display: flex; justify-content: space-between; opacity: 0; transition: opacity 140ms; }
  .strip li:hover .quick, .strip li:focus-within .quick { opacity: 1; } .strip li:hover .quick button, .quick button:focus-visible { pointer-events: auto; }
  .quick button { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: #ffffff38; backdrop-filter: blur(12px); color: #fff; } .quick button:last-child { margin-left: auto; }
  .quick button:hover { background: var(--accent); color: var(--t0, #000); }

  .rows { display: grid; grid-auto-flow: column; grid-template-rows: repeat(3, 52px); grid-auto-columns: clamp(240px, 31.6cqi, 420px); column-gap: 20px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; margin: 0 calc(var(--gutter) * -1); padding: 0 var(--gutter); scroll-padding: 0 var(--gutter); }
  .rows li { position: relative; display: flex; align-items: center; gap: 12px; min-width: 0; padding: 0 6px; margin: 0 -6px; border-radius: 6px; scroll-snap-align: start; box-shadow: 0 -1px var(--line); }
  .rows li:nth-child(3n + 1) { box-shadow: none; }
  .rows li:hover { background: var(--hover); }
  .thumb { position: relative; flex: none; width: 40px; --art-radius: 5px; pointer-events: none; }
  .thumb i { position: absolute; inset: 0; display: grid; place-items: center; border-radius: 5px; background: #00000080; --accent: #fff; }
  .more { position: relative; padding: 5px; border-radius: 50%; color: var(--muted); } .more:hover { background: var(--hover); color: var(--text); }

  .tops { display: grid; grid-template-columns: repeat(auto-fill, minmax(max(220px, 30%), 1fr)); gap: 16px; }
  .tops li { position: relative; display: flex; align-items: center; gap: 14px; min-width: 0; padding: 12px; border-radius: 10px; background: var(--hover); box-shadow: inset 0 0 0 1px var(--line); }
  .tops li:hover { background: var(--selected); } .tops .thumb { width: 72px; --art-radius: 7px; }

  .table { --cols: minmax(0, 1fr) auto 48px; } .table.songs { --cols: minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 1fr) auto 48px; } .table.songs.album { --cols: 26px minmax(0, 1fr) auto 48px; }
  .cols, .table li { display: grid; grid-template-columns: var(--cols); align-items: center; gap: 16px; padding: 0 10px; margin: 0 -10px; }
  .cols { height: 30px; font-size: 12px; font-weight: 560; color: var(--muted); }
  .table li { position: relative; height: 54px; border-radius: 6px; box-shadow: 0 -1px var(--line); }
  .zebra li { box-shadow: none; } .zebra li:nth-child(odd) { background: color-mix(in srgb, var(--t-ink, #fff) 4%, transparent); }
  .table li:hover { background: var(--hover); }
  .table li.before { box-shadow: 0 -2px var(--accent); } .table li.after { box-shadow: 0 2px var(--accent); }
  .table .now { background: var(--selected); }
  .cols > :nth-last-child(2), .table li > :global(.tools) { min-width: 66px; }
  .first { display: flex; align-items: center; gap: 12px; min-width: 0; pointer-events: none; }
  .n { position: relative; display: grid; place-items: center; color: var(--muted); pointer-events: none; font-variant-numeric: tabular-nums; }
  .n i { position: absolute; opacity: 0; color: var(--text); } li:hover .n i { opacity: 1; } li:hover .n > span:not(:global(.bars)) { opacity: 0; }
  .mid { position: relative; font-size: 13.5px; color: var(--muted); pointer-events: none; } .mid button:hover { color: var(--text); text-decoration: underline; }
  .small { display: none; }
  .time { color: var(--muted); font-size: 13px; text-align: right; pointer-events: none; font-variant-numeric: tabular-nums; }
  .off > :not(button) { opacity: 0.4; } .held { opacity: 0.45; }
  .fine { margin-top: 20px; color: var(--muted); font-size: 12px; white-space: pre-line; }

  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(max(168px, 23%), 1fr)); gap: 18px; }
  .cards button { position: relative; aspect-ratio: 1.78; border-radius: 10px; background: #4b4b52; color: #fff; overflow: hidden; }
  .cards b { position: absolute; left: 14px; right: 14px; bottom: 11px; text-align: left; font-size: 14.5px; font-weight: 660; text-shadow: 0 1px 8px #00000073; }
  .cards button :global(.art) { position: absolute; inset: 0; width: 100%; height: 100%; }
  .cards button:hover { filter: brightness(1.1); }
  .cards .flat { aspect-ratio: auto; min-height: 64px; }

  .pills { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: -10px; }
  .pills button { padding: 5px 13px; border-radius: 99px; background: var(--field); font-size: 13px; font-weight: 560; } .pills button:hover { background: var(--selected); }
  .pills [aria-pressed='true'] { background: var(--action); color: var(--on-action); }
  .tell .facts { margin-top: 10px; } .tell .words { margin-top: 8px; }
  .further { justify-self: start; padding: 8px 18px; border-radius: 99px; background: var(--selected); font-weight: 620; } .further:hover { background: var(--picked); }

  .ghost { background: var(--field); border-radius: 10px; } .ghost.pic { aspect-ratio: 1; filter: none; } .ghost.big { width: min(320px, 40cqi); height: 28px; } .ghost.small { width: 180px; height: 18px; } .ghost.line { height: 40px; margin: -10px 0; } .ghost.title { width: 160px; height: 18px; margin-bottom: 14px; } .ghost.square { aspect-ratio: 1; }

  @container (max-width: 720px) { .table.songs:not(.album) { --cols: minmax(0, 1fr) auto 44px; } .mid { display: none; } .small { display: block; } }
  @container (max-width: 520px) { .head { flex-direction: column; text-align: center; padding-top: 32px; gap: 18px; } .about { justify-items: center; } .page { padding-top: 64px; gap: 28px; } .pic { width: 58cqi; } .table li > :global(.tools) { min-width: 0; } .star.photo { min-height: 96cqi; } }
  @media (prefers-reduced-motion: reduce) { .arrows, .quick, .art::after { transition: none; } }
</style>
