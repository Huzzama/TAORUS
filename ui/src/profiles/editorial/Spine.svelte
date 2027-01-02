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
  import { look } from './look.svelte';
  // The player is the spine of the issue. It wears the colour of the song and carries its name, as the spine of a book
  // does, and it fills from the top while the song plays. `flat`: in a narrow window, and under a film, it lies at the foot.
  let { flat, wide, tall, quiet = false }: { flat: boolean; wide: number; tall: number; quiet?: boolean } = $props();
  const c = controls(app), idle = $derived(c.idle()), p = $derived(app.playback), ink = $derived(look.player);
  const part = $derived(p.duration ? Math.min(1, app.shown / p.duration) : 0);
  /** In a very small window the smaller signs make room for the name of the song. */
  const small = $derived(flat ? wide >= 980 : tall >= 620);
  /** How much room the name has along the spine. It is set as a level line and turned as a whole, because WebKit, which
   *  is Linux and macOS, does not write downwards inside a button. */
  let long = $state(0);
  function show(panel: Panel) {
    if (app.nowPlaying && !app.fullscreen && app.panel === panel) return void (app.nowPlaying = false);
    app.panel = panel; app.nowPlaying = true;
    if (app.fullscreen) app.setFullscreen(false);
  }
  const open = () => { if (app.fullscreen) app.setFullscreen(false); else app.nowPlaying = !app.nowPlaying; };
</script>

