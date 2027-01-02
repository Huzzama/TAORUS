<script lang="ts">
  import { app, type Panel } from '../../lib/app.svelte';
  import { controls } from '../../lib/controls';
  import { clock } from '../../lib/format';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import QualityPicker from '../../kit/QualityPicker.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Slider from '../../kit/Slider.svelte';
  import { BLADE } from './stage/objects';
  import type { Actor } from './stage/chrome';
  // The player. Its body is metal and is drawn by the stage, where this says. Everything that is pressed is an
  // ordinary button or slider on top of it, so it also works when there is no metal at all.
  let { metal = $bindable(), quiet = false, oninside }: { metal: Actor | null; quiet?: boolean; oninside?: (on: boolean) => void } = $props();
  const c = controls(app), idle = $derived(c.idle()), p = $derived(app.playback);
  let middle = $state<HTMLElement>();
  $effect(() => {
    const el = middle;
    metal = el ? { name: 'creature', at: () => { const r = el.getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, scale: r.width / 94 } : null; } } : null;
    return () => { metal = null; };
  });
  const [[ax, ay], [bx, by], [ex, ey]] = [BLADE.from, BLADE.by, BLADE.to];
  const part = $derived(p.duration ? Math.min(1, app.shown / p.duration) : 0);
  /** The light ends under the pointer of the slider: the place on the curve with this distance from the left. */
  const at = $derived.by(() => {
    const x = ax + (ex - ax) * part, a = ax - 2 * bx + ex, b = 2 * (bx - ax), t = Math.abs(a) < 1e-6 ? (x - ax) / b : (-b + Math.sqrt(Math.max(0, b * b - 4 * a * (ax - x)))) / (2 * a), u = 1 - t;
    return { x, y: u * u * ay + 2 * u * t * by + t * t * ey };
  });
  const line = `M${ax} ${ay}Q${bx} ${by} ${ex} ${ey}`, STAR = 'M0-38L3.4-3.4 24 0 3.4 3.4 0 38-3.4 3.4-24 0-3.4-3.4Z';
  function show(panel: Panel) {
    if (app.nowPlaying && !app.fullscreen && app.panel === panel) return void (app.nowPlaying = false);
    app.panel = panel; app.nowPlaying = true;
    if (app.fullscreen) app.setFullscreen(false);
  }
</script>

