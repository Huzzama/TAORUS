<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { clock, sized } from '../../lib/format';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Lyrics from '../../kit/Lyrics.svelte';
  import Queue from '../../kit/Queue.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Slider from '../../kit/Slider.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import VideoTools from '../../kit/VideoTools.svelte';
  import Moving from '../../kit/Moving.svelte';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import { MEDIA } from './media';
  import Wash from '../../kit/Wash.svelte';
  // The whole window in the colours of the cover: the song at the left, its words or what follows at the right.
  const p = $derived(app.playback);
  const idle = $derived(!app.current);
  let beside = $state(true);
  const words = $derived(app.panel === 'lyrics' && app.offers('lyrics'));
  const pick = (to: 'lyrics' | 'queue') => { beside = !(beside && app.panel === to); app.panel = to; };
  // A cover that moves takes the place of the record, unless the listener wants the record.
  let broken = $state('');
  const film = $derived(app.current?.motion && app.current.motion !== broken && !app.settings.reduceMotion && !p.advert ? app.current.motion : null);
  const moves = $derived(!!film && app.settings.movingCovers);
  const picture = $derived(app.current ? app.backdrop(app.current) : null);
</script>

<section class={['player', 'onpicture', { alone: !beside, screen: app.video }]} aria-label="Now playing">
  {#if picture}{#key picture}<div class="wash" aria-hidden="true"><Wash src={sized(picture, 120)} blur={72} tone="saturate(1.5) brightness(0.56)" /></div>{/key}{/if}
  <button class="close" aria-label="Close the player" title="Close" onclick={() => (app.nowPlaying = false)}><Icon name="close" size={24} /></button>
  <div class="song">
    {#if app.video && !app.fullscreen}<div class="film"><VideoStage /></div>
    {:else if app.settings.media.enabled && app.current && !app.fullscreen && !moves}<div class="object"><PhysicalMedia {...MEDIA} /></div>
    {:else}<div class="cover"><span class="square"><Artwork item={app.current} size={1000} stage />{#if film && moves}{#key film}<Moving list={film} none={() => (broken = film)} />{/key}{/if}</span></div>{/if}
    <VideoTools />
    <div class="title" data-stage="title">
      <span class="names"><h1 class="clip">{p.advert ? 'Ad' : (app.current?.title ?? 'Nothing playing')}</h1><span class="clip by">{#if p.error}{p.error}{:else if app.current && !p.advert}<Links item={app.current} /><AlbumLink sep={' \u2014 '} />{/if}</span></span>
      {#if app.current && !p.advert}<span class="round"><SaveButton item={app.current} size={18} /></span><button class="round" aria-label="More for {app.current.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: app.current! })}><Icon name="more" size={18} /></button>{/if}
    </div>
    <div class="line" data-stage="progress">
      <Slider label="Position" value={app.position} max={p.duration || 1} text="{clock(app.position)} of {clock(p.duration)}" disabled={idle || p.advert || !app.offers('seek')} onchange={(v) => app.seek(v)} />
      <span>{clock(app.position) || '0:00'}</span>{#if p.preview}<span>Preview</span>{:else if p.quality}<span class="clip">{p.quality}</span>{/if}<span>{p.duration ? `-${clock(Math.max(0, p.duration - app.position))}` : '0:00'}</span>
    </div>
    <div class="transport" data-stage="transport">
      {#if app.offers('shuffle')}<button class="mode" aria-label="Shuffle" aria-pressed={!!p.shuffle} disabled={idle} onclick={app.shuffle}><Icon name="shuffle" size={20} /></button>{/if}
      <button aria-label="Previous" disabled={idle} onclick={app.previous}><Icon name="previous" size={32} /></button>
      <button class={{ busy: app.busy }} aria-label={app.playing ? 'Pause' : 'Play'} disabled={idle} onclick={() => app.toggle()}><Icon name={app.playing ? 'pause' : 'play'} size={46} /></button>
      <button aria-label="Next" disabled={idle} onclick={app.next}><Icon name="next" size={32} /></button>
      {#if app.offers('repeat')}<button class="mode" aria-label="Repeat: {p.repeat ?? 'off'}" aria-pressed={!!p.repeat && p.repeat !== 'off'} disabled={idle} onclick={() => app.repeat()}><Icon name={p.repeat === 'one' ? 'repeatOne' : 'repeat'} size={20} /></button>{/if}
    </div>
    <div class="loud"><button aria-label={p.volume > 0 ? 'Mute' : 'Unmute'} onclick={app.mute}><Icon name={p.volume > 0 ? 'volume' : 'mute'} size={18} /></button><Slider label="Volume" value={p.volume} max={1} live text="{Math.round(p.volume * 100)}%" onchange={(v) => app.setVolume(v)} /></div>
  </div>
  {#if beside}<div class={['beside', 'scroll', { words }]}>{#if words}<Lyrics sung />{:else}<Queue />{/if}</div>{/if}
  <div class="corner">
    {#if film && !app.video && app.settings.media.enabled}<button aria-label="Moving cover" title={moves ? 'Show the record' : 'Show the moving cover'} aria-pressed={moves} onclick={() => app.save({ movingCovers: !moves })}><Icon name="film" size={20} /></button>{/if}
    {#if !app.video}<button aria-label="Full screen" title="Full screen" onclick={() => app.setFullscreen(true)}><Icon name="expand" size={20} /></button>{/if}
    {#if app.offers('lyrics')}<button aria-label="Lyrics" title="Lyrics" aria-pressed={beside && words} onclick={() => pick('lyrics')}><Icon name="quote" size={20} /></button>{/if}
    <button aria-label="Queue" title="Queue" aria-pressed={beside && !words} onclick={() => pick('queue')}><Icon name="queue" size={20} /></button>
  </div>
</section>

<style>
  .player { --muted: #ffffffb8; --hover: #ffffff1f; --selected: #ffffff24; --slider-rest: #ffffff40; --slider-fill: #fff; --accent: #fff;
    position: absolute; inset: 0; z-index: 12; display: grid; grid-template-columns: minmax(300px, 42%) minmax(0, 1fr); gap: clamp(24px, 6vw, 96px); padding: 56px clamp(32px, 8vw, 128px); background: #25242b; color: #fff; overflow: clip; animation: up 420ms cubic-bezier(0.2, 0.85, 0.25, 1); }
  .alone { grid-template-columns: minmax(300px, min(480px, 60vh)); justify-content: center; }
  .screen { grid-template-columns: minmax(300px, 1.9fr) minmax(0, 1fr); gap: clamp(20px, 4vw, 56px); } .screen .song { max-width: none; } .screen.alone { grid-template-columns: minmax(0, 1fr); }
  .screen .words { --lyrics-size: 24px; }
  @keyframes up { from { translate: 0 6%; opacity: 0; } }
  .wash { position: absolute; inset: -20%; animation: show 700ms ease-out; pointer-events: none; }
  .wash :global(.wash) { width: 100%; height: 100%; object-fit: cover; }
  @keyframes show { from { opacity: 0; } }
  .close { position: absolute; z-index: 2; left: 20px; top: 18px; padding: 8px; border-radius: 50%; }
  .close:hover, .corner button:hover { background: var(--hover); }
  .song { position: relative; display: grid; grid-template-rows: minmax(0, 1fr) auto auto auto auto auto; align-content: center; gap: 12px; min-width: 0; min-height: 0; width: 100%; max-width: 480px; justify-self: end; }
  .alone .song { justify-self: center; }
  .cover { --art-radius: 12px; min-height: 0; display: grid; place-items: end center; filter: drop-shadow(0 24px 48px #00000066); container-type: size; }
  .square { position: relative; width: min(100cqw, 100cqh); }
  .object, .film { min-height: 0; min-width: 0; height: 100%; width: 100%; }
  .film { border-radius: 12px; overflow: hidden; }
  .title { display: flex; align-items: center; gap: 10px; margin-top: 12px; }
  .names { flex: 1; display: grid; min-width: 0; }
  h1 { font-size: 18px; font-weight: 660; letter-spacing: -0.012em; }
  .by { color: var(--muted); font-size: 17px; }
  .round { display: grid; place-items: center; flex: none; width: 32px; height: 32px; border-radius: 50%; background: #ffffff24; color: #fff; }
  .round:hover { background: #ffffff38; } .round :global(.save) { padding: 7px; }
  .round:not(button):not(:has(button)) { display: none; }
  .line { display: grid; grid-template-columns: 1fr minmax(0, 2fr) 1fr; row-gap: 4px; font-size: 12px; color: var(--muted); --slider-height: 5px; }
  .line :global(.slider) { grid-column: 1 / -1; height: 14px; }
  .line span:nth-of-type(1) { grid-column: 1; } .line > span:last-child { grid-column: 3; text-align: right; } .line > span:nth-last-child(2):not(:nth-child(2)) { text-align: center; }
  .transport { display: flex; justify-content: center; align-items: center; gap: clamp(8px, 1.6vw, 22px); }
  .transport button { padding: 6px; border-radius: 50%; }
  .transport button:not(:disabled):hover { background: var(--hover); }
  .transport button:active { scale: 0.92; }
  .mode { color: var(--muted); } .mode[aria-pressed='true'] { color: #fff; background: #ffffff29; }
  button:disabled { opacity: 0.35; }
  .loud { display: flex; align-items: center; gap: 10px; color: var(--muted); --slider-height: 5px; }
  .beside { position: relative; min-width: 0; min-height: 0; margin: -20px 0; }
  .words { --lyrics-size: clamp(24px, 2.7vw, 38px); --lyrics-weight: 720; --lyrics-gap: 0.5em; mask-image: linear-gradient(#0000, #000 14%, #000 78%, #0000); --return-up: 24vh; --return-ground: #ffffff2e; --return-ink: #fff; }
  .words :global(.words) { letter-spacing: -0.02em; line-height: 1.24; }
  .words :global(.words:not(.timed)) { font-size: 24px; font-weight: 620; line-height: 1.45; padding-top: 8vh; }
  .words :global(.source) { letter-spacing: 0; }
  .words :global(.timed button) { opacity: 0.4; filter: blur(2.5px); } .words :global(.timed .now), .words:hover :global(.timed button), .words:focus-within :global(.timed button) { filter: none; } .words :global(.timed .now) { opacity: 1; }
  .corner { position: absolute; z-index: 2; right: 20px; bottom: 16px; display: flex; gap: 4px; }
  .corner button { padding: 9px; border-radius: 50%; color: var(--muted); } .corner [aria-pressed='true'] { color: #fff; background: #ffffff2b; }
  .busy { animation: wait 900ms ease-in-out infinite alternate; } @keyframes wait { to { opacity: 0.5; } }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) {
    .player, .player.alone, .player.screen { grid-template: minmax(0, 1fr) minmax(0, 0.7fr) / minmax(0, 1fr); padding: 56px 20px 60px; gap: 16px; } .player.alone { grid-template-rows: minmax(0, 1fr); }
    .song { justify-self: center; gap: 8px; } .beside { margin: 0; } .loud { display: none; } .title { margin-top: 4px; }
  }
  @media (prefers-reduced-motion: reduce) { .player, .wash, .busy { animation: none; } .words :global(.timed button) { transition: none; } }
</style>
