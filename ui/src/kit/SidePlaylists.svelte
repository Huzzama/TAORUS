<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Item } from '../../../shared';
  import { app } from '../lib/app.svelte';
  // The listener's own playlists beside the page. Profiles decide how a row looks.
  let { row }: { row: Snippet<[Item]> } = $props();
  const open = $derived(app.route.view === 'open' ? app.route.item.id : '');
</script>

{#each app.playlists as p, k (k + p.id)}
  <button class={{ here: !app.nowPlaying && open === p.id }} aria-current={!app.nowPlaying && open === p.id ? 'page' : undefined} title={p.title} onclick={() => app.go({ view: 'open', item: p })} ondblclick={() => app.play(p)} oncontextmenu={(e) => app.openMenu(e, { item: p })}>{@render row(p)}</button>
{/each}

<style>
  button { display: flex; align-items: center; gap: 12px; width: 100%; min-width: 0; padding: 7px 12px; border-radius: 8px; text-align: left; }
  button:hover, .here { background: var(--hover); }
</style>
