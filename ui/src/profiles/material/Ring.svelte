<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { ring } from './shapes';
  import { still } from './look.svelte';
  // The same line around a record: it has waves while there is music and is round when there is none.
  let { waves = 36, thick = 2, flat = false }: { waves?: number; thick?: number; flat?: boolean } = $props();
  const RADIUS = 97 - 0.6, on = $derived(app.playing && !flat && !still()), path = $derived(ring(waves, RADIUS - 1, on ? 0.95 : 0));
  let part = $state(0), from = { at: 0, when: 0 };
  $effect(() => { from = { at: app.shown, when: performance.now() }; if (!app.playing || app.held !== null) part = app.playback.duration ? Math.min(1, app.shown / app.playback.duration) : 0; });
  $effect(() => {
    if (!app.playing || app.held !== null) return;
    // As many steps as can be seen: about one point of the line each.
    const go = () => { const long = app.playback.duration; part = long ? Math.min(1, (from.at + (performance.now() - from.when) / 1000) / long) : 0; }, beat = setInterval(go, 90);
    return () => clearInterval(beat);
  });
</script>

<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r={RADIUS - 1} stroke-width={thick * 0.7} /><path d={path} pathLength="1" stroke-width={thick} stroke-dasharray="1 2" stroke-dashoffset={1 - part} style:opacity={part > 0.002 ? 1 : 0} /></svg>

<style>svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; } circle, path { fill: none; stroke: var(--wave, var(--pri)); stroke-linecap: round; } circle { opacity: 0.28; } path { transition: d 400ms; }</style>
