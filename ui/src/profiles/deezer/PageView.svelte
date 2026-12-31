<script lang="ts">
  import type { Item, Page, Section } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { clock, detail, isTrack, isVideos, kindName } from '../../lib/format';
  import { Reorder } from '../../lib/reorder.svelte';
  import { ArtistExtras } from '../../lib/artist.svelte';
  import ArtistBackdrop from '../../kit/ArtistBackdrop.svelte';
  import ArtistName from '../../kit/ArtistName.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Concerts from '../../kit/Concerts.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import PageState from '../../kit/PageState.svelte';
  import RowTools from '../../kit/RowTools.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Playing from './Playing.svelte';

  let pane = $state<HTMLElement>();
  const more = new ArtistExtras(() => (app.page.status === 'ready' ? app.page.value.header : app.route.view === 'open' ? app.route.item : null), () => (app.page.status === 'ready' ? app.page.value : null));
  let strips = $state<Record<number, HTMLElement>>({});
  let wanted = $state('');
  /** The part of an artist's page that is chosen in its tabs. Empty is the overview. */
  let part = $state('');
  $effect(() => { void app.route; pane?.scrollTo(0, 0); wanted = ''; part = ''; });
  const BIO = 'Biography';
  const parts = (p: Page) => (p.header?.kind === 'artist' ? [...p.sections.filter((s) => s.title && s.items.length > 1).map((s) => s.title), ...(p.description ? [BIO] : [])] : []);
  /** The overview of an artist: songs in the wide column, people and playlists beside them, records below. */
  const split = (p: Page) => {
    if (p.header?.kind !== 'artist' || part) return null;
    const lead = p.sections.find((s) => s.layout === 'list'), pick = p.sections.find((s) => s.items.length === 1);
    const aside = p.sections.filter((s) => s !== pick && s.items.length > 1 && s.items.every((i) => i.kind === 'artist' || i.kind === 'playlist'));
    return lead ? { lead, pick, aside, rest: p.sections.filter((s) => s !== lead && s !== pick && !aside.includes(s)) } : null;
  };
  /** Sections as they are shown now. */
  const shown = (p: Page) => split(p)?.rest ?? (part ? p.sections.filter((s) => s.title === part) : p.sections);
  const choose = (title: string) => { part = title; };
  const drag = new Reorder((from, to) => { if (app.editing) app.moveInPlaylist(app.editing, from, to); });
  const isSearch = $derived(app.route.view === 'search');
  const isNow = app.isNow;
  /** The page's own music is what plays, so its big button pauses. */
  const playsHere = (p: Page) => app.playing && p.sections[0]?.layout === 'list' && p.sections[0].items.some(isNow);
  /** The best match and its songs share a wide card. */
  const best = (p: Page) => (isSearch && !p.filters.some((f) => f.selected && f !== p.filters[0]) && p.sections.length > 1 && p.sections[0].title && (p.sections[0].layout === 'list' || p.sections[0].items.length === 1) ? (p.sections[0].items[0] ?? null) : null);
  /** The songs that came with the best match stand in its card, so they are not listed again. */
  const inCard = (p: Page, n: number) => n === 0 || (n === 1 && !p.sections[1].title && p.sections[1].items.length <= 6);
  const slide = (n: number, by: number) => strips[n]?.scrollBy({ left: by * strips[n].clientWidth * 0.85, behavior: app.settings.reduceMotion ? 'auto' : 'smooth' });
  const plain = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  /** Rows keep their real position, so reordering and removing stay right while a filter is on. */
  const sift = (items: Item[], on: boolean) => {
    const all = items.map((i, k) => ({ i, k })), want = plain(wanted.trim());
    return on && want ? all.filter(({ i }) => plain(`${i.title} ${i.subtitle} ${i.artists.map((a) => a.name).join(' ')} ${i.album?.name ?? ''}`).includes(want)) : all;
  };
  const songs = (items: Item[]) => items.length > 0 && items.every(isTrack);
  const NAMES = { tracks: 'Favorite songs', playlists: 'Playlists', albums: 'Albums', artists: 'Artists', mixes: 'Mixes', recent: 'Recently played', videos: 'Videos' };
