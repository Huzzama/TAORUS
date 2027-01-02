<script lang="ts">
  import type { Item, Page, Section } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { clock, detail, isTrack, isVideos, kindName, saveLabel } from '../../lib/format';
  import { formOf } from '../../lib/album';
  import { byLine, lead, legal, sift, songs } from '../../lib/pages';
  import { PageDesk } from '../../lib/pageview.svelte';
  import ArtistBackdrop from '../../kit/ArtistBackdrop.svelte';
  import ArtistName from '../../kit/ArtistName.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Concerts from '../../kit/Concerts.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import PageState from '../../kit/PageState.svelte';
  import RowTools from '../../kit/RowTools.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Bars from '../../kit/Bars.svelte';
  import { PLAIN, Tone } from '../../lib/tone.svelte';

  let passed = $state(false), long = $state(false), wanted = $state(''), seeking = $state(false);
  const desk = new PageDesk(() => { passed = false; long = false; wanted = ''; seeking = false; });
  const { more, drag, slide, playsHere } = desk;
  const { header, isSearch } = $derived(desk);
  const tone = new Tone(() => header?.artwork);
  /** Pages about nothing in particular keep a quiet grey, as Spotify does. */
  const colour = $derived(header ? tone.now : app.route.view === 'library' && app.route.section === 'tracks' ? 'var(--deep)' : app.route.view === 'home' ? PLAIN : 'transparent');
  const isNow = app.isNow;
  const POPULAR = 5;
  const NAMES = { tracks: 'Liked Songs', playlists: 'Playlists', albums: 'Albums', artists: 'Artists', mixes: 'Mixes', recent: 'Recently played', videos: 'Videos' };
  const kind = (h: Item, p: Page) => formOf(p, h);
</script>