<footer aria-label="Player" class={{ quiet }} inert={quiet} onpointerenter={() => oninside?.(true)} onpointerleave={() => oninside?.(false)} onpointermove={() => { if (app.fullscreen) app.wake(); }} onfocusin={() => { if (app.fullscreen) app.wake(); }}>
  <svg viewBox="0 0 820 220" aria-hidden="true"><g transform="translate(190 112)">
    <clipPath id="y2k-time"><rect x={ax - 30} y="-120" width={at.x - ax + 30} height="240" /></clipPath>
    <g fill="none" stroke-linecap="round" clip-path="url(#y2k-time)"><path d={line} stroke="var(--on-accent)" stroke-width="12" /><path d={line} stroke="var(--accent)" stroke-width="6" /></g>
    {#if !idle}<path class={['star', { held: app.held !== null }]} d={STAR} fill="var(--accent)" stroke="var(--on-accent)" stroke-width="2" transform="translate({at.x} {at.y})" />{/if}
  </g></svg>
  <span class="keys" data-stage="transport">
    <button class="ring back" {...c.previous()}><Icon name="previous" size={24} /></button>
    <button class={['ring play', { busy: app.busy }]} bind:this={middle} {...c.play()}><Icon name={c.playIcon()} size={42} /></button>
    <button class="ring on" {...c.next()}><Icon name="next" size={24} /></button>
  </span>
  <div class="time" data-stage="progress"><Slider {...c.position()} /></div>
  {#key app.current?.id}<div class="song" data-stage="title">
    <button class="clip name" dir="auto" disabled={idle} onclick={() => { if (app.fullscreen) app.setFullscreen(false); else app.nowPlaying = !app.nowPlaying; }}>{p.advert ? 'Ad' : (app.current?.title ?? 'Nothing playing')}</button>
    <span class="clip by">{#if p.advert}Your music continues after this{:else if p.error}{p.error}{:else if app.current}<Links item={app.current} />{:else}Choose something to start{/if}</span>
    <span class="clock">{clock(app.shown) || '0:00'} / {clock(p.duration) || '0:00'}</span>
  </div>{/key}
  <div class="tools">
    {#if app.offers('lyrics')}<button class="word" aria-pressed={app.nowPlaying && app.panel === 'lyrics'} disabled={idle} onclick={() => show('lyrics')}>Lyrics</button>{/if}
    <button class="word" aria-pressed={app.nowPlaying && app.panel === 'queue'} onclick={() => show('queue')}>Queue</button>
    {#if app.current && !p.advert}<SaveButton item={app.current} size={20} />{/if}
    {#if c.shuffle()}<button class="mode" {...c.shuffle()}><Icon name="shuffle" size={20} /></button>{/if}
    {#if c.repeat()}<button class="mode" {...c.repeat()}><Icon name={c.repeatIcon()} size={20} /></button>{/if}
    <QualityPicker icon />
    <button {...c.mute()}><Icon name={c.muteIcon()} size={20} /></button><span class="volume"><Slider {...c.volume()} /></span>
    <button aria-label={app.fullscreen ? 'Leave full screen' : 'Full screen'} title={app.fullscreen ? 'Leave full screen (Esc)' : 'Full screen'} disabled={idle && !app.fullscreen} onclick={() => app.setFullscreen(!app.fullscreen)}><Icon name={app.fullscreen ? 'shrink' : 'expand'} size={18} /></button>
  </div>
</footer>

<style>
  footer { position: absolute; z-index: 4; left: 0; bottom: 0; width: 820px; height: 220px; transform-origin: 0 100%; scale: var(--dock, 1); pointer-events: none; color: var(--words); transition: color 300ms, opacity 260ms; }
  footer :global(button), footer :global(input), .song, .tools { pointer-events: auto; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
  .quiet { opacity: 0; }
  .ring { position: absolute; display: grid; place-items: center; border-radius: 50%; translate: -50% -50%; }
  .play { left: 190px; top: 112px; width: 94px; height: 94px; background: var(--accent); color: var(--on-accent); } .play:disabled { opacity: 1; }
  .back { left: 92px; top: 120px; width: 62px; height: 62px; } .on { left: 288px; top: 120px; width: 62px; height: 62px; }
  .ring:not(:disabled):hover { filter: brightness(1.15); } .ring:disabled { cursor: default; }
  .busy { animation: wait 700ms ease-in-out infinite alternate; } @keyframes wait { to { opacity: 0.6; } }
  .star { transform-box: fill-box; transform-origin: 50% 50%; transition: scale 140ms; } .star.held { scale: 1.45; }
  .time { position: absolute; left: 318px; top: 52px; width: 452px; height: 92px; display: flex; align-items: center; pointer-events: auto; --slider-rest: transparent; --slider-fill: transparent; }
  .time :global(.slider) { height: 100%; }
  .song { position: absolute; left: 330px; top: 0; max-width: 400px; display: grid; grid-template-columns: minmax(0, auto) auto; align-items: baseline; column-gap: 16px; text-align: left; animation: drop 360ms cubic-bezier(0.22, 0.8, 0.2, 1); } @keyframes drop { from { opacity: 0; transform: translateY(calc(var(--far) * -0.5)); } }
  .name { font-size: 24px; font-weight: 800; line-height: 1.25; text-align: left; } .name:not(:disabled):hover { text-decoration: underline; text-underline-offset: 4px; }
  .by { grid-row: 2; font-size: 16px; font-weight: 560; } .clock { grid-area: 1 / 2; font: 500 14px/1 'Martian Mono Variable', monospace; letter-spacing: -0.04em; }
  .tools { position: absolute; left: 330px; top: 156px; display: flex; align-items: center; gap: 2px; white-space: nowrap; }
  .tools button, .tools :global(button) { padding: 7px; } .tools button:disabled { opacity: 0.45; } .tools button:not(:disabled):hover { background: var(--hover); }
  .word { font-weight: 720; font-size: 17px; padding: 6px 12px !important; } .tools [aria-pressed='true'], .tools [aria-pressed='true']:not(:disabled):hover { background: var(--accent); color: var(--on-accent); clip-path: polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%); }
  .volume { width: 64px; margin-right: 2px; }
  @media (prefers-reduced-motion: reduce) { .busy { animation: none; } footer { transition: none; } }
</style>
