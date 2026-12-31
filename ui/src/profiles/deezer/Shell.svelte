<script lang="ts">
  import '@fontsource-variable/archivo/wdth.css';
  import '@fontsource-variable/inter';
  import type { LibrarySection } from '../../../../shared';
  import { app, type Panel } from '../../lib/app.svelte';
  import { clock } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import Dialogs from '../../kit/Dialogs.svelte';
  import Icon, { type IconName } from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Mark from '../../kit/Mark.svelte';
  import Menu from '../../kit/Menu.svelte';
  import QualityPicker from '../../kit/QualityPicker.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import SidePlaylists from '../../kit/SidePlaylists.svelte';
  import Slider from '../../kit/Slider.svelte';
  import PageView from './PageView.svelte';
  import Player from './Player.svelte';
  import Search from './Search.svelte';

  const LIBRARY: Record<LibrarySection, [string, IconName]> = { tracks: ['Favorite songs', 'heart'], playlists: ['Playlists', 'playlist'], albums: ['Albums', 'disc'], artists: ['Artists', 'person'], mixes: ['Mixes', 'radio'], recent: ['Recently played', 'history'], videos: ['Videos', 'film'] };
  const ORDER: LibrarySection[] = ['tracks', 'playlists', 'albums', 'artists', 'mixes', 'recent', 'videos'];
  const places = $derived<{ view: 'home' | 'explore'; label: string; icon: IconName }[]>([{ view: 'home', label: 'Home', icon: 'home' }, ...(app.offers('explore') ? [{ view: 'explore', label: 'Explore', icon: 'explore' } as const] : [])]);
  const kept = $derived(app.offers('library') ? ORDER.filter((s) => app.provider.info.library.includes(s)) : []);
  const p = $derived(app.playback);
  const idle = $derived(!app.current);

  const FOLD = 'taorus.deezer.folded';
  let folded = $state(localStorage.getItem(FOLD) === '1');
  function fold() { folded = !folded; localStorage.setItem(FOLD, folded ? '1' : '0'); }

  /** The same button opens a view and closes it again. */
  function show(panel: Panel) {
    if (app.nowPlaying && app.panel === panel) { app.nowPlaying = false; return; }
    app.panel = panel;
    app.nowPlaying = true;
  }
  const seen = (panel: Panel) => app.nowPlaying && app.panel === panel;
</script>

