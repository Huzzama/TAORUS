<script lang="ts">
  import { tick } from 'svelte';
  import { app } from '../../lib/app.svelte';
  import { clock } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon, { type IconName } from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Mark from '../../kit/Mark.svelte';
  import Slider from '../../kit/Slider.svelte';
  import NowPlaying from './NowPlaying.svelte';
  import Dialogs from '../../kit/Dialogs.svelte';
  import Menu from '../../kit/Menu.svelte';
  import QualityPicker from '../../kit/QualityPicker.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import SidePlaylists from '../../kit/SidePlaylists.svelte';
  import { SearchBox } from '../../lib/searchbox.svelte';
  import { sized } from '../../lib/format';
  import PageView from './PageView.svelte';
  import Search from './Search.svelte';
  import Wash from '../../kit/Wash.svelte';

  const box = new SearchBox(260);

  const places = $derived<{ view: 'home' | 'explore' | 'library'; label: string; icon: IconName }[]>([
    { view: 'home', label: 'Home', icon: 'home' },
    ...(app.offers('explore') ? [{ view: 'explore', label: 'Explore', icon: 'explore' } as const] : []),
    { view: 'library', label: 'Collection', icon: 'library' },
  ]);
  const p = $derived(app.playback);
  const idle = $derived(!app.current);
  const go = (view: 'home' | 'explore' | 'library') => app.go(view === 'library' ? { view, section: 'playlists' } : { view });
</script>