{#snippet skeleton()}
  <div class="page">
    {#if app.route.view === 'open' && ['album', 'playlist', 'mix', 'artist'].includes(app.route.item.kind)}
      <div class="head"><div class={['ghost', 'pic', { round: app.route.item.kind === 'artist' }]}></div><div class="about"><div class="ghost big"></div><div class="ghost small"></div></div></div>{#each [0, 1, 2, 3, 4] as _}<div class="ghost line"></div>{/each}
    {:else}{#each [0, 1] as _}<div><div class="ghost title"></div><div class="strip">{#each [0, 1, 2, 3, 4, 5] as _}<div class="ghost square"></div>{/each}</div></div>{/each}{/if}
  </div>
{/snippet}

{#snippet big(p: Page, name: string, small = false)}
  <button class={['go', { small }]} aria-label={playsHere(p) ? 'Pause' : `Play ${name}`} onclick={() => desk.press(p)}><Icon name={playsHere(p) ? 'pause' : 'play'} size={small ? 24 : 28} /></button>
{/snippet}

{#snippet follow(i: Item)}
  {#if app.canSave(i)}<button class="follow" aria-pressed={app.isSaved(i)} aria-label="{saveLabel(app.provider.info.id, i, app.isSaved(i))}: {i.title}" onclick={() => app.toggleSave(i)}>{app.isSaved(i) ? 'Following' : 'Follow'}</button>{/if}
{/snippet}

{#snippet table(s: Section, main: boolean, of: Item['kind'] | null, limit = 0)}
  {const bare = $derived(main && of === 'album')}
  {const list = $derived(main ? app.editing : null)}
  {const plays = $derived(s.items.some((i) => i.plays) && (of === 'artist' || of === 'album'))}
  {const all = $derived(sift(s.items, main ? wanted : '', byLine))}
  {const rows = $derived(limit ? all.slice(0, limit) : all)}
  <div class={['table', { bare, songs: songs(s.items), albums: !bare && !plays && songs(s.items), numbered: main && songs(s.items) }]}>
    {#if main && of !== 'artist' && songs(s.items)}<div class="cols" aria-hidden="true"><span class="n">#</span><span>Title</span>{#if plays}<span class="mid right">Plays</span>{:else if !bare}<span class="mid">Album</span>{/if}<span></span><span class="time"><Icon name="clock" size={18} /></span></div>{/if}
    <ol data-rows>
      {#each rows as { i, k } (k + i.id)}
        <li class={[list && !wanted && drag.mark(k), { now: isNow(i), held: !!list && drag.from === k, off: isTrack(i) && !i.play }]} data-row={k} oncontextmenu={(e) => app.openMenu(e, { item: i, index: k, playlist: list })}>
          <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" aria-current={isNow(i) ? 'true' : undefined} disabled={isTrack(i) && !i.play} onclick={() => app.activate(i)}></button>
          {#if main && songs(s.items)}<span class="n">{#if isNow(i) && app.playing}<Bars />{:else}<span>{k + 1}</span>{/if}<i><Icon name={isNow(i) && app.playing ? 'pause' : 'play'} size={18} /></i></span>{/if}
          <span class="first">
            {#if !bare}<span class="thumb"><Artwork item={i} size={120} round={i.kind === 'artist'} /></span>{/if}
            <span class="names"><span class="clip name">{i.title}</span><span class="clip under">{#if i.explicit}<abbr title="Explicit">E</abbr>{/if}{#if isTrack(i)}<Links item={i} />{:else}{detail(i)}{/if}</span></span>
          </span>
          {#if isTrack(i)}
            {#if plays}<span class="mid right">{i.plays?.toLocaleString('en-US') ?? ''}</span>
            {:else if !bare}<span class="clip mid">{#if i.album?.id}<button onclick={() => app.openLink(i.album!, 'album')}>{i.album.name}</button>{:else}{i.album?.name ?? ''}{/if}</span>{/if}
          {/if}
          <RowTools item={i} index={k} playlist={list} drag={list && !wanted ? drag : null} />
          {#if isTrack(i)}<span class="time">{clock(i.duration)}</span>{/if}
        </li>
      {/each}
    </ol>
    {#if !rows.length && wanted}<p class="none" role="status">No song here matches "{wanted.trim()}".</p>{/if}
  </div>
{/snippet}

<div class="pane scroll" bind:this={desk.pane} style:--tone={colour} onscroll={(e) => { passed = e.currentTarget.scrollTop > (header ? 300 : 220); }}>
  <PageState {skeleton}>
    {#snippet children(page: Page)}
      {const h = $derived(page.header)}
      {const top = $derived(desk.best(page))}
      {const liked = $derived(app.route.view === 'library' && app.route.section === 'tracks')}
      {const name = $derived(h?.title ?? (app.route.view === 'library' ? NAMES[app.route.section] : app.route.view === 'open' ? app.route.item.title : ''))}
      {#if (h?.play || liked) && lead(page)}
        <div class={['bar', { passed }]} inert={!passed}>{@render big(page, name, true)}<b class="clip">{name}</b></div>
      {/if}

      {#if h}
        {const banner = $derived(h.kind === 'artist' ? more.banner : page.banner)}
        <div class={['head', h.kind, { banner: !!banner }]} style:background-image={banner ? `url("${banner.replace(/["\\\n]/g, encodeURIComponent)}")` : undefined}>
          {#if more.now}<ArtistBackdrop {more} />{/if}
          {#if !banner}<div class={['pic', { still: !!page.album?.video }]}><Artwork item={h} size={640} wide={!!page.album?.video} round={h.kind === 'artist'} /></div>{/if}
          <div class="about">
            {#if h.kind !== 'artist'}<span>{kind(h, page)}</span>{/if}
            <ArtistName extras={more.now} pictured={!!banner}><h1 class={{ longer: h.title.length > 18, longest: h.title.length > 34 }}>{h.title}</h1></ArtistName>
            {#if page.description && h.kind !== 'artist'}<p class="two soft">{page.description}</p>{/if}
            <p class="facts">{#if h.kind !== 'artist' && (h.artists.length || h.subtitle)}<b><Links item={h} /></b>{/if}{#each page.facts.filter((f) => f !== kind(h, page) && !legal(f)).slice(0, h.kind === 'artist' ? 1 : 3) as f}<span>{f}</span>{/each}</p>
          </div>
        </div>
      {:else if liked}
        <div class="head"><div class="pic heart"><Icon name="heartFull" size={84} /></div><div class="about"><span>Playlist</span><h1>Liked Songs</h1><p class="facts">{#if lead(page) && !page.more}<span>{lead(page)!.items.length} songs</span>{/if}</p></div></div>
      {/if}

      <div class={['page', { below: !!h || liked  }]}>
        {#if h || (liked && lead(page))}
          <div class="actions">
            {#if h?.play || liked}{@render big(page, name)}{#if !h || app.shuffles(h)}<button class="act" aria-label="Shuffle {name}" title="Shuffle" onclick={() => desk.start(page, true)}><Icon name="shuffle" size={32} /></button>{/if}{/if}
            {#if h}
              {#if h.kind === 'artist'}{@render follow(h)}{:else if app.canSave(h)}<span class="act"><SaveButton item={h} size={34} /></span>{/if}
              <button class="act" aria-label="More for {h.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: h })}><Icon name="more" size={30} /></button>
            {/if}
            {#if h?.kind !== 'artist' && (lead(page)?.items.length ?? 0) > 8}
              <span class="find">{#if seeking || wanted}<label><Icon name="search" size={18} /><!-- svelte-ignore a11y_autofocus --><input autofocus bind:value={wanted} placeholder={page.more ? 'Search the songs shown' : 'Search in these songs'} aria-label="Search in these songs" onblur={() => (seeking = false)} onkeydown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); wanted = ''; seeking = false; } }} /></label>{:else}<button class="act" aria-label="Search in these songs" onclick={() => (seeking = true)}><Icon name="search" size={22} /></button>{/if}</span>
            {/if}
          </div>
        {:else if app.route.view === 'open' || (app.route.view === 'library' && !liked)}<h1 class="alone">{name}</h1>{/if}

        {#if page.filters.length}
          <div class="pills">{#each page.filters as f, n}<button aria-pressed={f.selected || (isSearch && !n && !page.filters.some((x) => x.selected))} onclick={() => app.useFilter(f)}>{f.label}</button>{/each}</div>
        {/if}

        {#if top}
          <div class="best" role="group" aria-label={top.title} oncontextmenu={(e) => app.openMenu(e, { item: top })}>
            <button class="hit" aria-label="{isTrack(top) ? 'Play' : 'Open'} {top.title}" onclick={() => app.activate(top)}></button>
            <span class="face"><Artwork item={top} size={320} round={top.kind === 'artist'} /></span>
            <span class="names"><span class="clip title">{top.title}</span><span class="clip under">{detail(top)}</span></span>
            {#if top.kind === 'artist'}{@render follow(top)}{:else}<SaveButton item={top} size={26} />{/if}
            {#if top.play}<button class="go" aria-label="Play {top.title}" onclick={() => app.play(top)}><Icon name="play" size={24} /></button>{/if}
          </div>
        {/if}

        {#each page.sections as s, n}
          {const items = $derived(top && n === 0 ? s.items.slice(1) : s.items)}
          {#if items.length}
            {const part = $derived({ ...s, items })}
            {const strip = $derived(!['list', 'shortcuts', 'links'].includes(s.layout))}
            {const wall = $derived(page.sections.length === 1 || s.layout === 'grid')}
            {const main = $derived(n === 0 && (!!h || liked))}
            {const whole = $derived(desk.filterFor(page, s))}
            {const short = $derived((isSearch && !!whole) || (main && h?.kind === 'artist' && !long))}
            <section>
              {#if (s.title && !(top && n === 0)) || s.all}
                <div class="top">
                  <h2>{s.title}</h2>
                  {#if strip && s.items.length > 5 && !wall}<span class="arrows"><button aria-label="Earlier in {s.title}" onclick={() => slide(n, -1)}><Icon name="back" size={20} /></button><button aria-label="Later in {s.title}" onclick={() => slide(n, 1)}><Icon name="forward" size={20} /></button></span>{/if}
                  {#if s.all}<button class="all" onclick={() => app.go({ view: 'open', item: s.all! })}>Show all</button>
                  {:else if whole}<button class="all" onclick={() => app.useFilter(whole)}>Show all</button>{/if}
                </div>
              {/if}
              {#if s.layout === 'shortcuts'}
                <ul class="tiles">
                  {#each items as i, k (k + i.id)}
                    <li class={{ now: isNow(i) }} oncontextmenu={(e) => app.openMenu(e, { item: i })}><button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button><span class="thumb"><Artwork item={i} size={120} round={i.kind === 'artist'} /></span><b class="two">{i.title}</b>{#if isNow(i)}<Bars />{:else if i.play}<button class="go tiny" aria-label="Play {i.title}" onclick={() => app.play(i)}><Icon name="play" size={16} /></button>{/if}</li>
                  {/each}
                </ul>
              {:else if s.layout === 'list'}
                {@render table(part, main, liked ? 'playlist' : main ? (h?.kind ?? null) : null, short ? POPULAR : 0)}
                {#if main && h?.kind === 'artist' && items.length > POPULAR}<button class="all see" onclick={() => (long = !long)}>{long ? 'Show less' : 'See more'}</button>{/if}
              {:else if s.layout === 'links'}
                <div class="cards">{#each items as i}<button class={{ flat: !i.artwork }} style:background-color={i.tint ?? undefined} onclick={() => app.activate(i)}><b>{i.title}</b>{#if i.artwork}<span><Artwork item={i} size={300} /></span>{/if}</button>{/each}</div>
              {:else}
                <ul class={['strip', { wall, clips: isVideos(items) }]} bind:this={desk.strips[n]}>
                  {#each items as i, k (k + i.id)}
                    <li class={{ now: isNow(i) }} oncontextmenu={(e) => app.openMenu(e, { item: i })}>
                      <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button>
                      <span class="face"><Artwork item={i} size={300} round={i.kind === 'artist'} wide={isVideos(items)} />{#if i.play}<button class="go quick" aria-label="Play {i.title}" onclick={() => app.play(i)}><Icon name="play" size={22} /></button>{/if}</span>
                      <span class="clip name">{i.title}</span><span class="under two">{i.subtitle || kindName(i)}</span>
                    </li>
                  {/each}
                </ul>
              {/if}
            </section>
          {/if}
        {/each}
        {#if h?.kind === 'artist'}<Concerts {more} />{/if}
        {#if h?.kind === 'artist' && page.description}
          <section><div class="top"><h2>About</h2></div><details class="story"><summary><span class="four">{page.description}</span></summary></details><p class="facts soft">{#each page.facts as f}<span>{f}</span>{/each}</p></section>
        {:else if page.facts.some(legal)}<p class="fine">{page.facts.filter(legal).join('\n')}</p>{/if}
        {#if page.more}<button class="follow" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
      </div>
    {/snippet}
  </PageState>
</div>

<style>
  .pane { position: absolute; inset: 0; background: linear-gradient(color-mix(in srgb, var(--tone) calc(55% * var(--t-tint, 1)), transparent), transparent) 0 0 / 100% 340px no-repeat local; container-type: inline-size; }
  .page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 32px; padding: 20px var(--gutter) 56px; max-width: 1500px; }
  .page.below { background: linear-gradient(color-mix(in srgb, var(--tone) calc(38% * var(--t-tint, 1)), transparent), transparent 240px); }

  .head { display: flex; align-items: flex-end; gap: 24px; padding: 72px var(--gutter) 24px; background: linear-gradient(color-mix(in srgb, var(--tone) 90%, #fff 10%), color-mix(in srgb, var(--tone) 72%, #000)); }
  .head { position: relative; } .head > :global(.backdrop)::after { content: ''; position: absolute; inset: 0; background: linear-gradient(transparent 25%, #000000a6); } .head .pic, .head .about { position: relative; }
  .banner { min-height: min(42vh, 400px); background-size: cover; background-position: center 18%; position: relative; }
  .banner::before { z-index: 0; content: ''; position: absolute; inset: 0; background: linear-gradient(transparent 30%, #00000094); }
  .banner .about { position: relative; }
  .pic { flex: none; width: clamp(128px, 24cqi, 232px); --art-radius: 4px; filter: drop-shadow(0 8px 28px #00000080); } .pic.still { width: clamp(200px, 38cqi, 380px); }
  .heart { aspect-ratio: 1; display: grid; place-items: center; border-radius: 4px; background: linear-gradient(135deg, var(--deep), color-mix(in srgb, var(--accent) 45%, #fff)); color: #fff; }
  .about { display: grid; gap: 8px; min-width: 0; color: #fff; }
  .about > span { font-size: 14.5px; }
  h1 { font-size: clamp(34px, 8.6cqi, 96px); font-weight: 900; letter-spacing: -0.045em; line-height: 1.02; text-wrap: balance; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; padding-bottom: 0.1em; margin-bottom: -0.02em; }
  h1.longer { font-size: clamp(30px, 6.2cqi, 68px); } h1.longest { font-size: clamp(26px, 4cqi, 44px); letter-spacing: -0.035em; }
  .alone { font-size: clamp(30px, 4.4cqi, 44px); padding-top: 28px; letter-spacing: -0.035em; }
  .facts > * + *::before { content: '\2022'; margin: 0 6px; opacity: 0.75; }
  .facts b { font-weight: 750; }
  .soft { color: #ffffffc4; }

  .bar { position: sticky; top: 0; z-index: 4; display: flex; align-items: center; gap: 12px; height: 64px; margin-bottom: -64px; padding: 0 var(--gutter); background: color-mix(in srgb, var(--tone) 60%, #000); color: #fff; opacity: 0; transition: opacity 160ms; }
  .bar b { font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
  .passed { opacity: 1; }
  .actions { display: flex; align-items: center; gap: 20px; }
  .go { display: grid; place-items: center; flex: none; width: 56px; height: 56px; border-radius: 50%; background: var(--action); color: var(--on-action); }
  .go:hover { scale: 1.05; filter: brightness(1.08); }
  .go.small { width: 46px; height: 46px; } .go.tiny { position: relative; width: 32px; height: 32px; }
  .act { display: grid; color: var(--muted); border-radius: 50%; }
  .act:hover { color: var(--text); }
  .act :global(.save) { padding: 0; } .act :global(.save:hover) { background: none; }
  .follow { justify-self: start; padding: 6px 16px; border-radius: 99px; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 45%, transparent); font-size: 14px; font-weight: 750; }
  .follow:not(:disabled):hover { box-shadow: inset 0 0 0 1px var(--text); scale: 1.03; }
  .find { margin-left: auto; }
  .find .act { padding: 8px; }
  .find label { display: flex; align-items: center; gap: 8px; height: 34px; width: min(260px, 40cqi); padding: 0 10px; border-radius: 4px; background: var(--field); color: var(--muted); }
  .find input { flex: 1; min-width: 0; border: 0; outline: none; background: none; font-size: 14px; color: var(--text); }

  .pills { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: -12px; }
  .pills button { padding: 5px 12px; border-radius: 99px; background: var(--field); font-size: 14.5px; }
  .pills button:hover { background: var(--hover); }
  .pills [aria-pressed='true'] { background: var(--text); color: var(--on-text); }

  .best { position: relative; display: flex; align-items: center; gap: 24px; padding: 16px; border-radius: 6px; background: var(--raised); }
  .best:hover { background: var(--lifted); }
  .best .face { width: 72px; flex: none; }
  .best .names { flex: 1; }
  .best .title { font-size: 25px; font-weight: 800; letter-spacing: -0.02em; color: var(--text); }
  .best > :global(button:not(.hit)) { position: relative; }
  .best .go { width: 48px; height: 48px; }

  .top { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; min-height: 32px; }
  h2 { font-size: 24px; font-weight: 800; letter-spacing: -0.025em; line-height: 1.2; }
  .all { margin-left: auto; font-size: 14px; font-weight: 750; color: var(--muted); }
  .all:hover { color: var(--text); text-decoration: underline; }
  .see { margin: 12px 0 0 16px; }
  .arrows { margin-left: auto; display: flex; gap: 2px; opacity: 0; transition: opacity 140ms; }
  .arrows + .all { margin-left: 0; }
  section:hover .arrows, .arrows:focus-within { opacity: 1; }
  .arrows button { padding: 5px; border-radius: 50%; color: var(--muted); }
  .arrows button:hover { color: var(--text); background: var(--hover); }

  .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(max(200px, 23%), 1fr)); gap: 8px; }
  .tiles li { position: relative; display: flex; align-items: center; gap: 10px; min-width: 0; padding-right: 10px; border-radius: 4px; background: var(--field); overflow: hidden; }
  .tiles li:hover { background: var(--picked); }
  .tiles .thumb { width: 48px; --art-radius: 0px; }
  .tiles b { flex: 1; min-width: 0; font-size: 14.5px; font-weight: 750; line-height: 1.25; pointer-events: none; }
  .tiles .go { opacity: 0; } .tiles li:hover .go, .tiles .go:focus-visible { opacity: 1; }

  .strip { display: grid; grid-auto-flow: column; grid-auto-columns: clamp(136px, 19cqi, 184px); overflow-x: auto; scrollbar-width: none; margin: 0 -12px; mask-image: linear-gradient(90deg, #000 calc(100% - 56px), #0000); }
  .strip.wall { grid-auto-flow: row; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); overflow: visible; mask-image: none; }
  .clips { grid-auto-columns: clamp(220px, 32cqi, 300px); } .clips.wall { grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); }
  .strip li { position: relative; display: grid; align-content: start; min-width: 0; padding: 12px; border-radius: 6px; }
  .strip li:hover { background: var(--hover); }
  .strip .face { position: relative; margin-bottom: 8px; filter: drop-shadow(0 6px 14px #00000059); pointer-events: none; }
  .quick { position: absolute; right: 8px; bottom: 8px; width: 42px; height: 42px; opacity: 0; translate: 0 8px; transition: opacity 180ms, translate 180ms; pointer-events: none; box-shadow: 0 8px 8px #0000004d; }
  .strip li:hover .quick, .quick:focus-visible { opacity: 1; translate: 0 0; pointer-events: auto; }
  .strip .name, .strip .under { pointer-events: none; }
  .under { color: var(--muted); font-size: 14px; }
  .two, .four { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
  .four { -webkit-line-clamp: 4; line-clamp: 4; }
  .now .name, .now b { color: var(--accent); }

  .hit { position: absolute; inset: 0; border-radius: inherit; }
  .hit:focus-visible { outline-offset: -2px; }
  .table { --cols: minmax(0, 1fr) auto 48px; } .table:not(.songs) .mid { display: none; } .table:not(.songs) .time { grid-column: 3; }
  .table.songs { --cols: minmax(0, 1.6fr) minmax(0, 1fr) auto 48px; }
  .table.songs.numbered { --cols: 24px minmax(0, 1.6fr) minmax(0, 1fr) auto 48px; }
  .table.bare.numbered:not(:has(.mid)) { --cols: 24px minmax(0, 1fr) auto 48px; }
  .cols, .table li { display: grid; grid-template-columns: var(--cols); align-items: center; gap: 16px; padding: 0 16px; }
  .cols { height: 36px; margin-bottom: 12px; border-bottom: 1px solid var(--line); color: var(--muted); font-size: 14px; }
  .cols > :nth-last-child(2), .table li > :global(.tools) { min-width: 72px; }
  .table li { position: relative; height: 56px; border-radius: 4px; }
  .table li:hover { background: var(--hover); }
  .n { position: relative; display: grid; justify-items: center; color: var(--muted); font-variant-numeric: tabular-nums; pointer-events: none; }
  .n i { position: absolute; inset: 0; display: grid; place-items: center; color: var(--text); opacity: 0; }
  li:hover .n i, .hit:focus-visible + .n i { opacity: 1; }
  li:hover .n > :not(i), .hit:focus-visible + .n > :not(i) { opacity: 0; } .n > :global(.bars) { margin: auto; } li:hover .n > :global(.bars) { opacity: 0; }
  .now .n { color: var(--accent); }
  .first { display: flex; align-items: center; gap: 12px; min-width: 0; pointer-events: none; }
  .thumb { flex: none; width: 40px; --art-radius: 4px; pointer-events: none; }
  .names { display: grid; min-width: 0; pointer-events: none; color: var(--muted); }
  .names .name { color: var(--text); font-size: 16px; } .now .names .name { color: var(--accent); }
  .names :global(button) { pointer-events: auto; position: relative; }
  li:hover .names .under { color: var(--text); }
  .mid { position: relative; color: var(--muted); font-size: 14px; pointer-events: none; }
  .mid button { display: inline; pointer-events: auto; }
  .mid button:hover { color: var(--text); text-decoration: underline; }
  .right { text-align: right; padding-right: 12%; font-variant-numeric: tabular-nums; }
  .time { color: var(--muted); font-size: 14px; text-align: right; justify-self: end; pointer-events: none; }
  abbr { margin-right: 6px; padding: 1px 5px; border-radius: 2px; background: var(--muted); color: var(--t0, #000); font-size: 9.5px; font-weight: 700; text-decoration: none; vertical-align: 1px; }
  .off .first, .off .n { opacity: 0.4; }
  .held { opacity: 0.45; }
  .before { box-shadow: 0 -2px var(--accent); } .after { box-shadow: 0 2px var(--accent); }
  .none { padding: 20px 16px; color: var(--muted); }

  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(max(170px, 23%), 1fr)); gap: 20px; }
  .cards button { position: relative; aspect-ratio: 1.75; padding: 14px 16px; border-radius: 6px; background: #3f4a63; color: #fff; overflow: hidden; display: flex; align-items: flex-start; }
  .cards button:nth-child(3n) { background: #5d3f63; } .cards button:nth-child(4n + 1) { background: #2f5d57; }
  .cards b { display: block; max-width: 72%; font-size: clamp(17px, 2.2cqi, 23px); font-weight: 800; letter-spacing: -0.025em; line-height: 1.15; overflow-wrap: anywhere; text-shadow: 0 1px 10px #00000040; }
  .cards span:not(:global(.art)) { position: absolute; right: -14px; bottom: -8px; width: 44%; rotate: 25deg; filter: drop-shadow(0 2px 6px #00000066); }
  .cards button:hover { filter: brightness(1.12); }
  .cards .flat { aspect-ratio: auto; min-height: 76px; }

  .story { max-width: 78ch; color: var(--muted); }
  summary { list-style: none; cursor: pointer; user-select: text; } summary::-webkit-details-marker { display: none; }
  details[open] .four { display: block; white-space: pre-line; }
  .story + .facts { margin-top: 12px; font-size: 14px; }
  .fine { color: var(--muted); font-size: 12px; white-space: pre-line; }

  .ghost { background: var(--field); border-radius: 6px; }
  .ghost.pic { aspect-ratio: 1; filter: none; } .ghost.round { border-radius: 50%; }
  .ghost.big { width: min(420px, 50cqi); height: 72px; } .ghost.small { width: 200px; height: 16px; } .ghost.line { height: 40px; }
  .ghost.title { width: 200px; height: 24px; margin-bottom: 16px; } .ghost.square { aspect-ratio: 1; margin: 12px; }
  .page > .head { padding-inline: 0; background: none; }

  @container (max-width: 640px) {
    .table.albums, .table.albums.songs.numbered { --cols: 24px minmax(0, 1fr) auto 48px; } .table.albums.songs:not(.numbered) { --cols: minmax(0, 1fr) auto 48px; } .albums .mid { display: none; }
    .cols, .table li { padding-inline: 8px; gap: 12px; }
  }
  @container (max-width: 520px) { .head { flex-direction: column; align-items: flex-start; padding-top: 28px; } .banner { justify-content: flex-end; } .songs .mid { display: none; } .table.songs.numbered { --cols: 24px minmax(0, 1fr) auto 44px; } h1 { font-size: 38px; } .cols { display: none; } }
  @media (prefers-reduced-motion: reduce) { .bar, .quick, .arrows { transition: none; } }
</style>