<div class={['shell', { folded }]}>
  <nav aria-label="Main" data-stage="navigation">
    <div class="brand"><span class="mark" data-stage="brand"><Mark size={24} /><b>TAORUS</b></span><button class="fold" aria-label={folded ? 'Unfold the side bar' : 'Fold the side bar'} title={folded ? 'Unfold the side bar' : 'Fold the side bar'} onclick={fold}><Icon name="fold" size={20} /></button></div>
    <div class="places scroll">
      {#each places as n}
        <button class="place" title={folded ? n.label : undefined} aria-label={n.label} aria-current={app.route.view === n.view ? 'page' : undefined} onclick={() => app.go({ view: n.view })}><Icon name={n.icon} size={20} /><span>{n.label}</span></button>
      {/each}
      {#if kept.length}
        <p class="group">Library</p>
        {#each kept as s}
          <button class="place" title={folded ? LIBRARY[s][0] : undefined} aria-label={LIBRARY[s][0]} aria-current={app.route.view === 'library' && app.route.section === s ? 'page' : undefined} onclick={() => app.go({ view: 'library', section: s })}><Icon name={s === 'tracks' && app.route.view === 'library' && app.route.section === s ? 'heartFull' : LIBRARY[s][1]} size={20} /><span>{LIBRARY[s][0]}</span></button>
        {/each}
      {/if}
      {#if app.offers('playlists') && app.provider.account === 'signedIn'}
        <p class="group">Playlists</p>
        <button class="tile" aria-label="New playlist" onclick={() => (app.dialog = { kind: 'create', item: null })}><span class="new"><Icon name="plus" size={20} /></span><span>New playlist</span></button>
        <div class="own"><SidePlaylists>{#snippet row(i)}<span class="pic"><Artwork item={i} size={120} /></span><span class="clip label">{i.title}</span>{/snippet}</SidePlaylists></div>
      {/if}
    </div>
  </nav>

  <header>
    {#if app.at > 0}<button class="round" aria-label="Back" title="Back" onclick={() => app.step(-1)}><Icon name="back" size={22} /></button>{/if}
    <Search />
    <span class="account">
      {#if app.provider.account === 'signedOut'}<button class="signin" onclick={app.showOfficial}>Sign in</button>{/if}
      <button class="round set" aria-label="Settings" onclick={() => (app.menu = true)}><Icon name="gear" size={22} /></button>
    </span>
  </header>

  <main inert={app.nowPlaying}><PageView /></main>
  {#if app.nowPlaying}<Player />{/if}

  <footer aria-label="Player">
    <div class="track">
      <button class="cover" aria-label={app.nowPlaying ? 'Close the player view' : 'Open the player view'} aria-expanded={app.nowPlaying} onclick={() => (app.nowPlaying ? (app.nowPlaying = false) : show('queue'))}><Artwork item={app.current} size={120} stage={!app.nowPlaying} /></button>
      <div class="names" data-stage="title">
        <span class="clip name">{p.advert ? 'Ad' : (app.current?.title ?? 'Nothing playing')}</span>
        <span class="clip by">{#if p.advert}Your music continues after this{:else if p.error}{p.error}{:else if app.current}<Links item={app.current} />{:else}Choose something to start{/if}</span>
      </div>
      {#if app.current && !p.advert}
        <span class="keep"><SaveButton item={app.current} size={22} /></span>
        {#if app.offers('playlists')}<button class="round more plus" aria-label="Add {app.current.title} to a playlist" title="Add to playlist" onclick={() => (app.dialog = { kind: 'addTo', item: app.current! })}><Icon name="plus" size={22} /></button>{/if}
        <button class="round more" aria-label="More for {app.current.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: app.current! })}><Icon name="more" size={22} /></button>
      {/if}
    </div>
    <div class="middle">
      <div class="transport" data-stage="transport">
        {#if app.offers('shuffle')}<button class="mode" aria-label="Shuffle" aria-pressed={!!p.shuffle} disabled={idle} onclick={app.shuffle}><Icon name="shuffle" size={20} /></button>{/if}
        <button aria-label="Previous" disabled={idle} onclick={app.previous}><Icon name="previous" size={20} /></button>
        <button class={['play', { busy: app.busy }]} aria-label={app.playing ? 'Pause' : 'Play'} disabled={idle} onclick={() => app.toggle()}><Icon name={app.playing ? 'pause' : 'play'} size={20} /></button>
        <button aria-label="Next" disabled={idle} onclick={app.next}><Icon name="next" size={20} /></button>
        {#if app.offers('repeat')}<button class="mode" aria-label="Repeat: {p.repeat ?? 'off'}" aria-pressed={!!p.repeat && p.repeat !== 'off'} disabled={idle} onclick={() => app.repeat()}><Icon name={p.repeat === 'one' ? 'repeatOne' : 'repeat'} size={20} /></button>{/if}
      </div>
      <div class="line" data-stage="progress">
        <span class="time">{clock(app.position) || '0:00'}</span>
        <Slider label="Position" value={app.position} max={p.duration || 1} text="{clock(app.position)} of {clock(p.duration)}" disabled={idle || p.advert || !app.offers('seek')} onchange={(v) => app.seek(v)} />
        <span class="time">{clock(p.duration) || '0:00'}</span>
      </div>
    </div>
    <div class="side">
      {#if p.preview}<span class="sample" title="This account gets 30-second samples">Preview</span>{/if}
      {#if app.offers('lyrics')}<button class="round words" aria-label="Lyrics" aria-pressed={seen('lyrics')} disabled={idle} onclick={() => show('lyrics')}><Icon name="microphone" size={22} /></button>{/if}
      <button class="round" aria-label="Queue" aria-pressed={seen('queue')} onclick={() => show('queue')}><Icon name="stack" size={22} /></button>
      <span class="loud"><button class="round" aria-label={p.volume > 0 ? 'Mute' : 'Unmute'} onclick={app.mute}><Icon name={p.volume > 0 ? 'volume' : 'mute'} size={22} /></button><span class="volume"><Slider label="Volume" value={p.volume} max={1} live text="{Math.round(p.volume * 100)}%" onchange={(v) => app.setVolume(v)} /></span></span>
      <span class="quality-spot"><QualityPicker icon /></span>
    </div>
  </footer>
  <Menu />
  <Dialogs />
</div>

<style>
  .shell {
    --text: var(--t-ink, #121015); --muted: var(--t-soft, #65606d); --accent: var(--t-accent, #7f2bd6); --action: var(--t-fill, #963ff6); --deep: var(--t-accent, #7f2bd6); --pale: var(--t1, #f4f2f7); --rule: var(--t6, #c7c5ca); --on-action: var(--t-on, #fff); --hover: color-mix(in srgb, var(--t-ink, #121015) 6%, transparent); --selected: color-mix(in srgb, var(--t-ink, #121015) 10%, transparent); --picked: var(--t0, #fff); --raised: var(--t-raised, #fff); --line: var(--t5, #d3d0d7); --field: var(--t4, #e1dfe5);
    --focus: var(--t-accent, #7f2bd6); --shadow: var(--t-shadow, 0 10px 34px #2a174a33); --art-empty: var(--field); --slider-fill: var(--action); --slider-rest: var(--t6, #d5d0dc);
    --art-radius: 8px; --button-radius: 12px; --row-radius: 10px; --menu-radius: 24px; --menu-ground: var(--t-raised, #f4f2f7); --menu-pad: 10px; --menu-rule: transparent; --menu-gap: 0px; --dialog-radius: 20px; --gutter: 40px;
    --tools: var(--t-soft, #4d4855); --tools-on: var(--t-ink, #121015); --tools-hover: color-mix(in srgb, var(--t-ink, #121015) 8%, transparent);
    color-scheme: light; position: relative; height: 100%; display: grid; grid-template: 'nav head' 76px 'nav main' minmax(0, 1fr) 'foot foot' 80px / 238px minmax(0, 1fr);
    background: var(--t0, #fff); color: var(--text); font: 500 15px/1.4 'Inter Variable', sans-serif;
  }
  .folded { grid-template-columns: 68px minmax(0, 1fr); }

  nav { grid-area: nav; min-height: 0; display: flex; flex-direction: column; background: var(--pale); }
  .brand { flex: none; display: flex; align-items: center; justify-content: space-between; height: 56px; padding: 0 10px 0 16px; }
  .mark { display: flex; align-items: center; gap: 8px; }
  .mark :global(svg) { color: var(--accent); }
  .mark b { font: 900 19px/1 'Archivo Variable', sans-serif; font-variation-settings: 'wdth' 112; letter-spacing: -0.02em; }
  .fold { padding: 8px; border-radius: 10px; color: var(--muted); }
  .fold:hover, .round:not(:disabled):hover, .transport button:not(.play):not(:disabled):hover { background: var(--hover); }
  .places { flex: 1; min-height: 0; padding: 0 8px 16px; }
  .place { display: flex; align-items: center; gap: 12px; width: 100%; height: 42px; padding: 0 10px; border-radius: 12px; font-weight: 600; }
  .place :global(svg) { color: var(--muted); }
  .place:hover, .tile:hover { background: var(--hover); }
  .place[aria-current] { background: var(--field); }
  .place[aria-current] :global(svg) { color: var(--accent); }
  .group { margin: 20px 4px 8px; color: var(--muted); font-size: 13px; }
  .tile { display: flex; align-items: center; gap: 10px; width: 100%; padding: 6px 4px; border-radius: 12px; font-weight: 600; }
  .new, .pic { flex: none; width: 44px; }
  .new { height: 44px; display: grid; place-items: center; border-radius: 8px; background: var(--field); }
  .own :global(button) { gap: 10px; padding: 6px 4px; border-radius: 12px; }
  .label { font-weight: 600; font-size: 14px; }
  .folded .mark, .folded .place span, .folded .group, .folded .tile > span:last-child, .folded .label { display: none; }
  .folded .brand { justify-content: center; padding: 0; }
  .folded .fold { rotate: 180deg; }
  .folded .place { justify-content: center; }
  .folded .places { scrollbar-width: none; }
  .folded .tile { justify-content: center; margin-top: 24px; }
  .folded .own :global(button) { justify-content: center; }

  header { grid-area: head; position: relative; z-index: 3; display: flex; align-items: center; gap: 8px; padding: 0 20px 0 16px; border-bottom: 1px solid var(--line); background: var(--t0, #fff); }
  .account { margin-left: auto; display: flex; align-items: center; gap: 10px; }
  .signin { white-space: nowrap; padding: 10px 18px; border-radius: 12px; background: var(--action); color: var(--on-action); font-weight: 650; font-size: 14px; }
  .signin:hover { background: var(--deep); }
  .set { background: var(--t3, #ece9f0); }
  .round { padding: 9px; border-radius: 50%; }
  /* The player covers this. Once it is there, the page below need not stay on the graphics card. It is back at once when the player goes. */
  main[inert] { visibility: hidden; transition: visibility 0s 700ms; }
  main { grid-area: main; position: relative; min-width: 0; min-height: 0; }

  footer { grid-area: foot; position: relative; z-index: 6; display: grid; grid-template-columns: minmax(0, 1fr) minmax(280px, 400px) minmax(0, 1fr); align-items: center; gap: 24px; padding: 0 20px; background: var(--pale); border-top: 1px solid var(--line); }
  .track { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .cover { width: 48px; flex: none; }
  .names { display: grid; min-width: 0; margin-right: 6px; }
  .name { font-weight: 650; }
  .by { font-size: 13px; }
  .middle { display: grid; gap: 1px; }
  .transport { display: flex; justify-content: center; align-items: center; gap: 8px; }
  .transport button { padding: 8px; border-radius: 50%; }
  .transport .play { padding: 7px; background: var(--action); color: var(--on-action); margin: 0 4px; }
  .transport .play:not(:disabled):hover { background: var(--deep); }
  .mode[aria-pressed='true'], .round[aria-pressed='true'] { color: var(--accent); }
  button:disabled { opacity: 0.35; }
  .line { display: flex; align-items: center; gap: 12px; font-size: 13px; --slider-height: 2px; }
  .line:hover { --slider-height: 4px; }
  .line :global(.slider) { height: 18px; }
  .side { display: flex; justify-content: flex-end; align-items: center; gap: 4px; }
  .side :global(.quality) { margin: 0; }
  .sample { border: 1px solid var(--t6, #b7b0c1); border-radius: 99px; padding: 4px 11px; font-size: 13px; font-weight: 620; margin-right: 6px; }
  .loud { display: flex; align-items: center; }
  .loud .volume { width: 0; overflow: hidden; opacity: 0; transition: width 180ms, opacity 140ms; }
  .loud:hover .volume, .loud:focus-within .volume { width: 84px; opacity: 1; margin: 0 8px 0 4px; overflow: visible; }
  .busy { animation: wait 900ms ease-in-out infinite alternate; }
  @keyframes wait { to { opacity: 0.55; } }

  @media (max-width: 1080px) { .shell:not(.folded) { grid-template-columns: 200px minmax(0, 1fr); --gutter: 28px; } footer { gap: 14px; } .plus { display: none; } }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) {
    .shell, .shell:not(.folded), .shell.folded { --gutter: 18px; grid-template: 'head' 64px 'main' minmax(0, 1fr) 'foot' 72px 'nav' 58px / minmax(0, 1fr); }
    header { padding: 0 12px; }
    nav { z-index: 6; border-top: 1px solid var(--line); }
    .brand, .group, .tile, .own { display: none; }
    .places { display: flex; justify-content: safe space-around; padding: 4px; overflow-x: auto; scrollbar-width: none; }
    .place, .folded .place { flex-direction: column; justify-content: center; gap: 2px; flex: none; width: auto; min-width: 68px; height: 50px; padding: 0 8px; font-size: 12px; }
    .place span, .folded .place span { display: block; white-space: nowrap; }
    .place[aria-current] { background: none; color: var(--accent); }
    footer { grid-template-columns: minmax(0, 1fr) auto auto; gap: 2px; padding: 0 10px; }
    .line, .loud, .mode, .keep, .more, .sample, .quality-spot, .transport [aria-label='Previous'] { display: none; }
    .transport { gap: 0; }
  }
  @media (prefers-reduced-motion: reduce) { .busy { animation: none; } }
</style>
