<script lang="ts">
  import '@fontsource-variable/inter';
  import { setContext } from 'svelte';
  import type { Item, LibrarySection } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { clock } from '../../lib/format';
  import { Tone } from '../../lib/tone.svelte';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Dialogs from '../../kit/Dialogs.svelte';
  import Icon, { type IconName } from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Lyrics from '../../kit/Lyrics.svelte';
  import Mark from '../../kit/Mark.svelte';
  import Menu from '../../kit/Menu.svelte';
  import QualityPicker from '../../kit/QualityPicker.svelte';
  import Queue from '../../kit/Queue.svelte';
  import SidePlaylists from '../../kit/SidePlaylists.svelte';
  import Slider from '../../kit/Slider.svelte';
  import PageView from './PageView.svelte';
  import Player from './Player.svelte';
  import Search from './Search.svelte';
  // One quiet ground that takes the colour of the album in front, a lighter
  // column of places, and the player as a floating piece of glass.
  setContext('keep', ['plus', 'check']);

  const LIBRARY: Record<LibrarySection, [string, IconName]> = { recent: ['Recently Added', 'clock'], artists: ['Artists', 'microphone'], albums: ['Albums', 'stack'], tracks: ['Songs', 'note'], videos: ['Music Videos', 'film'], mixes: ['Made for You', 'person'], playlists: ['All Playlists', 'tiles'] };
  const ORDER: LibrarySection[] = ['recent', 'artists', 'albums', 'tracks', 'videos', 'mixes'];
  const own = $derived(app.offers('library') ? app.provider.info.library : []);
  /** Other services keep what was played here, not what was added. */
  const label = (s: LibrarySection) => (s === 'recent' && app.provider.info.id !== 'apple-music' ? 'Recently Played' : LIBRARY[s][0]);
  /** Apple Music's own page of stations. Its adapter knows this address. */
  const RADIO = { id: '', kind: 'other', title: 'Radio', subtitle: '', artists: [], album: null, artwork: null, motion: null, duration: null, explicit: false, quality: null, plays: null, tint: null, play: null, open: { grouping: 'radio' }, saved: null, save: null, entry: null, editable: false } satisfies Item;
  const onRadio = $derived(app.route.view === 'open' && (app.route.item.open as { grouping?: string } | null)?.grouping === 'radio');

  const head = $derived(app.page.status === 'ready' ? app.page.value.header : app.route.view === 'open' ? app.route.item : null);
  const tone = new Tone(() => head?.artwork);
  const coloured = $derived(!!head?.artwork);

  let side = $state<'' | 'lyrics' | 'queue'>(''), places = $state(false);
  const turn = (to: 'lyrics' | 'queue') => { side = side === to ? '' : to; };
  $effect(() => { void app.route; places = false; });

  const p = $derived(app.playback);
  const idle = $derived(!app.current);
  const large = () => { app.panel = app.offers('lyrics') ? 'lyrics' : 'queue'; app.nowPlaying = true; };
</script>

