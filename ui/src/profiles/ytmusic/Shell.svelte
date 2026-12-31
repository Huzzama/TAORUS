<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { clock } from '../../lib/format';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon, { type IconName } from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Mark from '../../kit/Mark.svelte';
  import Slider from '../../kit/Slider.svelte';
  import Dialogs from '../../kit/Dialogs.svelte';
  import Menu from '../../kit/Menu.svelte';
  import QualityPicker from '../../kit/QualityPicker.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import SidePlaylists from '../../kit/SidePlaylists.svelte';
  import PageView from './PageView.svelte';
  import Search from './Search.svelte';
  import PlayerPage from './PlayerPage.svelte';

  const places = $derived<{ view: 'home' | 'explore' | 'library'; label: string; icon: IconName }[]>([
    { view: 'home', label: 'Home', icon: 'home' },
    ...(app.offers('explore') ? [{ view: 'explore', label: 'Explore', icon: 'explore' } as const] : []),
    { view: 'library', label: 'Library', icon: 'library' },
  ]);
  const p = $derived(app.playback);
  const idle = $derived(!app.current);
</script>

<div class="shell">
  <header>
    <span class="brand" data-stage="brand"><Mark size={26} /><span>TAORUS</span></span>
    {#if app.at > 0}<button class="back" aria-label="Back" title="Back" onclick={() => { app.nowPlaying = false; app.step(-1); }}><Icon name="back" size={22} /></button>{/if}
    <Search />
    <span class="account">
      {#if app.provider.account === 'signedOut'}<button class="signin" onclick={app.showOfficial}>Sign in</button>{/if}
      <button class="icon" aria-label="Settings" onclick={() => (app.menu = true)}><Icon name="menu" size={22} /></button>
    </span>
  </header>

  <nav aria-label="Main" data-stage="navigation">
    {#each places as n}
      <button aria-current={!app.nowPlaying && app.route.view === n.view ? 'page' : undefined} onclick={() => app.go(n.view === 'library' ? { view: 'library', section: 'playlists' } : { view: n.view })}><Icon name={n.icon} size={22} /><span>{n.label}</span></button>
    {/each}
    {#if app.provider.account === 'signedIn'}
      <div class="own">
        <button class="new" onclick={() => (app.dialog = { kind: 'create', item: null })}><Icon name="plus" size={22} />New playlist</button>
        <div class="lists scroll">
          {#if app.provider.info.library.includes('tracks')}<button class="liked" onclick={() => app.go({ view: 'library', section: 'tracks' })}><span class="names"><span class="clip name">{app.provider.info.id === 'tidal' ? 'My tracks' : 'Liked music'}</span><span class="clip by">Everything you saved</span></span></button>{/if}
          <SidePlaylists>{#snippet row(i)}<span class="names"><span class="clip name">{i.title}</span><span class="clip by">{i.subtitle || 'Playlist'}</span></span>{/snippet}</SidePlaylists>
        </div>
      </div>
    {/if}
  </nav>

  <main class={{ covered: app.nowPlaying }}>
    <PageView />
    {#if app.nowPlaying}<PlayerPage />{/if}
  </main>

  <footer class={{ full: app.nowPlaying }} aria-label="Player">
    <div class="line" data-stage="progress">
      <Slider label="Position" value={app.position} max={p.duration || 1} text="{clock(app.position)} of {clock(p.duration)}" disabled={idle || p.advert || !app.offers('seek')} onchange={(v) => app.seek(v)} />
    </div>
    <div class="track">
      <button class="cover" tabindex="-1" aria-hidden="true" onclick={() => (app.nowPlaying = !app.nowPlaying)}><Artwork item={app.current} size={120} stage={!app.nowPlaying} /></button>
      <div class="names" data-stage="title">
        <span class="clip name">{p.advert ? 'Ad' : (app.current?.title ?? 'Nothing playing')}</span>
        <span class="clip by">{#if p.advert}Your music continues after this{:else if p.error}{p.error}{:else if app.current}<Links item={app.current} /><AlbumLink sep={' \u2022 '} />{:else}Choose something to start{/if}</span>
      </div>
    </div>
    <div class="transport" data-stage="transport">
      {#if app.offers('shuffle')}<button class="mode" aria-label="Shuffle" aria-pressed={!!p.shuffle} disabled={idle} onclick={app.shuffle}><Icon name="shuffle" size={24} /></button>{/if}
      <button aria-label="Previous" disabled={idle} onclick={app.previous}><Icon name="previous" size={26} /></button>
      <button class={['play', { busy: app.busy }]} aria-label={app.playing ? 'Pause' : 'Play'} disabled={idle} onclick={() => app.toggle()}><Icon name={app.playing ? 'pause' : 'play'} size={28} /></button>
      <button aria-label="Next" disabled={idle} onclick={app.next}><Icon name="next" size={26} /></button>
      {#if app.offers('repeat')}<button class="mode" aria-label="Repeat: {p.repeat ?? 'off'}" aria-pressed={!!p.repeat && p.repeat !== 'off'} disabled={idle} onclick={() => app.repeat()}><Icon name={p.repeat === 'one' ? 'repeatOne' : 'repeat'} size={24} /></button>{/if}
    </div>
    <div class="side">
      <span class="time clock">{clock(app.position) || '0:00'} / {clock(p.duration) || '0:00'}</span>
      {#if p.preview}<span class="sample" title="This account gets 30-second samples">Preview</span>{:else}<QualityPicker />{/if}
      {#if app.current && !p.advert}
        <span class="keep"><SaveButton item={app.current} size={22} /></span>
        <button class="dots" aria-label="More for {app.current.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: app.current! })}><Icon name="more" size={22} /></button>
      {/if}
      <span class="loud"><button aria-label={p.volume > 0 ? 'Mute' : 'Unmute'} onclick={app.mute}><Icon name={p.volume > 0 ? 'volume' : 'mute'} size={22} /></button><span class="volume"><Slider label="Volume" value={p.volume} max={1} live text="{Math.round(p.volume * 100)}%" onchange={(v) => app.setVolume(v)} /></span></span>
      <button class="open" aria-label={app.nowPlaying ? 'Close player page' : 'Open player page'} aria-expanded={app.nowPlaying} onclick={() => (app.nowPlaying = !app.nowPlaying)}><Icon name={app.nowPlaying ? 'down' : 'up'} size={24} /></button>
    </div>
  </footer>
  <Menu />
  <Dialogs />
</div>

<style>
  .shell {
    --muted: var(--t-soft, #aeaaa8); --hover: color-mix(in srgb, var(--t-ink, #fff) 8%, transparent); --selected: color-mix(in srgb, var(--t-ink, #fff) 11%, transparent); --action: var(--t-ink, #f4f1ef); --on-action: var(--t0, #100f0f); --accent: var(--t-accent, #ff7a59); --raised: var(--t3, #262424); --text: var(--t-ink, #f4f1ef); --tools: var(--t-soft, #dcdad6); --tools-on: var(--t-ink, #fff); --shadow: var(--t-shadow, 0 12px 32px #000000a6);
    --art-radius: 5px; --button-radius: 99px; --row-radius: 6px; --gutter: 56px; --lyrics-size: 21px;
    height: 100%; display: grid; grid-template: 'head head' 68px 'nav main' minmax(0, 1fr) 'foot foot' 76px / 228px minmax(0, 1fr);
    background: var(--t0, #0a0909); color: var(--t-ink, #f4f1ef); font: 500 15px/1.4 'Figtree Variable', sans-serif;
  }
  header { grid-area: head; display: grid; position: relative; z-index: 8; grid-template-columns: 228px minmax(0, 540px) 1fr; align-items: center; gap: 0; padding-right: 20px; }
  .brand { display: flex; align-items: center; gap: 9px; padding-left: 22px; font-weight: 800; font-size: 17px; letter-spacing: -0.01em; }
  .brand :global(svg) { color: var(--accent); }
  .account { justify-self: end; display: flex; align-items: center; gap: 12px; }
  .signin { white-space: nowrap; padding: 8px 16px; border-radius: 99px; background: var(--action); color: var(--on-action); font-weight: 650; font-size: 14px; }
  .icon { padding: 9px; border-radius: 50%; }
  .icon:hover, .transport button:not(:disabled):hover, .side button:not(:disabled):hover { background: var(--hover); }

  nav { grid-area: nav; min-height: 0; display: flex; flex-direction: column; gap: 4px; padding: 8px 8px 0; border-right: 1px solid color-mix(in srgb, var(--t-ink, #fff) 11%, transparent); margin-top: -68px; padding-top: 72px; }
  nav > button { display: flex; align-items: center; gap: 18px; padding: 12px 14px; border-radius: 9px; font-weight: 550; }
  nav > button:hover { background: var(--hover); }
  nav > [aria-current] { background: var(--selected); font-weight: 700; }
  .back { position: absolute; left: 236px; padding: 9px; border-radius: 50%; }
  .back:hover { background: var(--hover); }
  .own { flex: 1; min-height: 0; display: flex; flex-direction: column; margin-top: 14px; padding: 18px 0 0; border-top: 1px solid color-mix(in srgb, var(--t-ink, #fff) 11%, transparent); }
  .new { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 0 8px 10px; padding: 10px; border-radius: 99px; background: var(--t2, #232121); font-weight: 650; font-size: 14px; }
  .new:hover { background: var(--t4, #343131); }
  .lists { flex: 1; min-height: 0; }
  .liked { display: flex; width: 100%; padding: 7px 12px; border-radius: 8px; text-align: left; }
  .liked:hover { background: var(--hover); }
  .lists .name { font-size: 14px; }
  .lists .by { font-size: 13px; }
  /* The player covers this. Once it is there, the page below need not stay on the graphics card. It is back at once when the player goes. */
  main.covered > :global(:not(.player)) { visibility: hidden; transition: visibility 0s 700ms; }
  main { grid-area: main; position: relative; min-width: 0; min-height: 0; }

  footer { grid-area: foot; position: relative; z-index: 6; display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 24px; padding: 0 14px 0 16px; background: var(--t2, #1f1d1d); }
  .line { position: absolute; inset: -12px 0 auto; --slider-height: 2px; --slider-radius: 0; --slider-fill: var(--accent); --slider-rest: color-mix(in srgb, var(--t-ink, #fff) 15%, transparent); }
  .line:hover { --slider-height: 4px; }
  .transport { display: flex; align-items: center; gap: 12px; }
  .transport .play { padding: 10px; background: var(--t4, #383535); margin: 0 4px; }
  .transport .play:not(:disabled):hover { background: var(--t6, #4a4646); }
  .loud { display: flex; align-items: center; }
  .loud .volume { width: 0; overflow: hidden; opacity: 0; transition: width 180ms, opacity 140ms; }
  .loud:hover .volume, .loud:focus-within .volume { width: 92px; opacity: 1; margin: 0 8px 0 4px; overflow: visible; }
  .sample { border: 1px solid color-mix(in srgb, var(--t-ink, #fff) 24%, transparent); border-radius: 99px; padding: 5px 12px; font-size: 13px; font-weight: 650; }
  .transport button, .side button { padding: 9px; border-radius: 50%; }
  button:disabled { opacity: 0.35; }
  .clock { color: var(--muted); font-size: 13px; margin-right: 12px; white-space: nowrap; }
  .busy { animation: turn 1.1s ease-in-out infinite alternate; }
  @keyframes turn { to { opacity: 0.4; } }
  .track { display: flex; align-items: center; gap: 14px; min-width: 0; }
  .cover { width: 48px; flex: none; }
  .names { display: grid; min-width: 0; }
  .name { font-weight: 650; }
  .by { color: var(--muted); font-size: 14px; }
  .dots { padding: 8px; border-radius: 50%; color: var(--muted); }
  .dots:hover { background: var(--hover); }
  .side { display: flex; justify-content: flex-end; align-items: center; gap: 2px; }
  .mode { color: var(--muted); }
  .mode[aria-pressed='true'] { color: var(--accent); }

  /* Portrait: the player floats over tabs, like a phone held in one hand. */
  @media (max-aspect-ratio: 1/1), (max-width: 760px) {
    .shell { --gutter: 18px; grid-template: 'head' 60px 'main' minmax(0, 1fr) 'foot' 68px 'nav' 60px / minmax(0, 1fr); }
    header { grid-template-columns: auto minmax(0, 1fr) auto; gap: 14px; padding: 0 12px 0 0; }
    .brand { padding-left: 18px; }
    .brand span, .own { display: none; }
    .back { position: static; margin: 0 -8px 0 8px; }
    header:has(.back) .brand { display: none; }
    nav { flex-direction: row; justify-content: space-around; padding: 4px; margin: 0; border: 0; background: var(--t2, #1f1d1d); z-index: 6; }
    nav > button { flex-direction: column; gap: 2px; font-size: 12px; padding: 6px 18px; }
    nav > [aria-current] { background: none; color: var(--accent); }
    footer { grid-template-columns: minmax(0, 1fr) auto auto; padding: 0 8px 0 14px; gap: 6px; }
    .transport { gap: 0; }
    .transport .play { background: none; margin: 0; }
    .clock, .loud, .dots, .mode, .side :global(.quality), .transport [aria-label='Previous'] { display: none; }
    /* The open player already shows cover and title, so the bar has room for every control. */
    .full { grid-template-columns: auto minmax(0, 1fr); }
    .full .track { display: none; }
    .full .mode, .full .transport [aria-label='Previous'] { display: grid; }
    .full .side :global(.quality) { display: inline; }
  }
  @media (prefers-reduced-motion: reduce) { .busy { animation: none; } }
</style>
