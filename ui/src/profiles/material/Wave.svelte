<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { controls } from '../../lib/controls';
  import { clock } from '../../lib/format';
  import Slider from '../../kit/Slider.svelte';
  import { along } from './look.svelte';
  // The progress line: what was played is a wave that travels while there is music and lies down when it pauses.
  // Two boxes slide against each other, so the browser moves everything by itself and nothing is drawn again.
  const c = controls(app), LONG = 40, TALL = 22;
  const wave = `M0 ${TALL / 2}${Array.from({ length: 82 }, (_, i) => `q${LONG / 4} ${i % 2 ? 11 : -11} ${LONG / 2} 0`).join('')}`;
  const held = $derived(app.held !== null), moves = $derived(app.playing && !held);
</script>

<div class={['wave', { moves, held, idle: c.idle() }]} data-stage="progress">
  <div class="line">
    <div class="rest"><i {@attach along(() => [{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }])}></i></div>
    <div class="done"><div class="win" {@attach along(() => [{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }])}><i class="flat"></i><div class="back" {@attach along(() => [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }])}><div class="run"><svg width={LONG * 41} height={TALL} viewBox="0 0 {LONG * 41} {TALL}" aria-hidden="true"><path d={wave} /></svg></div></div></div></div>
    <div class="hold" {@attach along(() => [{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }])}><i></i></div>
    <span class="pull"><Slider {...c.position()} /></span>
  </div>
  <div class="times"><span>{clock(app.shown) || '0:00'}</span><span>{clock(app.playback.duration) || '0:00'}</span></div>
</div>

<style>
  .wave { --ink: var(--wave, var(--pri)); --under: var(--wave-rest, color-mix(in srgb, var(--pri) 26%, transparent)); min-width: 0; }
  .line { position: relative; height: 30px; } .rest, .done { position: absolute; inset: 0 2px; overflow: hidden; border-radius: 4px; } .rest i { position: absolute; left: 9px; right: -9px; top: 12.5px; height: 5px; border-radius: 9px; background: var(--under); }
  .win { position: absolute; inset: 0 7px 0 -7px; overflow: hidden; } .back { position: absolute; inset: 0; } .run { position: absolute; left: 7px; top: 4px; animation: run 1.5s linear infinite paused; } .moves .run { animation-play-state: running; } @keyframes run { to { transform: translateX(-40px); } }
  svg { display: block; overflow: visible; transform: scaleY(0.12); opacity: 0; transition: transform 460ms cubic-bezier(0.2, 0, 0, 1), opacity 120ms 300ms; } .moves svg { transform: none; opacity: 1; transition-delay: 0ms; } .flat { position: absolute; left: 0; right: 0; top: 12.5px; height: 5px; border-radius: 9px; background: var(--ink); transition: opacity 160ms 260ms; } .moves .flat { opacity: 0; transition-delay: 0ms; } path { fill: none; stroke: var(--ink); stroke-width: 5; stroke-linecap: round; vector-effect: non-scaling-stroke; }
  .hold { position: absolute; inset: 0 2px; pointer-events: none; } .hold i { position: absolute; left: -2.5px; top: 2px; width: 5px; height: 26px; border-radius: 9px; background: var(--ink); transition: scale 260ms var(--spatial-fast); } .line:hover .hold i { scale: 1 1.15; } .held .hold i { scale: 0.7 1.35; }
  .pull { position: absolute; inset: 0; --slider-rest: transparent; --slider-fill: transparent; } .pull > :global(.slider) { height: 100%; } .idle .hold, .idle .done { display: none; }
  .times { display: flex; justify-content: space-between; font-size: 0.85em; font-weight: 640; font-variant-numeric: tabular-nums; } :global(.still) .run { animation: none; }
</style>
