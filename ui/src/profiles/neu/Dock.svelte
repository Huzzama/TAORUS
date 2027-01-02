<script lang="ts">
  import { app, type Panel } from '../../lib/app.svelte';
  import { controls } from '../../lib/controls';
  import { clock } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import QualityPicker from '../../kit/QualityPicker.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Slider from '../../kit/Slider.svelte';
  import Dial from './Dial.svelte';
  // The player is the lower end of the same piece, like the front of a machine. A groove runs along the whole window:
  // the song fills it with light, and a cap with three ribs is pulled along it. Below lie the keys, the dish with the
  // dome that starts and stops, and the knob.
  let { quiet = false }: { quiet?: boolean } = $props();
  const c = controls(app), idle = $derived(c.idle()), p = $derived(app.playback), part = $derived(p.duration ? Math.min(1, app.shown / p.duration) : 0), held = $derived(app.held !== null);
  function show(panel: Panel) {
    if (app.nowPlaying && !app.fullscreen && app.panel === panel) return void (app.nowPlaying = false);
    app.panel = panel; app.nowPlaying = true;
    if (app.fullscreen) app.setFullscreen(false);
  }
  const open = () => { if (app.fullscreen) app.setFullscreen(false); else app.nowPlaying = !app.nowPlaying; };
</script>