<div class="shell">
  <nav aria-label="Main" data-stage="navigation">
    <span class="brand" data-stage="brand"><Mark size={26} /><span>TAORUS</span></span>
    {#each places as n}
      <button class="place" aria-current={!app.nowPlaying && app.route.view === n.view ? 'page' : undefined} onclick={() => go(n.view)}><Icon name={n.icon} size={22} /><span>{n.label}</span></button>
    {/each}
    <button class="place searchtab" aria-current={app.route.view === 'search' ? 'page' : undefined} onclick={() => { app.nowPlaying = false; void tick().then(() => box.field?.focus()); }}><Icon name="search" size={22} /><span>Search</span></button>
    {#if app.provider.account === 'signedIn'}
      <div class="shelfhead"><span>All playlists</span><button aria-label="New playlist" title="New playlist" onclick={() => (app.dialog = { kind: 'create', item: null })}><Icon name="plus" size={18} /></button></div>
      <div class="lists scroll">
        <SidePlaylists>{#snippet row(i)}<span class="mini"><Artwork item={i} size={80} /></span><span class="names"><span class="clip name">{i.title}</span><span class="clip by">{i.subtitle}</span></span>{/snippet}</SidePlaylists>
      </div>
    {/if}
    <button class="place portrait" onclick={() => (app.menu = true)}><Icon name="gear" size={22} /><span>Settings</span></button>
  </nav>

  <section class={['main', { covered: app.nowPlaying }]}>
    <header>
      <div class="steps">
        <button aria-label="Back" disabled={app.at === 0} onclick={() => app.step(-1)}><Icon name="back" size={20} /></button>
        <button aria-label="Forward" disabled={app.at >= app.history.length - 1} onclick={() => app.step(1)}><Icon name="forward" size={20} /></button>
      </div>
      <Search {box} />
      {#if app.provider.account === 'signedOut'}<button class="signin" onclick={app.showOfficial}>Log in</button>{/if}
      <button class="gear" aria-label="Settings" onclick={() => (app.menu = true)}><Icon name="gear" size={20} /></button>
    </header>
    <PageView />
  </section>

  {#if app.nowPlaying}<NowPlaying />{/if}

  <footer aria-label="Player">
    {#if app.current?.artwork}<div class="glow"><Wash src={sized(app.current.artwork, 320)} blur={52} tone="saturate(1.1)" /></div>{/if}
    <div class="track">
      <button class="cover" aria-label={app.nowPlaying ? 'Close now playing' : 'Open now playing'} aria-expanded={app.nowPlaying} onclick={() => (app.nowPlaying = !app.nowPlaying)}>
        <Artwork item={app.current} size={160} stage={!app.nowPlaying} />
      </button>
      <div class="names" data-stage="title">
        <span class="clip name">{p.advert ? 'Ad' : (app.current?.title ?? 'Nothing playing')}</span>
        <span class="clip by">{#if p.advert}Your music continues after this{:else if p.error}{p.error}{:else if app.current}<Links item={app.current} />{:else}Choose something to start{/if}</span>
      </div>
      {#if app.current && !p.advert}
        <SaveButton item={app.current} size={22} />
        <button class="dots" aria-label="More for {app.current.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: app.current! })}><Icon name="more" size={22} /></button>
      {/if}
    </div>
    <div class="middle">
      <div class="transport" data-stage="transport">
        {#if app.offers('shuffle')}<button class="mode" aria-label="Shuffle" aria-pressed={!!p.shuffle} disabled={idle} onclick={app.shuffle}><Icon name="shuffle" size={20} /></button>{/if}
        <button aria-label="Previous" disabled={idle} onclick={app.previous}><Icon name="previous" /></button>
        <button class={['play', { busy: app.busy }]} aria-label={app.playing ? 'Pause' : 'Play'} disabled={idle} onclick={() => app.toggle()}><Icon name={app.playing ? 'pause' : 'play'} size={26} /></button>
        <button aria-label="Next" disabled={idle} onclick={app.next}><Icon name="next" /></button>
        {#if app.offers('repeat')}<button class="mode" aria-label="Repeat: {p.repeat ?? 'off'}" aria-pressed={!!p.repeat && p.repeat !== 'off'} disabled={idle} onclick={() => app.repeat()}><Icon name={p.repeat === 'one' ? 'repeatOne' : 'repeat'} size={20} /></button>{/if}
      </div>
      <div class="progress" data-stage="progress">
        <span class="time">{clock(app.position) || '0:00'}</span>
        <Slider label="Position" value={app.position} max={p.duration || 1} text="{clock(app.position)} of {clock(p.duration)}" disabled={idle || p.advert || !app.offers('seek')} onchange={(v) => app.seek(v)} />
        <span class="time">{clock(p.duration) || '0:00'}</span>
      </div>
    </div>
    <div class="side">
      {#if p.preview}<span class="preview" title="TIDAL plays 30-second samples when an account has no active subscription">Preview</span>{:else}<QualityPicker />{/if}
      <button aria-label="Queue" aria-pressed={app.nowPlaying && app.panel === 'queue'} onclick={() => { const open = app.nowPlaying && app.panel === 'queue'; app.panel = 'queue'; app.nowPlaying = !open; }}><Icon name="queue" size={22} /></button>
      <button aria-label={p.volume > 0 ? 'Mute' : 'Unmute'} onclick={app.mute}><Icon name={p.volume > 0 ? 'volume' : 'mute'} size={22} /></button>
      <span class="volume"><Slider label="Volume" value={p.volume} max={1} live text="{Math.round(p.volume * 100)}%" onchange={(v) => app.setVolume(v)} /></span>
    </div>
  </footer>
  <Menu />
  <Dialogs />
</div>

<style>
  .shell {
    --muted: var(--t-soft, #a3a3a0); --hover: color-mix(in srgb, var(--t-ink, #fff) 7%, transparent); --selected: color-mix(in srgb, var(--t-ink, #fff) 12%, transparent); --action: var(--t-ink, #f5f4f0); --on-action: var(--t0, #0b0b0b); --accent: var(--t-accent, #e3a869); --tools: var(--t-soft, #dcdad6); --tools-on: var(--t-ink, #fff); --shadow: var(--t-shadow, 0 12px 32px #000000a6); --raised: var(--t3, #232322); --text: var(--t-ink, #f5f4f0);
    --art-radius: 2px; --button-radius: 10px; --row-radius: 6px; --slider-height: 3px; --gutter: 40px; --state-top: 112px; --lyrics-size: 26px;
    height: 100%; display: grid; grid-template: 'nav main' minmax(0, 1fr) 'foot foot' auto / 248px minmax(0, 1fr);
    background: var(--t0, #050505); color: var(--t-ink, #f5f4f0); font: 500 15px/1.35 'Hanken Grotesk Variable', sans-serif;
  }
  nav { grid-area: nav; min-height: 0; display: flex; flex-direction: column; gap: 2px; padding: 20px 12px 0; border-right: 1px solid var(--t2, #1f1f1e); }
  .brand { display: flex; align-items: center; gap: 10px; padding: 0 12px 24px; font-weight: 750; font-size: 16px; letter-spacing: 0.03em; }
  .place { display: flex; align-items: center; gap: 14px; padding: 10px 12px; border-radius: 10px; color: var(--muted); font-weight: 600; }
  .place:hover { color: var(--t-ink, #fff); }
  .place[aria-current] { color: var(--t-ink, #fff); background: var(--selected); }
  .searchtab, .portrait { display: none; }
  .shelfhead { display: flex; align-items: center; justify-content: space-between; margin: 26px 0 6px; padding: 0 6px 0 12px; color: var(--muted); font-weight: 600; font-size: 14px; }
  .shelfhead button { padding: 6px; border-radius: 50%; }
  .shelfhead button:hover { background: var(--hover); color: var(--t-ink, #fff); }
  .lists { flex: 1; min-height: 0; margin: 0 -6px 0 0; }
  .lists .mini { width: 38px; flex: none; }
  .lists .name { font-size: 14px; }
  .lists .by { font-size: 13px; }

  /* The player covers this. Once it is there, the page below need not stay on the graphics card. It is back at once when the player goes. */
  .main.covered { visibility: hidden; transition: visibility 0s 700ms; }
  .main { grid-area: main; position: relative; min-width: 0; display: grid; grid-template-rows: minmax(0, 1fr); }
  header { position: absolute; z-index: 3; inset: 0 14px auto 0; display: flex; align-items: center; gap: 12px; padding: 14px 26px 14px 40px; pointer-events: none; }
  header > :global(*) { pointer-events: auto; }
  .steps { display: flex; background: color-mix(in srgb, var(--t3, #232322) 95%, transparent); border-radius: 99px; margin-right: auto; }
  .steps button { padding: 10px 12px; border-radius: 99px; }
  .steps button:disabled { opacity: 0.35; }
  .gear { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: color-mix(in srgb, var(--t3, #232322) 95%, transparent); }
  .gear:hover { background: var(--t4, #333331); }
  .signin { white-space: nowrap; height: 40px; padding: 0 18px; border-radius: 99px; background: var(--action); color: var(--on-action); font-weight: 650; }

  .glow :global(.wash) { width: 100%; height: 100%; object-fit: cover; }
  .glow { position: absolute; z-index: -1; inset: -80% -10%; width: 120%; height: 260%; opacity: 0.16; pointer-events: none; }
  .preview { margin-right: 8px; padding: 10px 22px; border-radius: 99px; background: color-mix(in srgb, var(--t1, #0b0b0b) 80%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--t-ink, #fff) 12%, transparent); font-weight: 650; font-size: 14px; }
  footer { grid-area: foot; position: relative; isolation: isolate; overflow: clip; overflow-clip-margin: 0px; z-index: 6; display: grid; grid-template-columns: minmax(0, 1fr) minmax(320px, 1.3fr) minmax(0, 1fr); gap: 24px; align-items: center; padding: 12px 20px; background: var(--t1, #121211); border-top: 1px solid var(--t3, #242423); }
  .track { display: flex; align-items: center; gap: 14px; min-width: 0; }
  .cover { width: 60px; flex: none; }
  .names { display: grid; min-width: 0; gap: 2px; }
  .name { font-weight: 650; }
  .by { color: var(--muted); font-size: 14px; }
  .transport { display: flex; justify-content: center; align-items: center; gap: 10px; }
  .transport button, .side button { padding: 8px; border-radius: 10px; }
  .transport button:not(:disabled):hover, .side button:hover { background: var(--hover); }
  .transport button:disabled { opacity: 0.35; }
  .mode { color: var(--muted); }
  [aria-pressed='true'] { color: var(--accent); }
  .busy { animation: breathe 1.1s ease-in-out infinite alternate; }
  @keyframes breathe { to { opacity: 0.4; } }
  .progress { display: flex; align-items: center; gap: 12px; color: var(--muted); font-size: 12px; --slider-fill: var(--t-ink, #f5f4f0); }
  .side { display: flex; justify-content: flex-end; align-items: center; gap: 6px; }
  .volume { width: 104px; }
  .dots { padding: 8px; border-radius: 10px; color: var(--muted); }
  .dots:hover { background: var(--hover); }

  /* Portrait is its own arrangement: thumb-height tabs under a compact player. */
  @media (max-aspect-ratio: 1/1), (max-width: 760px) {
    .shell { --gutter: 20px; --lyrics-size: 22px; grid-template: 'main' minmax(0, 1fr) 'foot' auto 'nav' auto / minmax(0, 1fr); }
    nav { flex-direction: row; justify-content: space-around; padding: 6px 8px 10px; border: 0; background: var(--t1, #121211); z-index: 7; }
    .brand, .shelfhead, .lists, .gear { display: none; }
    .place { flex-direction: column; gap: 3px; font-size: 12px; padding: 6px 12px; min-width: 64px; }
    .place[aria-current] { background: none; }
    .searchtab, .portrait { display: flex; }
    header { padding: 12px 6px 12px 20px; }
    .steps { margin: 0; }
    footer { grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; padding: 10px 14px 2px; }
    .cover { width: 48px; }
    .middle { display: contents; }
    .mode, .side, .dots { display: none; }
    .transport { gap: 0; }
    .progress { grid-column: 1 / -1; }
  }
  @media (prefers-reduced-motion: reduce) { .busy { animation: none; } }
</style>
