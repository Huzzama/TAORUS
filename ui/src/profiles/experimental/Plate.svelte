<script lang="ts">
  import { app, type Panel } from '../../lib/app.svelte';
  import { controls } from '../../lib/controls';
  import { clock } from '../../lib/format';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import QualityPicker from '../../kit/QualityPicker.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Slider from '../../kit/Slider.svelte';
  import { lightness } from '../../media/palette';
  import { PALE, type Pair } from './colour';
  import { dress } from './dress.svelte';
  import Timebar from './Timebar.svelte';
  // It is moved with `left` and not with a transform: the panel for the sound quality is placed in the window, and a
  // transform would catch it here.
  // The player: a plate with one cut corner. Its key wears the colour of the song, and its bars are the song.
  let { ground, x, w, flat }: { ground: Pair; x: number; w: number; flat: boolean } = $props();
  const c = controls(app), idle = $derived(c.idle()), p = $derived(app.playback);
  const mine = $derived(dress(app.current) ?? PALE), night = $derived(lightness(ground.field) < 0.35);
  /** A key in the colour of the page would be a hole in the plate. */
  const key = $derived(mine.field === ground.field || lightness(mine.field) < 0.3 ? { field: mine.spot, ink: mine.on } : { field: mine.field, ink: mine.ink });
  function show(panel: Panel) {
    if (app.nowPlaying && app.panel === panel) return void (app.nowPlaying = false);
    app.panel = panel; app.nowPlaying = true;
  }
</script>

<footer aria-label="Player" class={{ flat, night, small: !flat && w < 400 }} style:--x="{x}px" style:--w="{w}px" style:--key={key.field} style:--on-key={key.ink}>
  <div class="keys" data-stage="transport">
    <button class={['play', { busy: app.busy }]} {...c.play()}><Icon name={c.playIcon()} size={44} /></button>
    <button {...c.previous()}><Icon name="previous" size={22} /></button><button {...c.next()}><Icon name="next" size={22} /></button>
  </div>
  <div class="song" data-stage="title">{#key app.current?.id}<div class="flap">
    <button class="name clip" dir="auto" aria-label={app.nowPlaying ? 'Close the large player' : 'Open the large player'} disabled={idle} onclick={() => (app.nowPlaying = !app.nowPlaying)}>{p.advert ? 'Ad' : (app.current?.title ?? 'Nothing playing')}</button>
    <span class="by clip">{#if p.advert}Your music continues after this{:else if p.error}{p.error}{:else if app.current}<Links item={app.current} />{:else}Choose something to start{/if}</span>
  </div>{/key}</div>
  <div class="time"><Timebar /></div>
  <div class="words">
    {#if app.offers('lyrics')}<button aria-pressed={app.nowPlaying && app.panel === 'lyrics'} disabled={idle} onclick={() => show('lyrics')}>Lyrics</button>{/if}
    <button aria-pressed={app.nowPlaying && app.panel === 'queue'} onclick={() => show('queue')}>Queue</button>
    <span class="clock">{clock(app.shown) || '0:00'} / {clock(p.duration) || '0:00'}</span>
  </div>
  <div class="more">
    {#if c.shuffle()}<button {...c.shuffle()}><Icon name="shuffle" size={18} /></button>{/if}
    {#if c.repeat()}<button {...c.repeat()}><Icon name={c.repeatIcon()} size={18} /></button>{/if}
    {#if app.current && !p.advert}<SaveButton item={app.current} size={18} />{/if}
    <QualityPicker icon />
    <button {...c.mute()}><Icon name={c.muteIcon()} size={18} /></button><span class="volume"><Slider {...c.volume()} /></span>
    <button aria-label="Full screen" title="Full screen" disabled={idle} onclick={() => app.setFullscreen(true)}><Icon name="expand" size={18} /></button>
  </div>
</footer>

<style>
  footer { position: absolute; z-index: 7; left: var(--x); bottom: var(--edge); width: var(--w); height: var(--plate); display: grid; grid-template: auto 1fr auto auto / clamp(96px, 24%, 150px) minmax(0, 1fr); grid-template-areas: 'keys song' 'keys time' 'keys words' 'keys more';
    --ground: #1e1e21; color: #d9d9d7; --done: var(--key); transition: left 320ms cubic-bezier(0.2, 0.9, 0.1, 1), width 320ms cubic-bezier(0.2, 0.9, 0.1, 1);
    --text: currentColor; --muted: currentColor; --soft: currentColor; --accent: currentColor; --raised: #1e1e21; --hover: color-mix(in srgb, currentColor 18%, transparent); --slider-fill: currentColor; --slider-rest: color-mix(in srgb, currentColor 34%, transparent); --slider-height: 4px; }
  /* The cut corner belongs to the ground alone, so that what opens from the plate is not cut with it. */
  footer::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--ground); clip-path: polygon(0 0, calc(100% - 30px) 0, 100% 30px, 100% 100%, 0 100%); transition: background-color 200ms; }
  .night { --ground: #d9d9d7; color: #151517; --done: #151517; --raised: #d9d9d7; }
  button:disabled { opacity: 0.5; } button:not(:disabled):hover { background: var(--hover); } footer [aria-pressed='true'][aria-pressed='true'][aria-pressed='true'] { background: var(--key); color: var(--on-key); }
  .keys { grid-area: keys; display: grid; grid-template: minmax(0, 1fr) 46px / 1fr 1fr; background: var(--key); color: var(--on-key); transition: background-color 200ms; } .keys button { display: grid; place-items: center; } .play { grid-column: 1 / 3; } .play:not(:disabled):active :global(svg) { scale: 0.86; } .keys button:focus-visible { outline-offset: -5px; outline-color: var(--on-key); }
  .song { grid-area: song; min-width: 0; padding: 11px 40px 0 16px; overflow: hidden; } .flap { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: start; animation: flap 240ms steps(4) backwards; } @keyframes flap { from { transform: translateY(-70px); } }
  .name { max-width: 100%; font-size: 24px; font-weight: 800; line-height: 1.16; letter-spacing: -0.02em; text-align: start; } .name:disabled { opacity: 1; } .name:not(:disabled):hover { background: none; text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 4px; }
  .by { max-width: 100%; line-height: 1.35; }
  .time { grid-area: time; align-self: center; margin: 6px 18px 2px 16px; }
  .words { grid-area: words; display: flex; align-items: center; gap: 4px; padding: 3px 18px 0 8px; font-weight: 680; } .words button { padding: 5px 8px; } 
  .clock { margin-left: auto; font: 400 15px/1 'Geist Mono', monospace; letter-spacing: -0.03em; }
  .more { grid-area: more; display: flex; align-items: center; gap: 2px; padding: 0 12px 7px 8px; } .more > button, .more > :global(button) { display: grid; place-items: center; flex: none; width: 32px; height: 30px; padding: 0; border-radius: 0; } .more > :global(.quality) { margin: 0; }
  .volume { flex: 1; max-width: 110px; margin: 0 8px 0 2px; } .more > button:last-child { margin-left: auto; }
  .busy { animation: wait 600ms steps(2) infinite; } @keyframes wait { 50% { opacity: 0.55; } }
  .flat { left: 0; bottom: 0; width: 100%; transition: none; } .flat::before { clip-path: none; } .flat .song { padding-right: 16px; }
  .small .volume { display: none; } .small .song { padding-right: 34px; } .small .name { font-size: 21px; }
  @media (max-width: 520px) { .more > :global(*):nth-child(n + 3):not(:last-child) { display: none; } }
  :global(.still) .flap, :global(.still) .busy { animation: none; } :global(.still) footer { transition: none; }
</style>
