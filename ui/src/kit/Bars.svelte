<script lang="ts">
  import { app } from '../lib/app.svelte';
  // The sign of the song that plays: four small moving bars in the accent.
  let { size = 14 }: { size?: number } = $props();
</script>

<span class={['bars', { moving: app.playing && !app.settings.reduceMotion }]} style:width="{size}px" style:height="{size}px" aria-hidden="true">
  {#each [0.55, 0.95, 0.4, 0.75] as h, n}<i style:--h={h} style:animation-delay="{n * -230}ms"></i>{/each}
</span>

<style>
  .bars { display: inline-flex; align-items: flex-end; justify-content: space-between; }
  i { width: 17%; height: calc(100% * var(--h)); background: var(--accent); transform-origin: bottom; }
  .moving i { animation: beat 540ms ease-in-out infinite alternate; }
  @keyframes beat { from { transform: scaleY(0.35); } to { transform: scaleY(1.05); } }
  @media (prefers-reduced-motion: reduce) { .moving i { animation: none; } }
</style>