<footer aria-label="Player" class={{ flat, quiet }} inert={quiet} style:--field={ink.field} style:--words={ink.words} style:--part={part}
  onpointermove={() => { if (app.fullscreen) app.wake(); }} onfocusin={() => { if (app.fullscreen) app.wake(); }}>
  <i class="played"></i>
  {#key app.current?.id}
    <button class="cover" aria-label={app.nowPlaying ? 'Close the large player' : 'Open the large player'} disabled={idle} onclick={open}><Artwork item={app.current} size={320} /></button>
    <div class="song" data-stage="title" bind:clientHeight={long}><div class="set" style:width={flat ? null : `${long}px`}>
      <button class="name clip" dir="auto" disabled={idle} onclick={open}>{p.advert ? 'Ad' : (app.current?.title ?? 'Nothing playing')}</button>
      <span class="by clip">{#if p.advert}Your music continues after this{:else if p.error}{p.error}{:else if app.current}<Links item={app.current} />{:else}Choose something to start{/if}</span>
    </div></div>
  {/key}
  <div class="line" data-stage="progress"><Slider {...c.position()} down={!flat} /></div>
  <div class="time"><span>{clock(app.shown) || '0:00'}</span><span class="all">{clock(p.duration) || '0:00'}</span></div>
  <div class="keys" data-stage="transport">
    <button {...c.previous()}><Icon name="previous" size={22} /></button>
    <button class={['play', { busy: app.busy }]} {...c.play()}><Icon name={c.playIcon()} size={34} /></button>
    <button {...c.next()}><Icon name="next" size={22} /></button>
  </div>
  <div class="words">
    {#if app.offers('lyrics')}<button aria-pressed={app.nowPlaying && app.panel === 'lyrics'} disabled={idle} onclick={() => show('lyrics')}>Lyrics</button>{/if}
    <button aria-pressed={app.nowPlaying && app.panel === 'queue'} onclick={() => show('queue')}>Queue</button>
  </div>
  <div class="more">
    {#if small}
      {#if c.shuffle()}<button class="mode" {...c.shuffle()}><Icon name="shuffle" size={19} /></button>{/if}
      {#if c.repeat()}<button class="mode" {...c.repeat()}><Icon name={c.repeatIcon()} size={19} /></button>{/if}
      {#if app.current && !p.advert}<SaveButton item={app.current} size={19} />{/if}
      <QualityPicker icon />
    {/if}
    <button {...c.mute()}><Icon name={c.muteIcon()} size={19} /></button>
    <button aria-label={app.fullscreen ? 'Leave full screen' : 'Full screen'} title={app.fullscreen ? 'Leave full screen (Esc)' : 'Full screen'} disabled={idle && !app.fullscreen} onclick={() => app.setFullscreen(!app.fullscreen)}><Icon name={app.fullscreen ? 'shrink' : 'expand'} size={18} /></button>
    <span class="volume"><Slider {...c.volume()} /></span>
  </div>
</footer>

<style>
  footer { position: absolute; z-index: 7; inset: 0 auto 0 0; width: var(--spine); display: flex; flex-direction: column; align-items: center; overflow: hidden; background: var(--field); color: var(--words); transition: background-color 520ms, color 420ms, translate 420ms cubic-bezier(0.16, 1, 0.3, 1);
    --text: currentColor; --muted: currentColor; --soft: currentColor; --accent: currentColor; --raised: var(--field); --hover: color-mix(in srgb, currentColor 16%, transparent); --slider-fill: currentColor; --slider-rest: color-mix(in srgb, currentColor 34%, transparent); --slider-height: 3px; }
  .quiet { translate: -100% 0; } .flat.quiet { translate: 0 100%; }
  /* What has been played is a little darker. It only changes its scale, which costs no new picture of the spine. */
  .played { position: absolute; inset: 0; background: color-mix(in srgb, var(--words) 9%, transparent); transform: scaleY(var(--part)); transform-origin: 0 0; pointer-events: none; }
  footer > :not(.played) { position: relative; }
  button:disabled { opacity: 0.45; } button:not(:disabled):hover { background: var(--hover); }
  .cover { flex: none; display: block; width: 100%; padding: 0; animation: drop 420ms cubic-bezier(0.16, 1, 0.3, 1); } .cover:disabled { opacity: 1; } .cover:focus-visible { outline-offset: -4px; }
  .song { flex: 1; min-height: 0; align-self: stretch; margin: 16px 24px 10px 6px; animation: drop 480ms 40ms cubic-bezier(0.16, 1, 0.3, 1) backwards; }
  .set { position: absolute; left: 100%; top: 0; transform: rotate(90deg); transform-origin: 0 0; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: start; }
  @keyframes drop { from { opacity: 0; transform: translateY(calc(var(--far) * -1.5)); } }
  .name { max-width: 100%; font: 640 calc(var(--spine) * 0.34)/1.16 'Bodoni Moda Variable', 'Source Serif 4 Variable', serif; letter-spacing: -0.02em; text-align: start; } .name.clip { font-variation-settings: 'opsz' 12; } .name:disabled { opacity: 1; }
  .by { max-width: 100%; font-size: clamp(15px, calc(var(--spine) * 0.16), 22px); font-weight: 600; line-height: 1.3; }
  .line { position: absolute !important; right: 2px; top: calc(var(--spine) + 16px); bottom: 16px; display: flex; }
  .time { display: grid; justify-items: center; font: 400 15px/1.3 'Courier Prime', monospace; margin: 4px 12px 6px 0; } .all { display: none; }
  .keys { display: grid; grid-template-columns: 1fr 1fr; margin-right: 12px; } .keys button { display: grid; place-items: center; width: 40px; height: 40px; } .keys .play { grid-area: 1 / 1 / 2 / 3; width: 80px; height: 56px; background: var(--words); color: var(--field); } .keys .play:not(:disabled):hover { background: var(--words); scale: 1.04; }
  .words { display: grid; margin: 8px 12px 4px 0; font-weight: 600; font-size: 16px; text-align: center; } .words button { padding: 6px 10px; } .words [aria-pressed='true'], .words [aria-pressed='true']:hover, .mode[aria-pressed='true'].mode { background: var(--words); color: var(--field); }
  .more { display: grid; grid-template-columns: 40px 40px; margin: 0 12px 12px 0; justify-items: center; } .more button, .more :global(button) { display: grid; place-items: center; width: 36px; height: 34px; padding: 0; border-radius: 0; } .more :global(.quality) { margin: 0; }
  .volume { grid-column: 1 / 3; width: 72px; }
  .busy { animation: wait 900ms ease-in-out infinite alternate; } @keyframes wait { to { opacity: 0.6; } }

  .flat { inset: auto 0 0; width: auto; height: var(--spine-foot); flex-direction: row; gap: 14px; padding-right: var(--edge); }
  .flat .played { transform: scaleX(var(--part)); }
  .flat .cover { width: auto; height: 100%; aspect-ratio: 1; } .flat .song { margin: 0; align-self: center; min-width: 0; } .flat .set { position: static; transform: none; } .flat .name { max-width: 100%; font-size: 25px; } .flat .by { max-width: 100%; font-size: 16px; }
  .flat .line { inset: auto 0 -10px calc(var(--spine-foot) + 2px); } .flat .time { display: flex; gap: 8px; margin: 0; } .flat .all { display: block; }
  .flat .keys { display: flex; align-items: center; margin: 0; } .flat .keys .play { order: 0; width: 60px; } .flat .keys button:first-child { order: -1; } .flat .words { display: flex; margin: 0; } .flat .more { display: flex; align-items: center; margin: 0; }
  .flat .volume { width: 70px; }
  @media (max-width: 980px) { .flat .volume, .flat .time { display: none; } } @media (max-width: 720px) { .flat .more, .flat .words { display: none; } }
  @media (min-width: 2200px) { .keys, .words, .time { zoom: 1.4; } }
  @media (prefers-reduced-motion: reduce) { footer { transition: none; } .busy { animation: none; } }
</style>
