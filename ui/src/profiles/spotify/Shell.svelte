<script lang="ts">
  import { setContext, tick } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { app, type Panel } from '../../lib/app.svelte';
  import { controls } from '../../lib/controls';
  import { clock } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import Dialogs from '../../kit/Dialogs.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Mark from '../../kit/Mark.svelte';
  import Menu from '../../kit/Menu.svelte';
  import QualityPicker from '../../kit/QualityPicker.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Slider from '../../kit/Slider.svelte';
  import Aside from './Aside.svelte';
  import Library from './Library.svelte';
  import PageView from './PageView.svelte';
  import Player from './Player.svelte';
  import Search from './Search.svelte';
  // Dark panels standing on black with a gap between them: library, page, and what plays.
  setContext('keep', ['add', 'added']);

  const FOLD = 'taorus.spotify.folded', SIDE = 'taorus.spotify.side';
  let thin = $state(localStorage.getItem(FOLD) === '1');
  type Side = 'song' | 'queue' | '';
  /** On a narrow window the side panel lies over the page, so it only opens when asked for. */
  const narrow = new MediaQuery('(max-aspect-ratio: 1/1), (max-width: 760px)');
  let kept = $state<Side>((localStorage.getItem(SIDE) ?? 'song') as Side), over = $state<Side>(''), shelf = $state(false);
  const side = $derived(narrow.current ? over : kept);
  function turn(to: Side) {
    // The large player lies over this panel, so it makes room for it.
    const next = side === to && !app.nowPlaying ? '' : to;
    if (app.nowPlaying) { app.nowPlaying = false; if (narrow.current) return void tick().then(() => (over = to)); }
    if (narrow.current) over = next; else localStorage.setItem(SIDE, (kept = next));
  }
  /** There is no room for a full library beside an open side panel on a small window. */
  const tight = new MediaQuery('(max-width: 980px)');
  const folded = $derived(!narrow.current && (thin || (tight.current && !!side)));
  function fold() {
    const open = folded;
    if (open && tight.current && side) turn(side);
    localStorage.setItem(FOLD, (thin = !open) ? '1' : '0');
  }
  $effect(() => { void app.route; void app.nowPlaying; over = ''; shelf = false; });

  const p = $derived(app.playback);
  const c = controls(app), idle = $derived(c.idle());
  const words = $derived(app.nowPlaying && app.panel === 'lyrics');
  /** The same button opens a view and closes it again. */
  function show(panel: Panel) {
    if (app.nowPlaying && app.panel === panel) { app.nowPlaying = false; return; }
    app.panel = panel;
    app.nowPlaying = true;
  }
  const large = () => (app.nowPlaying && !words ? (app.nowPlaying = false) : ((app.panel = 'queue'), (app.nowPlaying = true)));
</script>