</script>

{#snippet skeleton()}
  <div class="page">
    {#if app.route.view === 'open' && app.route.item.kind !== 'artist'}<div class="head"><div class="ghost cover"></div><div class="about"><div class="ghost big"></div><div class="ghost small"></div></div></div><div>{#each [0, 1, 2, 3, 4] as _}<div class="ghost line"></div>{/each}</div>
    {:else}{#each [0, 1] as _}<div><div class="ghost title"></div><div class="strip">{#each [0, 1, 2, 3, 4] as _}<div class="ghost square"></div>{/each}</div></div>{/each}{/if}
  </div>
{/snippet}

{#snippet flat(i: Item)}
  <li class={{ now: isNow(i) }} oncontextmenu={(e) => app.openMenu(e, { item: i })}>
    <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button>
    <span class="thumb"><Artwork item={i} size={120} round={i.kind === 'artist'} />{#if isNow(i)}<span class="on"><Playing size={30} /></span>{/if}</span>
    <span class="names"><span class="clip name">{i.title}</span><span class="clip under">{i.subtitle || kindName(i)}</span></span>
  </li>
{/snippet}

{#snippet field(label: string, hint: string)}
  <label class="find"><Icon name="search" size={20} /><input type="text" bind:value={wanted} placeholder={hint} aria-label={label} onkeydown={(e) => { if (e.key === 'Escape' && wanted) { e.stopPropagation(); wanted = ''; } }} /></label>
{/snippet}

{#snippet table(s: Section, main: boolean, kind: Item['kind'] | null, more: boolean, ranked = false)}
  {const album = $derived(ranked || (main && kind === 'album'))}
  {const list = $derived(main ? app.editing : null)}
  {const rows = $derived(sift(ranked ? s.items.slice(0, 6) : s.items, main && kind === 'playlist'))}
  <div class={['table', { album, ranked, tracks: songs(s.items) }]}>
    {#if songs(s.items) && !ranked}<div class="cols" aria-hidden="true"><span>Song</span><span></span>{#if !album}<span>Artist</span><span class="al">Album</span>{:else}<span>Artist</span>{/if}<span class="time"><Icon name="clock" size={18} /></span></div>{/if}
    <ol data-rows>
      {#each rows as { i, k } (k + i.id)}
        <li class={[list && !wanted && drag.mark(k), { now: isNow(i), held: !!list && drag.from === k }]} data-row={k} oncontextmenu={(e) => app.openMenu(e, { item: i, index: k, playlist: list })}>
          <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" aria-current={isNow(i) ? 'true' : undefined} onclick={() => app.activate(i)}></button>
          <span class="first">
            <span class="thumb"><Artwork item={i} size={120} round={i.kind === 'artist'} />{#if isNow(i)}<span class="on"><Playing size={30} /></span>{:else}<span class="on over"><Icon name={isTrack(i) ? 'play' : 'forward'} size={20} /></span>{/if}</span>
            <span class="names"><span class="clip name">{album ? `${k + 1}. ` : ''}{i.title}{#if i.explicit}<abbr title="Explicit">E</abbr>{/if}</span>{#if !isTrack(i)}<span class="clip under">{detail(i)}</span>{:else}<span class="clip under slim"><Links item={i} /></span>{/if}</span>
          </span>
          <RowTools item={i} index={k} playlist={list} drag={list && !wanted ? drag : null} />
          {#if isTrack(i)}
            <span class="clip who"><Links item={i} /></span>
            {#if !album}<span class="clip al">{#if i.album?.id}<button onclick={() => app.openLink(i.album!, 'album')}>{i.album.name}</button>{:else}{i.album?.name ?? ''}{/if}</span>{/if}
            <span class="time">{clock(i.duration)}</span>
          {/if}
        </li>
      {/each}
    </ol>
    {#if !rows.length && wanted}<p class="none" role="status">No song here matches "{wanted.trim()}".{more ? ' Show more below to search further.' : ''}</p>{/if}
  </div>
{/snippet}

<div class="pane scroll" bind:this={pane}>
  <PageState {skeleton}>
    {#snippet children(page: Page)}
      {const h = $derived(page.header)}
      {const top = $derived(best(page))}
      <div class="page">
        {#if h}
          <div class={['head', { artist: h.kind === 'artist', onpicture: !!more.now?.photo, pictured: !!more.now?.photo }]}>
            {#if more.now}<ArtistBackdrop extras={more.now} />{/if}
            <div class={['cover', { still: !!page.album?.video }]}><Artwork item={h} size={1000} wide={!!page.album?.video} round={h.kind === 'artist'} /></div>
            <div class="about">
              {#if h.explicit}<span class="tag">Explicit</span>{/if}
              <ArtistName extras={more.now}><h1>{h.title}</h1></ArtistName>
              {#if h.kind !== 'artist' && (h.artists.length || h.subtitle)}<p class="by"><Links item={h} /></p>{/if}
              {#if page.facts.length}<p class="facts">{#each page.facts as f}<span>{f}</span>{/each}</p>{/if}
              {#if page.description && h.kind !== 'artist'}<details><summary><span class="two">{page.description}</span></summary></details>{/if}
            </div>
          </div>
          <div class="actions">
            {#if h.play && h.kind === 'artist'}<button class="solid wide" onclick={() => (playsHere(page) ? app.toggle() : app.play(h))}><Icon name={playsHere(page) ? 'pause' : 'play'} size={22} />{playsHere(page) ? 'Pause' : 'Play'}</button>
            {:else if h.play}
              {#if playsHere(page)}<button class="disc" aria-label="Pause" onclick={() => app.toggle()}><Playing size={48} /></button>
              {:else}<button class="disc" aria-label="Play {h.title}" onclick={() => app.play(h)}><Icon name="play" size={26} /></button>{/if}
              {#if app.shuffles(h)}<button class="round" aria-label="Shuffle {h.title}" title="Shuffle" onclick={() => app.play(h, true)}><Icon name="shuffle" size={24} /></button>{/if}
            {/if}
            <SaveButton item={h} size={24} />
            <button class="round" aria-label="More for {h.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: h })}><Icon name="more" size={24} /></button>
            {#if h.kind === 'playlist' && page.sections[0]?.items.length > 8}
              {@render field('Search in this playlist', page.more ? 'Search the songs shown' : 'Search in these songs')}
            {/if}
          </div>
          {#if parts(page).length > 1}
            <div class="tabs"><button aria-pressed={!part} onclick={() => choose('')}>Overview</button>{#each parts(page) as t}<button aria-pressed={part === t} onclick={() => choose(t)}>{t}</button>{/each}</div>
          {/if}
          {#if part === BIO}<p class="bio">{page.description}</p>{/if}
        {:else if app.route.view === 'open'}<h1 class="alone">{app.route.item.title}</h1>
        {:else if app.route.view === 'library'}
          {const all = $derived(page.sections[0]?.items ?? [])}
          <div class="shelfhead">
            <h1 class="plain">{NAMES[app.route.section]}</h1>
            {#if all.length && !page.more}<span class="tag count">{all.length}</span>{/if}
            {#if app.route.section === 'playlists' && app.offers('playlists')}<button class="pill create" onclick={() => (app.dialog = { kind: 'create', item: null })}><Icon name="plus" size={20} />New playlist</button>{/if}
          </div>
          {#if all.length > 5}{@render field('Search in this list', page.more ? 'Search what is shown' : 'Search in this list')}{/if}
        {/if}

        {#if page.filters.length && isSearch}
          <div class="tabs">{#each page.filters as f, n}<button aria-pressed={f.selected || (!n && !page.filters.some((x) => x.selected))} onclick={() => app.useFilter(f)}>{f.label}</button>{/each}</div>
        {:else if page.filters.length}
          <div class="chips">{#each page.filters as f}<button class="pill" aria-pressed={f.selected} onclick={() => app.useFilter(f)}>{f.label}</button>{/each}</div>
        {/if}

        {#if top}
          <section>
            <h2>{page.sections[0].title}</h2>
            <div class="best" role="group" aria-label={page.sections[0].title}>
              <div class="winner" role="group" aria-label={top.title} oncontextmenu={(e) => app.openMenu(e, { item: top })}>
                <button class="face" aria-label="{isTrack(top) ? 'Play' : 'Open'} {top.title}" onclick={() => app.activate(top)}><Artwork item={top} size={320} round={top.kind === 'artist'} /></button>
                <span class="clip headline">{top.title}</span><span class="clip under">{detail(top)}</span>
                {#if top.play}<span class="calls"><button class="solid" onclick={() => app.play(top)}><Icon name="play" size={16} />Play</button>{#if !isTrack(top)}<button class="pill" onclick={() => app.play(top, true)}><Icon name="shuffle" size={16} />Shuffle</button>{/if}</span>{/if}
              </div>
              {const near = $derived(page.sections.slice(1).find((s) => songs(s.items))?.items ?? page.sections[0].items.slice(1))}
              <ol data-rows>
                {#each near.slice(0, 6) as i, k (k + i.id)}
                  <li class={{ now: isNow(i) }} data-row={k} oncontextmenu={(e) => app.openMenu(e, { item: i })}>
                    <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button>
                    <span class="thumb"><Artwork item={i} size={120} round={i.kind === 'artist'} />{#if isNow(i)}<span class="on"><Playing size={26} /></span>{/if}</span>
                    <span class="names"><span class="clip name">{i.title}</span><span class="clip under">{i.subtitle || kindName(i)}</span></span>
                    <RowTools item={i} index={k} />
                  </li>
                {/each}
              </ol>
            </div>
          </section>
        {/if}

        {const cut = $derived(split(page))}
        {#if cut}
          <div class={['overview', { single: !cut.aside.length }]}>
            <div class="wide">
              <section>
                <div class="top"><h2>{cut.lead.title}</h2>{#if cut.lead.all}<button class="pill" onclick={() => app.go({ view: 'open', item: cut.lead.all! })}>See all</button>{/if}</div>
                <div class="panel">{@render table(cut.lead, true, 'artist', false, true)}</div>
              </section>
              {#if cut.pick}
                {const one = $derived(cut.pick.items[0])}
                <section>
                  {#if cut.pick.title}<div class="top"><h2>{cut.pick.title}</h2></div>{/if}
                  <div class="panel pick" role="group" aria-label={one.title} oncontextmenu={(e) => app.openMenu(e, { item: one })}>
                    <button class="face" aria-label="Open {one.title}" onclick={() => app.activate(one)}><Artwork item={one} size={500} round={one.kind === 'artist'} /></button>
                    <div><span class="headline two">{one.title}</span><span class="under">{one.subtitle}</span>
                      {#if one.play}<span class="calls"><button class="solid" onclick={() => app.play(one)}><Icon name="play" size={16} />Play</button><button class="pill" onclick={() => app.activate(one)}>Open</button></span>{/if}</div>
                  </div>
                </section>
              {/if}
            </div>
            {#if cut.aside.length}
              <aside>
                {#each cut.aside as s}
                  <section>
                    <div class="top"><h2>{s.title}</h2></div>
                    <ul class="flats bare">{#each s.items.slice(0, 5) as i, k (k + i.id)}{@render flat(i)}{/each}</ul>
                    {#if s.items.length > 5}<button class="pill further" onclick={() => { choose(s.title); pane?.scrollTo(0, 0); }}>See more</button>{/if}
                  </section>
                {/each}
              </aside>
            {/if}
          </div>
        {/if}

        {#each part === BIO ? [] : shown(page) as s, n}
          {#if !(top && inCard(page, n)) && s.items.length}
            {const strip = $derived(!['list', 'grid', 'shortcuts', 'links'].includes(s.layout))}
            {const wall = $derived(page.sections.length === 1 || !!part)}
            {const ruled = $derived(!!cut)}
            <section>
              {#if s.title || s.all || (strip && page.sections.length > 1)}
                <div class={['top', { ruled }]}>
                  <h2>{s.title}</h2>
                  {#if ruled}<i></i>{/if}
                  {#if s.all}<button class="pill" onclick={() => app.go({ view: 'open', item: s.all! })}>See all</button>{/if}
                  {#if strip && s.items.length > 5 && !wall}
                    <span class="arrows"><button aria-label="Earlier in {s.title}" onclick={() => slide(n, -1)}><Icon name="back" size={20} /></button><button aria-label="Later in {s.title}" onclick={() => slide(n, 1)}><Icon name="forward" size={20} /></button></span>
                  {/if}
                </div>
              {/if}
              {#if s.layout === 'grid' || s.layout === 'shortcuts'}
                <ul class="flats">
                  {#each s.items as i, k (k + i.id)}{@render flat(i)}{/each}
                </ul>
              {:else if s.layout === 'list'}{@render table(s, n === 0 && !!h, app.route.view === 'library' ? 'playlist' : (h?.kind ?? null), !!page.more)}
              {:else if s.layout === 'links'}
                <div class="tiles">{#each s.items as i}<button class={{ bare: !i.artwork }} onclick={() => app.activate(i)}>{#if i.artwork}<Artwork item={i} size={320} wide />{/if}<span>{i.title}</span></button>{/each}</div>
              {:else}
                <ul class={['strip', { wall, clips: isVideos(s.items) }]} bind:this={strips[n]}>
                  {#each sift(s.items, app.route.view === 'library') as { i, k } (k + i.id)}
                    <li class={{ person: i.kind === 'artist', now: isNow(i) }} oncontextmenu={(e) => app.openMenu(e, { item: i })}>
                      <div class="face">
                        <button data-main aria-label={i.title} onclick={() => app.activate(i)}><Artwork item={i} size={500} round={i.kind === 'artist'} wide={isVideos(s.items)} /></button>
                        {#if i.play && i.kind !== 'artist'}<button class="quick" aria-label="Play {i.title}" onclick={() => app.play(i)}><Icon name="play" size={20} /></button>{/if}
                        {#if i.kind !== 'artist'}<button class="dots" aria-label="More for {i.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: i })}><Icon name="more" size={20} /></button>{/if}
                      </div>
                      <span class="name two">{i.title}</span><span class="under two">{i.subtitle}</span>{#if i.explicit && !isTrack(i)}<span class="tag">Explicit</span>{/if}
                    </li>
                  {/each}
                </ul>
              {/if}
            </section>
          {/if}
        {/each}
        {#if h?.kind === 'artist' && !part}<Concerts {more} />{/if}
        {#if page.more}<button class="pill further" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
      </div>
    {/snippet}
  </PageState>
</div>

<style>
  .pane { position: absolute; inset: 0; }
  .page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 40px; padding: 24px var(--gutter) 64px; max-width: 1440px; }
  h1 { font: 800 clamp(38px, 4.8vw, 64px) / 0.98 'Archivo Variable', sans-serif; font-variation-settings: 'wdth' 62; letter-spacing: -0.012em; word-spacing: 0.08em; text-wrap: balance; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; padding-bottom: 0.08em; }
  .plain { font: 700 24px/1.2 'Inter Variable', sans-serif; font-stretch: normal; letter-spacing: -0.02em; word-spacing: 0; padding: 0; }
  .shelfhead { display: flex; align-items: center; gap: 10px; margin-bottom: -16px; }
  .create { margin-left: auto; padding: 9px 16px; font-size: 14px; }
  .shelfhead + .find { margin-bottom: -12px; }
  .tag { justify-self: start; width: fit-content; padding: 2px 5px; border-radius: 4px; background: var(--field); color: var(--t-soft, #5f5a67); font-size: 11px; font-weight: 600; text-transform: uppercase; }
  .strip .tag { margin-top: 6px; }
  .count { font-size: 13px; padding: 2px 8px; }
  .bio { max-width: 72ch; white-space: pre-line; color: var(--muted); user-select: text; }
  .overview { display: grid; grid-template-columns: minmax(0, 1fr) clamp(210px, 25%, 300px); gap: 36px; align-items: start; }
  .overview.single { grid-template-columns: minmax(0, 1fr); }
  .wide, aside { display: grid; gap: 36px; min-width: 0; grid-template-columns: minmax(0, 1fr); }
  .panel { padding: 22px 20px; border-radius: 28px; background: var(--pale); }
  .panel .table li:hover { background: var(--t3, #e8e5ec); }
  .pick { display: grid; grid-template-columns: clamp(130px, 28%, 184px) minmax(0, 1fr); gap: 20px; align-items: center; --art-radius: 12px; }
  .pick .face { margin: 0; } .pick .under { display: block; margin-top: 4px; }
  .flats.bare { grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .flats.bare li { background: none; margin: 0 -8px; padding: 6px 8px; }
  .flats.bare li:hover { background: var(--pale); }
  .flats.bare .thumb { width: 44px; }
  aside .further { margin-top: 12px; padding: 7px 14px; font-size: 13px; }
  .ruled i { flex: 1; height: 1px; background: var(--rule); order: 1; }
  .ruled .pill { order: 2; } .ruled .arrows { order: 3; margin: 0; }
  .alone { font-size: clamp(34px, 3.6vw, 48px); }
  h2 { font-size: 20px; font-weight: 700; letter-spacing: -0.015em; }

  .head { display: grid; grid-template-columns: clamp(180px, 27%, 280px) minmax(0, 1fr); gap: 32px; align-items: center; margin-bottom: -16px; }
  .head .cover { --art-radius: 16px; position: relative; }
  .head.artist { position: relative; } .pictured { color: #fff; --muted: #ffffffd9; transition: color 300ms; } .pictured .about { position: relative; }
  .head > :global(.backdrop) { inset: -14px -16px -6px; border-radius: 20px; } .head > :global(.backdrop)::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, #000000a6, #0000004d 60%, #00000026); }
  .about { display: grid; gap: 8px; min-width: 0; }
  .by { font-weight: 600; font-size: 16px; }
  .facts { color: var(--muted); font-size: 14px; }
  .facts span + span::before { content: '\2022'; margin: 0 8px; }
  details { margin-top: 8px; color: var(--muted); max-width: 68ch; }
  summary { list-style: none; cursor: pointer; user-select: text; }
  summary::-webkit-details-marker { display: none; }
  details[open] .two { display: block; white-space: pre-line; }
  .actions { display: flex; align-items: center; gap: 10px; margin-bottom: -8px; }
  .disc { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--action); color: var(--on-action); margin-right: 4px; }
  .disc:hover, .solid:hover { background: var(--deep); }
  .solid.wide { display: flex; gap: 8px; height: 48px; padding: 0 24px 0 18px; margin-right: 4px; border-radius: 14px; font-size: 15px; }
  .round { padding: 8px; border-radius: 50%; }
  .round:hover, .arrows button:hover { background: var(--hover); }
  .find { margin-left: auto; display: flex; align-items: center; gap: 10px; width: min(376px, 40%); height: 48px; padding: 0 16px; border-radius: 14px; background: var(--field); }
  .find:focus-within { box-shadow: inset 0 0 0 2px var(--accent); }
  .find input { flex: 1; min-width: 0; border: 0; background: none; outline: none; }
  .find input::placeholder { color: var(--t-soft, #6c6675); opacity: 1; }

  .tabs { display: flex; gap: 34px; overflow-x: auto; scrollbar-width: none; border-bottom: 1px solid var(--rule); }
  .tabs button { flex: none; padding: 14px 0; color: var(--muted); box-shadow: inset 0 -3px transparent; }
  .tabs button:hover { color: var(--text); }
  .tabs [aria-pressed='true'] { color: var(--text); font-weight: 650; box-shadow: inset 0 -3px var(--action); }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .pill { display: inline-flex; align-items: center; gap: 6px; flex: none; padding: 6px 13px; border-radius: 10px; border: 1px solid var(--rule); font-size: 13px; font-weight: 600; }
  .pill:not(:disabled):hover { background: var(--hover); }
  .chips .pill { border-radius: 99px; padding: 5px 14px; font-size: 14px; }
  .pill[aria-pressed='true'] { background: color-mix(in srgb, var(--t-accent, #c86ff5) 14%, var(--t0, #fff)); border-color: var(--action); }
  .solid { background: var(--action); color: var(--on-action); }
  .solid { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: 10px; font-size: 13px; font-weight: 650; }
  .further { justify-self: start; padding: 10px 18px; font-size: 14px; }
  .top { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; min-height: 36px; }
  .arrows { margin-left: auto; display: flex; gap: 4px; }
  .arrows button { padding: 8px; border-radius: 50%; }

  .strip { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - 4 * 24px) / 5); gap: 24px; overflow-x: auto; scrollbar-width: none; padding: 2px; margin: -2px; --art-radius: 12px; }
  .clips { grid-auto-columns: calc((100% - 2 * 24px) / 3); }
  .strip.wall { grid-auto-flow: row; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); row-gap: 32px; overflow: visible; }
  .clips.wall { grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); }
  .strip li { display: grid; align-content: start; gap: 2px; min-width: 0; }
  .face { position: relative; margin-bottom: 8px; }
  .strip .face > button:first-child { display: block; width: 100%; }
  .face:hover :global(.art) { filter: brightness(0.82); }
  .quick, .dots { position: absolute; bottom: 10px; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: #fff; color: #121015; opacity: 0; transition: opacity 140ms, scale 140ms; }
  .quick { left: 10px; }
  .dots { right: 10px; }
  .face:hover .quick, .face:hover .dots, .quick:focus-visible, .dots:focus-visible { opacity: 1; }
  .quick:hover, .dots:hover { scale: 1.08; }
  .person { text-align: center; }
  .name { font-weight: 620; }
  .under { color: var(--muted); font-size: 13px; }
  .two { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
  .now .name { color: var(--accent); }

  .flats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 20px; }
  .flats li { position: relative; display: flex; align-items: center; gap: 14px; padding: 0 12px 0 0; border-radius: 12px; background: var(--pale); box-shadow: 0 1px 2px #1210151f; }
  .flats:not(.bare) .thumb { width: 52px; }
  .flats.bare li { box-shadow: none; }
  .flats li:hover { background: var(--t3, #e8e5ec); }
  .hit { position: absolute; inset: 0; border-radius: 10px; }
  .thumb { position: relative; flex: none; width: 40px; pointer-events: none; }
  .on { position: absolute; inset: 0; display: grid; place-items: center; border-radius: 8px; background: #12101599; color: #fff; }
  .over { opacity: 0; }
  li:hover .over, .hit:focus-visible ~ .first .over { opacity: 1; }
  .names { display: grid; min-width: 0; pointer-events: none; }
  .names :global(button) { pointer-events: auto; position: relative; }

  .table { --cols: minmax(0, 2.1fr) auto minmax(0, 1fr) minmax(0, 1fr) 56px; }
  .table.album { --cols: minmax(0, 2.4fr) auto minmax(0, 1fr) 56px; }
  .table.ranked.ranked.tracks { --cols: minmax(0, 1fr) auto; }
  .ranked .who, .ranked .time { display: none; }
  .table:not(.tracks) { --cols: minmax(0, 1fr) auto; }
  .cols, .table li { display: grid; grid-template-columns: var(--cols); align-items: center; gap: 18px; padding: 0 8px; }
  /* Room for the buttons of a row, so the headings stand above their columns. */
  .cols > :nth-child(2), .table li > :global(.tools) { min-width: 76px; }
  .cols { height: 44px; border-bottom: 1px solid var(--rule); margin-bottom: 4px; color: var(--muted); font-size: 12px; text-transform: uppercase; }
  .table li { position: relative; height: 56px; border-radius: 10px; }
  .table li:hover { background: var(--pale); }
  .first { display: flex; align-items: center; gap: 16px; min-width: 0; pointer-events: none; }
  .table li > .who, .table li > .al { position: relative; width: fit-content; max-width: 100%; font-size: 14px; }
  .al button { display: inline; }
  .al button:hover { text-decoration: underline; text-underline-offset: 2px; }
  .time { color: var(--muted); font-size: 14px; pointer-events: none; }
  .now .who, .now .al, .now .time { color: var(--accent); }
  .slim { display: none; }
  abbr { margin-left: 10px; padding: 2px 5px; border-radius: 4px; background: var(--t-soft, #5a5462); color: var(--t0, #fff); font-size: 10px; font-weight: 700; text-decoration: none; }
  .held { opacity: 0.45; }
  .before { box-shadow: 0 -2px var(--accent); }
  .after { box-shadow: 0 2px var(--accent); }
  .none { padding: 20px 8px; color: var(--muted); }

  .best { display: grid; grid-template-columns: minmax(220px, 1fr) 2fr; margin-top: 16px; padding: 24px; border-radius: 16px; background: var(--pale); }
  .winner { display: grid; justify-items: center; align-content: center; gap: 3px; padding-right: 24px; border-right: 1px solid var(--line); min-width: 0; }
  .winner .face { width: 124px; margin-bottom: 10px; }
  .headline { max-width: 100%; font-size: 18px; font-weight: 700; }
  .winner .under { max-width: 100%; }
  .calls { display: flex; gap: 8px; margin-top: 14px; }
  .best ol { padding-left: 24px; min-width: 0; }
  .best li { position: relative; display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; align-items: center; gap: 14px; height: 54px; padding: 0 8px; border-radius: 10px; }
  .best li:hover { background: var(--hover); }

  .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(165px, 1fr)); gap: 16px; }
  .tiles button { display: grid; gap: 8px; align-content: end; font-weight: 640; }
  .tiles .bare { min-height: 88px; padding: 14px; border-radius: 12px; background: var(--t2, #f1edf6); }
  .tiles .bare:hover { background: var(--t4, #e4dcef); }

  .ghost { background: var(--t2, #efecf3); border-radius: 12px; }
  .ghost.cover { aspect-ratio: 1; border-radius: 16px; }
  .ghost.big { width: 70%; height: 58px; } .ghost.small { width: 40%; height: 18px; } .ghost.line { height: 40px; margin: 16px 0; }
  .ghost.title { width: 220px; height: 24px; margin-bottom: 20px; } .ghost.square { aspect-ratio: 1; }

  @media (max-width: 1080px) { .table.tracks:not(.album) { --cols: minmax(0, 2fr) auto minmax(0, 1fr) 52px; } .al { display: none; } .strip { grid-auto-columns: calc((100% - 3 * 20px) / 4); gap: 20px; } }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) {
    .page { gap: 30px; padding-top: 18px; }
    .head { grid-template-columns: 116px minmax(0, 1fr); gap: 16px; }
    h1 { font-size: 34px; }
    .actions { flex-wrap: wrap; }
    .find { width: 100%; margin: 0; }
    .strip { grid-auto-columns: 40%; gap: 14px; }
    .clips { grid-auto-columns: 72%; }
    .strip.wall { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .flats, .best { grid-template-columns: minmax(0, 1fr); }
    .winner { border: 0; padding: 0 0 16px; }
    .best ol { padding: 0; }
    .arrows, .cols, .who { display: none; }
    .overview { grid-template-columns: minmax(0, 1fr); }
    .panel { padding: 12px; border-radius: 20px; }
    .slim { display: block; }
    .table.tracks, .table.tracks:not(.album) { --cols: minmax(0, 1fr) auto 44px; }
    .table li > :global(.tools) { min-width: 0; }
    .table li { gap: 8px; padding: 0; }
  }
</style>