{#snippet place(name: string, icon: IconName, here: boolean, go: () => void)}
  <button class={['place', { here }]} aria-current={here ? 'page' : undefined} onclick={go}><Icon name={icon} size={18} /><span class="clip">{name}</span></button>
{/snippet}

<div class={['shell', { coloured, side: !!side }]} style:--tone={tone.now}>
  <nav class={['scroll', { places }]} aria-label="Main" data-stage="navigation" inert={app.nowPlaying}>
    <div class="brand" data-stage="brand"><Mark size={20} /><b class={['clip', { long: app.provider.info.name.length > 11 && app.at > 0 }]}>{app.provider.info.name}</b>{#if app.at > 0}<button class="back" aria-label="Back" title="Back" onclick={() => app.step(-1)}><Icon name="back" size={18} /></button>{/if}</div>
    {#if app.offers('search')}{@render place('Search', 'search', app.route.view === 'search', () => app.go({ view: 'search', query: '', filter: null }))}{/if}
    {@render place('Home', 'home', app.route.view === 'home', () => app.go({ view: 'home' }))}
    {#if app.offers('explore')}{@render place('New', 'tiles', app.route.view === 'explore', () => app.go({ view: 'explore' }))}{/if}
    {#if app.provider.info.id === 'apple-music'}{@render place('Radio', 'radio', onRadio, () => app.go({ view: 'open', item: RADIO }))}{/if}
    {#if own.length}
      <h2>Library</h2>
      {#each ORDER.filter((s) => own.includes(s)) as s}{@render place(label(s), LIBRARY[s][1], app.route.view === 'library' && app.route.section === s, () => app.go({ view: 'library', section: s }))}{/each}
    {/if}
    {#if own.includes('playlists')}
      <h2>Playlists</h2>
      {@render place('All Playlists', 'tiles', app.route.view === 'library' && app.route.section === 'playlists', () => app.go({ view: 'library', section: 'playlists' }))}
      {#if app.provider.account === 'signedIn'}
        <div class="mine"><SidePlaylists>{#snippet row(i)}<Icon name="playlist" size={18} /><span class="clip">{i.title}</span>{/snippet}</SidePlaylists></div>
        {#if app.offers('playlists')}{@render place('New Playlist', 'plus', false, () => (app.dialog = { kind: 'create', item: null }))}{/if}
      {/if}
    {/if}
    <div class="foot">
      {#if app.provider.account === 'signedOut'}<button class="signin" onclick={app.showOfficial}><Icon name="person" size={16} />Sign In</button>{/if}
      {@render place('Settings', 'gear', false, () => (app.menu = true))}
    </div>
  </nav>

  <main inert={app.nowPlaying}><PageView /></main>
  <div class="over" inert={app.nowPlaying}>
    <button class="books" aria-label="Places" aria-expanded={places} onclick={() => (places = !places)}><Icon name={places ? 'close' : 'library'} size={20} /></button>
    {#if app.at > 0}<button class="back" aria-label="Back" title="Back" onclick={() => app.step(-1)}><Icon name="back" size={18} /></button>{/if}
    {#if app.route.view === 'search'}<div class="find"><Search /></div>{/if}
  </div>
  {#if side && !app.nowPlaying}<aside class={['scroll', side]} aria-label={side === 'queue' ? 'Queue' : 'Lyrics'}>{#if side === 'queue'}<h2>Queue</h2><Queue />{:else}<Lyrics sung />{/if}</aside>{/if}

  <footer aria-label="Player" inert={app.nowPlaying}>
    <div class="transport" data-stage="transport">
      {#if app.offers('shuffle')}<button class="mode" aria-label="Shuffle" aria-pressed={!!p.shuffle} disabled={idle} onclick={app.shuffle}><Icon name="shuffle" size={16} /></button>{/if}
      <button aria-label="Previous" disabled={idle} onclick={app.previous}><Icon name="previous" size={22} /></button>
      <button class={{ busy: app.busy }} aria-label={app.playing ? 'Pause' : 'Play'} disabled={idle} onclick={() => app.toggle()}><Icon name={app.playing ? 'pause' : 'play'} size={28} /></button>
      <button aria-label="Next" disabled={idle} onclick={app.next}><Icon name="next" size={22} /></button>
      {#if app.offers('repeat')}<button class="mode" aria-label="Repeat: {p.repeat ?? 'off'}" aria-pressed={!!p.repeat && p.repeat !== 'off'} disabled={idle} onclick={() => app.repeat()}><Icon name={p.repeat === 'one' ? 'repeatOne' : 'repeat'} size={16} /></button>{/if}
    </div>
    <div class="now">
      <button class="cover" aria-label="Open the player" title="Open the player" disabled={idle} onclick={large}><Artwork item={app.current} size={120} stage={!app.nowPlaying} /></button>
      <div class="names" data-stage="title">
        {#if idle}<span class="clip by">Choose something to play</span>
        {:else}<span class="clip name">{p.advert ? 'Ad' : app.current!.title}</span><span class="clip by">{#if p.error}{p.error}{:else if !p.advert}<Links item={app.current!} /><AlbumLink sep={' \u2014 '} />{/if}</span>{/if}
      </div>
      {#if p.preview}<span class="sample" title="This account gets short samples">Preview</span>{/if}
      {#if app.current && !p.advert}<button class="more" aria-label="More for {app.current.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: app.current! })}><Icon name="more" size={18} /></button>{/if}
      <div class="line" data-stage="progress"><Slider label="Position" value={app.position} max={p.duration || 1} text="{clock(app.position)} of {clock(p.duration)}" disabled={idle || p.advert || !app.offers('seek')} onchange={(v) => app.seek(v)} /></div>
    </div>
    <div class="tools">
      <span class="quality-spot"><QualityPicker icon /></span>
      {#if app.offers('lyrics')}<button aria-label="Lyrics" title="Lyrics" aria-pressed={side === 'lyrics'} onclick={() => turn('lyrics')}><Icon name="quote" size={18} /></button>{/if}
      <button aria-label="Queue" title="Queue" aria-pressed={side === 'queue'} onclick={() => turn('queue')}><Icon name="queue" size={18} /></button>
      <span class="volume"><button aria-label={p.volume > 0 ? 'Mute' : 'Unmute'} onclick={app.mute}><Icon name={p.volume > 0 ? 'volume' : 'mute'} size={18} /></button><span class="amount"><Slider label="Volume" value={p.volume} max={1} live text="{Math.round(p.volume * 100)}%" onchange={(v) => app.setVolume(v)} /></span></span>
    </div>
  </footer>
  {#if app.nowPlaying}<Player />{/if}
  <Menu />
  <Dialogs />
</div>

<style>
  .shell {
    --base: var(--t0, #1f1f1f); --ground: var(--base); --lift: var(--t-ink, #ffffff); --text: var(--t-ink, #fff); --on-text: var(--t0, #1c1c1e); --muted: var(--t-soft, #ffffffa3); --accent: var(--t-accent, #7cc3ee); --action: var(--t-ink, #fff); --on-action: var(--t0, #1c1c1e); --tools: var(--t-soft, #dcdad6); --tools-on: var(--t-ink, #fff);
    --hover: color-mix(in srgb, var(--t-ink, #fff) 8%, transparent); --selected: color-mix(in srgb, var(--t-ink, #fff) 12%, transparent); --picked: color-mix(in srgb, var(--t-ink, #fff) 20%, transparent); --line: color-mix(in srgb, var(--t-ink, #fff) 10%, transparent); --field: color-mix(in srgb, var(--t-ink, #fff) 8%, transparent); --focus: var(--accent); --shadow: var(--t-shadow, 0 18px 50px #00000080); --art-empty: color-mix(in srgb, var(--t-ink, #fff) 9%, transparent); --slider-fill: color-mix(in srgb, var(--t-ink, #fff) 85%, transparent); --slider-rest: color-mix(in srgb, var(--t-ink, #fff) 20%, transparent);
    --art-radius: 8px; --button-radius: 99px; --row-radius: 6px; --menu-radius: 12px; --menu-pad: 5px; --menu-rule: color-mix(in srgb, var(--t-ink, #fff) 10%, transparent); --menu-gap: 5px; --dialog-radius: 16px; --gutter: 40px; --nav: 232px;
    --sheet: color-mix(in srgb, color-mix(in srgb, var(--ground), var(--lift) 11%) 90%, transparent); --menu-ground: color-mix(in srgb, var(--ground), var(--lift) 14%); --raised: color-mix(in srgb, var(--ground), var(--lift) 9%); --panel: color-mix(in srgb, var(--ground), var(--lift) 7%); --lifted: color-mix(in srgb, var(--ground), var(--lift) 15%);
    position: relative; height: 100%; display: grid; grid-template-columns: var(--nav) minmax(0, 1fr); overflow: hidden;
    background: var(--ground); color: var(--text); font: 430 14px/1.4 -apple-system, BlinkMacSystemFont, 'Inter Variable', sans-serif; transition: background-color 500ms;
  }
  .coloured { --ground: color-mix(in srgb, var(--tone) 58%, #000); --muted: #ffffffb8; }
  :global([data-theme='dark']) .coloured { --accent: #fff; }
  /* A light page takes on only a breath of the cover, so its dark words stay readable. */
  :global([data-theme='light']) .coloured { --ground: color-mix(in srgb, var(--tone) 14%, var(--t0)); --muted: var(--t-soft); }

  nav { position: relative; z-index: 3; display: flex; flex-direction: column; gap: 2px; padding: 22px 14px 14px; background: var(--panel); transition: background-color 500ms; }
  .brand { display: flex; align-items: center; gap: 9px; padding: 0 10px 16px; }
  .brand b { font-size: 19px; font-weight: 680; letter-spacing: -0.03em; } .brand b.long { font-size: 16.5px; }
  .place { display: flex; align-items: center; gap: 10px; flex: none; min-height: 34px; padding: 0 10px; border-radius: 8px; text-align: left; }
  .place:hover { background: var(--hover); }
  .place > :global(svg), .mine :global(svg) { color: var(--accent); flex: none; }
  .here, .here:hover { background: var(--selected); font-weight: 620; }
  nav h2 { flex: none; padding: 18px 10px 6px; font-size: 12px; font-weight: 600; color: var(--muted); }
  .mine :global(button) { gap: 10px; min-height: 34px; padding: 0 10px; }
  .mine :global(.here) { background: var(--selected); font-weight: 620; }
  .foot { position: sticky; bottom: -14px; z-index: 1; margin: auto -14px -14px; padding: 10px 14px 14px; background: var(--panel); transition: background-color 500ms; display: grid; gap: 6px; }
  .signin { display: flex; align-items: center; justify-content: center; gap: 8px; height: 34px; border-radius: 8px; background: var(--selected); font-weight: 620; }
  .signin:hover { background: var(--picked); }

  /* The player covers this. Once it is there, the page below need not stay on the graphics card. It is back at once when the player goes. */
  main[inert], nav.scroll[inert] { visibility: hidden; transition: visibility 0s 700ms; }
  main { position: relative; min-width: 0; min-height: 0; }
  .over { position: absolute; z-index: 5; left: var(--nav); right: 0; top: 0; padding: 14px 20px; display: flex; pointer-events: none; }
  .over > * { pointer-events: auto; }
  .brand .back { margin: -6px -4px -6px auto; padding: 7px; border-radius: 50%; color: var(--muted); } .brand .back:hover { background: var(--hover); color: var(--text); }
  .over .back, .books { position: absolute; left: 14px; top: 14px; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: var(--sheet); backdrop-filter: blur(24px); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--t-ink, #fff) 12%, transparent); }
  .over .back:hover, .books:hover { background: var(--lifted); }
  .books { display: none; }
  .find { flex: 1; margin: 0 24px; }
  .over .back { display: none; }

  aside { position: absolute; z-index: 4; right: 0; top: 0; bottom: 0; width: 320px; padding: 20px 14px 96px; background: var(--sheet); backdrop-filter: blur(40px) saturate(1.6); box-shadow: inset 1px 0 color-mix(in srgb, var(--t-ink, #fff) 8%, transparent); animation: in 260ms cubic-bezier(0.2, 0.85, 0.25, 1); }
  @keyframes in { from { translate: 100% 0; } }
  aside h2 { padding: 4px 12px 8px; font-size: 18px; font-weight: 700; letter-spacing: -0.015em; }
  .lyrics { --lyrics-lit: var(--text); --lyrics-dim: color-mix(in srgb, var(--text) 38%, transparent); --return-up: 12px; --return-ground: var(--sheet); --lyrics-size: 21px; --lyrics-weight: 680; --lyrics-gap: 0.55em; }
  .lyrics :global(.words) { line-height: 1.28; letter-spacing: -0.014em; }
  .lyrics :global(.timed button) { opacity: 0.45; filter: blur(1.5px); } .lyrics :global(.timed .now), .lyrics:hover :global(.timed button), .lyrics:focus-within :global(.timed button) { filter: none; } .lyrics :global(.timed .now) { opacity: 1; }

  footer { position: absolute; z-index: 6; left: calc(50% + var(--nav) / 2); bottom: 16px; translate: -50% 0; width: min(720px, calc(100% - var(--nav) - 40px)); height: 56px; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 18px; padding: 0 18px; border-radius: 99px;
    background: var(--sheet); backdrop-filter: blur(30px) saturate(1.8); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--t-ink, #fff) 12%, transparent), 0 12px 36px #0000004d; }
  footer button { padding: 6px; border-radius: 50%; }
  footer button:not(:disabled):hover { background: var(--hover); }
  footer button:active { scale: 0.93; }
  button:disabled { opacity: 0.35; }
  .transport, .tools { display: flex; align-items: center; gap: 2px; }
  .mode, .tools { color: var(--muted); }
  .mode[aria-pressed='true'], .tools [aria-pressed='true'] { color: var(--accent); }
  .now { position: relative; display: flex; align-items: center; gap: 10px; min-width: 0; height: 100%; }
  .now .cover { flex: none; width: 38px; padding: 0; border-radius: 5px; --art-radius: 5px; }
  .now .cover:disabled { opacity: 1; }
  .names { flex: 1; display: grid; min-width: 0; line-height: 1.32; }
  .name { font-size: 13.5px; font-weight: 560; } .by { font-size: 12.5px; color: var(--muted); }
  .line { position: absolute; left: 0; right: 0; bottom: 0; --slider-height: 2.5px; }
  .line :global(.slider) { height: 12px; display: block; }
  .sample { flex: none; padding: 1px 7px; border-radius: 4px; background: var(--selected); font-size: 11px; font-weight: 600; }
  .volume { display: flex; align-items: center; }
  .amount { width: 0; overflow: hidden; transition: width 200ms; --slider-height: 4px; }
  .volume:hover .amount, .volume:focus-within .amount { width: 84px; padding: 0 6px; }
  .busy { animation: wait 900ms ease-in-out infinite alternate; } @keyframes wait { to { opacity: 0.5; } }

  @media (max-width: 980px) { .shell { --nav: 196px; --gutter: 28px; } .side footer { width: min(720px, calc(100% - var(--nav) - 40px)); } .quality-spot { display: none; } .brand b { font-size: 15.5px; } .brand { gap: 7px; padding-inline: 8px; } footer { gap: 10px; padding: 0 14px; } }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) {
    .shell { --nav: 0px; --gutter: 20px; grid-template-columns: minmax(0, 1fr); }
    nav { display: none; } nav.places { display: flex; position: absolute; z-index: 5; inset: 0 25% 0 0; padding-top: 64px; margin-bottom: 0; padding-bottom: 0; background: var(--sheet); backdrop-filter: blur(40px) saturate(1.6); box-shadow: var(--shadow); }
    .foot { margin-bottom: 0; bottom: 0; padding-bottom: 84px; background: var(--raised); } .over { z-index: 6; padding: 14px; } .books, .over .back { display: grid; } .over .back { left: 56px; } .brand .back { display: none; } .find { margin: 0 0 0 84px; }
    aside { width: 100%; top: 0; padding-top: 60px; }
    footer { width: calc(100% - 20px); bottom: 10px; grid-template-columns: minmax(0, 1fr) auto auto; gap: 6px; padding: 0 12px; }
    .now { order: -1; } .mode, .volume, .more, .sample, .transport [aria-label='Previous'] { display: none; }
  }
  @media (prefers-reduced-motion: reduce) { .shell, nav, .amount { transition: none; } aside, .busy { animation: none; } }
</style>