<div class={['shell', { folded, open: !!side, full: app.nowPlaying && !words }]}>
  <header>
    <span class="mark" data-stage="brand"><Mark size={30} /></span>
    <div class="centre">
      <button class={['home', { here: app.route.view === 'home' && !app.nowPlaying }]} aria-label="Home" title="Home" aria-current={app.route.view === 'home' ? 'page' : undefined} onclick={() => app.go({ view: 'home' })}><Icon name="home" size={26} /></button>
      <button class={['home books', { here: shelf }]} aria-label="Your Library" aria-expanded={shelf} onclick={() => { shelf = !shelf; over = ''; }}><Icon name="library" size={24} /></button>
      <Search />
    </div>
    <span class="account">
      {#if app.at > 0}<button class="plain" aria-label="Back" title="Back" onclick={() => app.step(-1)}><Icon name="back" size={22} /></button>{/if}
      {#if app.provider.account === 'signedOut'}<button class="signin" onclick={app.showOfficial}>Sign in</button>{/if}
      <button class="gear" aria-label="Settings" title="Settings" onclick={() => (app.menu = true)}><Icon name="gear" size={22} /></button>
    </span>
  </header>

  <div class={['library', { shelf }]} inert={app.nowPlaying && !words}><Library {folded} onfold={() => (narrow.current ? (shelf = false) : fold())} /></div>
  <main inert={app.nowPlaying}><PageView /></main>
  <div class="beside" inert={app.nowPlaying && !words}><Aside side={side} onturn={turn} /></div>
  {#if app.nowPlaying}<Player {words} />{/if}

  <footer aria-label="Player">
    <div class="track">
      <button class="cover" aria-label={app.nowPlaying ? 'Close the large player' : 'Open the large player'} aria-expanded={app.nowPlaying} onclick={large}><Artwork item={app.current} size={120} stage={!app.nowPlaying && side !== 'song'} /></button>
      <div class="names" data-stage="title">
        <span class="clip name">{p.advert ? 'Ad' : (app.current?.title ?? 'Nothing playing')}</span>
        <span class="clip by">{#if p.advert}Your music continues after this{:else if p.error}{p.error}{:else if app.current}<Links item={app.current} />{:else}Choose something to start{/if}</span>
      </div>
      {#if app.current && !p.advert}<span class="keep"><SaveButton item={app.current} size={22} /></span>{/if}
    </div>
    <div class="middle">
      <div class="transport" data-stage="transport">
        {#if c.shuffle()}<button class="mode" {...c.shuffle()}><Icon name="shuffle" size={22} /></button>{/if}
        <button {...c.previous()}><Icon name="previous" size={22} /></button>
        <button class={['play', { busy: app.busy }]} {...c.play()}><Icon name={c.playIcon()} size={20} /></button>
        <button {...c.next()}><Icon name="next" size={22} /></button>
        {#if c.repeat()}<button class="mode" {...c.repeat()}><Icon name={c.repeatIcon()} size={22} /></button>{/if}
      </div>
      <div class="line" data-stage="progress">
        <span class="time">{clock(app.position) || '0:00'}</span>
        <Slider {...c.position()} />
        <span class="time">{clock(p.duration) || '0:00'}</span>
      </div>
    </div>
    <div class="side">
      {#if p.preview}<span class="sample" title="This account gets short samples">Preview</span>{/if}
      <span class="quality-spot"><QualityPicker icon /></span>
      {#if app.offers('lyrics')}<button class="tool" aria-label="Lyrics" title="Lyrics" aria-pressed={words} disabled={idle} onclick={() => show('lyrics')}><Icon name="microphone" size={20} /></button>{/if}
      <button class="tool now" aria-label="Now playing" title="Now playing" aria-pressed={side === 'song'} onclick={() => turn('song')}><Icon name="playlist" size={20} /></button>
      <button class="tool" aria-label="Queue" title="Queue" aria-pressed={side === 'queue'} onclick={() => turn('queue')}><Icon name="stack" size={20} /></button>
      <button class="tool loud" {...c.mute()}><Icon name={c.muteIcon()} size={20} /></button>
      <span class="volume"><Slider {...c.volume()} /></span>
      <button class="tool big" aria-label="Large player" title="Large player" aria-pressed={app.nowPlaying && !words} disabled={idle} onclick={large}><Icon name="expand" size={20} /></button>
    </div>
  </footer>
  <Menu />
  <Dialogs />
</div>

<style>
  .shell {
    --ground: var(--t-under, #000); --panel: var(--t0, #121212); --raised: var(--t2, #242424); --lifted: var(--t4, #323232); --text: var(--t-ink, #fff); --on-text: var(--t0, #000); --muted: var(--t-soft, #b3b3b3); --accent: var(--t-accent, #3fd46f); --action: var(--t-fill, #3fd46f); --deep: color-mix(in srgb, var(--t-fill, #2b7d49), #000 var(--t-deepen, 0%)); --on-action: var(--t-on, #000); --tools: var(--t-soft, #dcdad6); --tools-on: var(--t-ink, #fff);
    --hover: color-mix(in srgb, var(--t-ink, #fff) 10%, transparent); --selected: color-mix(in srgb, var(--t-ink, #fff) 14%, transparent); --picked: color-mix(in srgb, var(--t-ink, #fff) 22%, transparent); --line: color-mix(in srgb, var(--t-ink, #fff) 10%, transparent); --field: color-mix(in srgb, var(--t-ink, #fff) 8%, transparent); --focus: var(--t-ink, #fff); --shadow: var(--t-shadow, 0 16px 24px #00000080); --art-empty: var(--t2, #282828); --slider-fill: var(--text); --slider-rest: color-mix(in srgb, var(--t-ink, #fff) 30%, transparent);
    --art-radius: 6px; --button-radius: 99px; --row-radius: 4px; --menu-radius: 6px; --menu-ground: var(--t2, #282828); --menu-pad: 4px; --menu-rule: color-mix(in srgb, var(--t-ink, #fff) 10%, transparent); --menu-gap: 4px; --dialog-radius: 8px; --gutter: 24px;
    position: relative; height: 100%; display: grid; gap: 8px; grid-template: 'head head head' 56px 'library main beside' minmax(0, 1fr) 'foot foot foot' 80px / 300px minmax(0, 1fr) 24px; padding: 0 8px;
    background: var(--ground); color: var(--text); font: 480 15.5px/1.45 'Figtree Variable', sans-serif;
  }
  .open { grid-template-columns: 300px minmax(0, 1fr) 312px; }
  .folded { grid-template-columns: 72px minmax(0, 1fr) 24px; }
  .folded.open { grid-template-columns: 72px minmax(0, 1fr) 312px; }

  header { grid-area: head; position: relative; z-index: 7; display: grid; grid-template-columns: minmax(48px, 1fr) minmax(0, 560px) minmax(0, 1fr); align-items: end; gap: 16px; }
  .mark { padding: 0 0 8px 12px; color: var(--text); }
  .centre { display: flex; gap: 8px; min-width: 0; }
  .centre :global(form) { flex: 1; }
  .home { flex: none; display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--raised); color: var(--muted); }
  .home:hover { background: var(--lifted); color: var(--text); scale: 1.03; }
  .books { display: none; }
  .here { color: var(--text); }
  .here :global(path) { fill: currentColor; }
  .account { display: flex; justify-content: flex-end; align-items: center; gap: 10px; height: 48px; }
  .plain { padding: 8px; color: var(--muted); border-radius: 50%; }
  .plain:hover { color: var(--text); }
  .signin { white-space: nowrap; padding: 8px 20px; border-radius: 99px; background: var(--text); color: var(--on-text); font-weight: 750; font-size: 14px; }
  .signin:hover { scale: 1.03; }
  .gear { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--raised); color: var(--muted); }
  .gear:hover { color: var(--text); background: var(--lifted); }

  .library { grid-area: library; display: grid; min-width: 0; min-height: 0; }
  /* The player covers this. Once it is there, the page below need not stay on the graphics card. It is back at once when the player goes. */
  main[inert] { visibility: hidden; transition: visibility 0s 700ms; }
  main { grid-area: main; position: relative; min-width: 0; min-height: 0; border-radius: 8px; background: var(--panel); overflow: hidden; }
  .beside { grid-area: beside; display: grid; min-width: 0; min-height: 0; }

  footer { grid-area: foot; position: relative; z-index: 6; display: grid; grid-template-columns: minmax(0, 1fr) minmax(280px, 40%) minmax(0, 1fr); align-items: center; gap: 16px; padding: 0 0 8px 4px; }
  .track { display: flex; align-items: center; gap: 14px; min-width: 0; }
  .cover { width: 56px; flex: none; }
  .names { display: grid; min-width: 0; }
  .name { font-size: 14px; }
  .by { font-size: 12.5px; color: var(--muted); }
  .keep { color: var(--muted); }
  .middle { display: grid; gap: 5px; }
  .transport { display: flex; justify-content: center; align-items: center; gap: 12px; color: var(--muted); }
  .transport button { position: relative; padding: 5px; }
  .transport button:not(:disabled):hover { color: var(--text); }
  .transport .play.play { padding: 7px; margin: 0 6px; border-radius: 50%; background: var(--text); color: var(--on-text); }
  .play:not(:disabled):hover { scale: 1.05; }
  .mode[aria-pressed='true'], .mode[aria-pressed='true'].mode:hover, .tool[aria-pressed='true'], .tool[aria-pressed='true'].tool:hover { color: var(--accent); }
  .mode[aria-pressed='true']::after, .tool[aria-pressed='true']::after { content: ''; position: absolute; left: calc(50% - 2px); bottom: -1px; width: 4px; height: 4px; border-radius: 50%; background: currentColor; }
  button:disabled { opacity: 0.35; }
  .line { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--muted); --slider-height: 4px; }
  .line .time { min-width: 36px; } .line .time:first-child { text-align: right; }
  .line :global(.slider) { height: 14px; }
  .line:hover, .volume:hover { --slider-fill: var(--accent); }
  .side { display: flex; justify-content: flex-end; align-items: center; gap: 2px; min-width: 0; }
  .tool { position: relative; padding: 7px; color: var(--muted); flex: none; }
  .tool:not(:disabled):hover { color: var(--text); }
  .volume { width: 94px; --slider-height: 4px; }
  .quality-spot { color: var(--muted); }
  .sample { border: 1px solid var(--muted); border-radius: 99px; padding: 3px 10px; font-size: 12.5px; margin-right: 6px; }
  .busy { animation: wait 900ms ease-in-out infinite alternate; }
  @keyframes wait { to { opacity: 0.55; } }

  @media (max-width: 1180px) { .open { grid-template-columns: 260px minmax(0, 1fr) 270px; } .folded.open { grid-template-columns: 72px minmax(0, 1fr) 270px; } .volume { width: 72px; } }
  @media (max-width: 980px) { .shell { grid-template-columns: 240px minmax(0, 1fr) 24px; } .shell.folded { grid-template-columns: 72px minmax(0, 1fr) 24px; } .shell.open { grid-template-columns: 72px minmax(0, 1fr) 260px; } header { grid-template-columns: 48px minmax(0, 1fr) auto; } }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) {
    .shell, .shell.open, .shell.folded { --gutter: 16px; gap: 6px; padding: 0 6px; grid-template: 'head' 60px 'main' minmax(0, 1fr) 'foot' 70px / minmax(0, 1fr); }
    header { grid-template-columns: minmax(0, 1fr) auto; } .mark, .now { display: none; }
    .books { display: grid; } .library, .beside { display: none; }
    .library.shelf, .open .beside { position: absolute; z-index: 5; inset: 66px 6px 76px; display: grid; }
    footer { grid-template-columns: minmax(0, 1fr) auto auto; gap: 4px; padding: 0 4px 6px; }
    .cover { width: 46px; }
    .line, .volume, .loud, .mode, .keep, .sample, .quality-spot, .transport [aria-label='Previous'], .big { display: none; }
    .transport { gap: 0; }
  }
  @media (prefers-reduced-motion: reduce) { .busy { animation: none; } }
</style>
