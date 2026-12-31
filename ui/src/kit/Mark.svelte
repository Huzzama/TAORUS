<script lang="ts">
  let { size = 28 }: { size?: number } = $props();
</script>

<!-- The TAORUS mark: a ring under two horns. -->
<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.900" aria-hidden="true">
  <circle cx="12" cy="15.500" r="6" /><path d="M4.300 2.800a8 8 0 0 0 15.400 0" />
</svg>

<style>svg { display: block; flex: none; }</style>
