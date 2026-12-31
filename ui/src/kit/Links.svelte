<script lang="ts">
  import type { Item } from '../../../shared';
  import { app } from '../lib/app.svelte';
  // Artist names, each leading to its page where the provider gives one.
  let { item }: { item: Item } = $props();
</script>

{#if item.artists.length}
  {#each item.artists as a, i}{#if i}{', '}{/if}{#if a.id}<button onclick={() => app.openLink(a, 'artist')}>{a.name}</button>{:else}{a.name}{/if}{/each}
{:else}{item.subtitle}{/if}

<style>
  button { display: inline; }
  button:hover { text-decoration: underline; text-underline-offset: 2px; }
</style>
