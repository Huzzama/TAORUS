<script lang="ts">
  import { app } from '../../lib/app.svelte';
  // The sign of this profile: whatever plays wears a violet disc with a moving wave.
  let { size = 28 }: { size?: number } = $props();
</script>

<span class={['disc', { moving: app.playing && !app.settings.reduceMotion }]} style:width="{size}px" style:height="{size}px" aria-hidden="true">
  {#each [0.5, 0.85, 1, 0.7, 0.45] as h, n}<i style:--h={h} style:animation-delay="{n * -170}ms"></i>{/each}
</span>

<style>
  .disc { display: flex; align-items: center; justify-content: center; gap: 6%; border-radius: 50%; background: var(--action); }
  i { width: 7%; height: calc(46% * var(--h)); min-width: 2px; border-radius: 9px; background: #fff; }
  .moving i { animation: wave 620ms ease-in-out infinite alternate; }
  @keyframes wave { from { transform: scaleY(0.45); } to { transform: scaleY(1.15); } }
  @media (prefers-reduced-motion: reduce) { .moving i { animation: none; } }
</style>