<footer aria-label="Player" class={{ quiet, full: app.fullscreen }} inert={quiet} onpointermove={() => { if (app.fullscreen) app.wake(); }} onfocusin={() => { if (app.fullscreen) app.wake(); }}>
  <div class="time" data-stage="progress"><span class="clock">{clock(app.shown) || '0:00'}</span>
    <div class={['groove', { held, idle }]} style:--part={part}><i class="light"></i><span><Slider {...c.position()} /></span>{#if !idle}<i class="cap"></i>{/if}</div>
    <span class="clock">{clock(p.duration) || '0:00'}</span></div>
  <div class="desk">
    <div class="song">
      <button class="key art" aria-label={app.nowPlaying ? 'Close the large player' : 'Open the large player'} disabled={idle} onclick={open}>{#key app.current?.id}<span><Artwork item={app.current} size={240} /></span>{/key}</button>
      <div class="names" data-stage="title">
        <button class="name clip" dir="auto" disabled={idle} onclick={open}>{p.advert ? 'Ad' : (app.current?.title ?? 'Nothing playing')}</button>
        <span class="by clip">{#if p.advert}Your music continues after this{:else if p.error}{p.error}{:else if app.current}<Links item={app.current} />{:else}Choose something to start{/if}</span>
      </div>
      {#if app.current && !p.advert}<span class="keep"><SaveButton item={app.current} size={21} /></span>{/if}
    </div>
    <div class="centre">
      {#if c.shuffle()}<button class="key round mode" {...c.shuffle()}><Icon name="shuffle" size={19} /></button>{/if}
      <div class="dish" data-stage="transport">
        <button class="side" {...c.previous()}><Icon name="previous" size={24} /></button>
        <button class={['dome', { busy: app.busy }]} {...c.play()}><Icon name={c.playIcon()} size={34} /></button>
        <button class="side" {...c.next()}><Icon name="next" size={24} /></button>
      </div>
      {#if c.repeat()}<button class="key round mode" {...c.repeat()}><Icon name={c.repeatIcon()} size={19} /></button>{/if}
    </div>
    <div class="end">
      <span class="sound"><QualityPicker icon /></span>
      {#if app.offers('lyrics')}<button class="key word" aria-pressed={app.nowPlaying && app.panel === 'lyrics'} disabled={idle} onclick={() => show('lyrics')}>Lyrics</button>{/if}
      <button class="key word" aria-pressed={app.nowPlaying && app.panel === 'queue'} onclick={() => show('queue')}>Queue</button>
      <span class="loud"><button class="mute" {...c.mute()}><Icon name={c.muteIcon()} size={20} /></button><Dial {...c.volume()} /></span>
      <button class="key round" aria-label={app.fullscreen ? 'Leave full screen' : 'Full screen'} title={app.fullscreen ? 'Leave full screen (Esc)' : 'Full screen'} disabled={idle && !app.fullscreen} onclick={() => app.setFullscreen(!app.fullscreen)}><Icon name={app.fullscreen ? 'shrink' : 'expand'} size={18} /></button>
    </div>
  </div>
</footer>

<style>
  footer { position: absolute; z-index: 5; inset: auto 0 0; height: var(--dock); padding: 0 var(--edge) 12px; display: grid; grid-template-rows: 32px minmax(0, 1fr); background: var(--ground); box-shadow: 0 -14px 26px var(--ground); transition: translate 460ms cubic-bezier(0.3, 0, 0.1, 1), background-color 420ms; } .quiet { translate: 0 120%; } .full { background: none; box-shadow: none; }
  .time { display: grid; grid-template-columns: 46px minmax(0, 1fr) 46px; align-items: center; gap: 12px; } .clock { font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--soft); } .clock:last-child { text-align: right; }
  .groove { position: relative; height: 14px; border-radius: 99px; background: var(--floor); box-shadow: var(--in-s), 1px 1px 1px var(--hi); }
  /* The light lies at the bottom of the groove, so the edge of the groove throws its shadow on it. */
  .light { position: absolute; inset: 3px; border-radius: 99px; background: linear-gradient(90deg, color-mix(in srgb, var(--lamp) 62%, var(--ground)), var(--lamp)); clip-path: inset(0 calc((1 - var(--part)) * 100%) 0 0 round 99px); box-shadow: inset 1px 2px 3px #0004; }
  .groove > span { position: absolute; inset: -10px 0; --slider-rest: transparent; --slider-fill: transparent; } .groove > span > :global(.slider) { height: 100%; }
  .cap { position: absolute; left: calc(var(--part) * 100%); top: 50%; width: 40px; height: 26px; margin: -13px 0 0 -20px; border-radius: 99px; background: linear-gradient(90deg, transparent 13px, var(--lo) 13px 14px, var(--hi) 14px 15px, transparent 15px 19px, var(--lo) 19px 20px, var(--hi) 20px 21px, transparent 21px 25px, var(--lo) 25px 26px, var(--hi) 26px 27px, transparent 27px) center / 40px 10px no-repeat, var(--dome); box-shadow: var(--up-s), 0 3px 9px var(--lo); transition: scale 200ms cubic-bezier(0.3, 1.5, 0.5, 1); pointer-events: none; } .groove:hover .cap { scale: 1.08; } .held .cap { scale: 1.22; } .idle { opacity: 0.6; }
  .desk { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 24px; } .song, .centre, .end { display: flex; align-items: center; min-width: 0; }
  .song { gap: 16px; } .art { flex: none; width: 76px; padding: 5px; border-radius: 20px; --art-radius: 15px; } .art > span { display: block; animation: lay 380ms cubic-bezier(0.16, 1, 0.3, 1); } @keyframes lay { from { opacity: 0; scale: 1.14; } } .names { min-width: 0; } .name { display: block; max-width: 100%; text-align: start; font-size: 18px; font-weight: 720; letter-spacing: -0.025em; line-height: 1.25; } .name:disabled { opacity: 1; } .name:not(:disabled):hover { color: var(--live); } .by { display: block; font-size: 15px; color: var(--soft); } .keep :global(.save) { padding: 11px; }
  .centre { gap: 20px; } .dish { display: flex; align-items: center; gap: 4px; height: 82px; padding: 0 10px; border-radius: 99px; background: var(--dish); box-shadow: var(--in); } .side { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 50%; transition: scale 140ms; } .side:not(:disabled):hover { background: var(--hover); } .side:active { scale: 0.88; } .side:disabled { opacity: 0.4; }
  .dome { position: relative; isolation: isolate; display: grid; place-items: center; width: 70px; height: 70px; border-radius: 50%; } .dome::before, .dome::after { content: ''; position: absolute; z-index: -1; inset: 0; border-radius: 50%; transition: opacity 180ms; } .dome::before { background: var(--dome); box-shadow: var(--up); } .dome::after { background: var(--dish); box-shadow: var(--in); opacity: 0; } .dome:active:not(:disabled)::before { opacity: 0; } .dome:active:not(:disabled)::after { opacity: 1; } .dome:active > :global(svg) { scale: 0.9; } .dome:disabled > :global(svg) { opacity: 0.4; } .dome:focus-visible, .side:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
  .end { justify-content: flex-end; gap: 16px; } .end .word { padding: 0 18px; } .sound :global(.icon) { padding: 10px; border-radius: 50%; } .loud { display: flex; align-items: center; } .mute { padding: 10px; border-radius: 50%; } .mute:hover { background: var(--hover); }
  .busy { animation: wait 700ms ease-in-out infinite alternate; } @keyframes wait { to { opacity: 0.5; } } :global(.still) :is(.busy, .art > span) { animation: none; }
  @media (max-width: 1380px) { .desk { gap: 14px; } .end { gap: 10px; } .sound { display: none; } } @media (max-width: 1180px) { .centre .mode { display: none; } .mute { display: none; } } @media (max-width: 980px) { .loud { display: none; } .desk { grid-template-columns: minmax(0, 1fr) auto auto; } } @media (max-width: 760px) { .end .word, .keep { display: none; } .dish { padding: 0 6px; } .side { width: 42px; } .art { width: 64px; } }
</style>
