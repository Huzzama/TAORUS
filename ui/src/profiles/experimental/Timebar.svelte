<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { controls } from '../../lib/controls';
  import Slider from '../../kit/Slider.svelte';
  import { bars } from './sign';
  // The song as a strip of bars, and the line on which it is played. Each song has its own strip, made from its name.
  const c = controls(app), d = $derived(bars(app.current ? app.current.title + app.current.artists.map((a) => a.name).join() : 'taorus'));
  const part = $derived(app.playback.duration ? Math.min(1, app.shown / app.playback.duration) : 0);
</script>

<div class={['bar', { held: app.held !== null }]} data-stage="progress" style:--part={part}>
  {#key d}<svg viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true"><path {d} /></svg><svg class="done" viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true"><path {d} /></svg>{/key}
  <i></i><Slider {...c.position()} />
</div>

<style>
  .bar { position: relative; height: var(--bar-high, 30px); --slider-rest: transparent; --slider-fill: transparent; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; animation: shuffle 300ms steps(3) backwards; } @keyframes shuffle { from { transform: scaleX(0.6); } }
  svg { fill: color-mix(in srgb, currentColor 34%, transparent); } .done { fill: var(--done, currentColor); clip-path: inset(0 calc((1 - var(--part)) * 100%) 0 0); }
  i { position: absolute; top: -5px; bottom: -5px; left: calc(var(--part) * 100%); width: 4px; margin-left: -2px; background: var(--done, currentColor); pointer-events: none; transition: width 120ms, top 120ms, bottom 120ms; } .held i { width: 10px; margin-left: -5px; top: -9px; bottom: -9px; }
  .bar > :global(.slider) { position: absolute; inset: 0; height: 100%; }
  :global(.still) svg { animation: none; }
</style>
