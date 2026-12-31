<script lang="ts">
  import type { LibrarySection } from '../../../shared';
  import { app } from '../lib/app.svelte';
  import Icon from './Icon.svelte';
  // The parts of a collection, as this provider has them.
  const NAMES: Record<LibrarySection, string> = { playlists: 'Playlists', tracks: 'Songs', albums: 'Albums', artists: 'Artists', mixes: 'Mixes', recent: 'Recently played', videos: 'Videos' };
  const now = $derived(app.route.view === 'library' ? app.route.section : null);
</script>

<div class="tabs">
  {#each app.provider.info.library as s}
    <button aria-pressed={now === s} onclick={() => app.go({ view: 'library', section: s })}>{NAMES[s]}</button>
  {/each}
  {#if now === 'playlists' && app.offers('playlists')}
    <button class="new" onclick={() => (app.dialog = { kind: 'create', item: null })}><Icon name="plus" size={18} />New playlist</button>
  {/if}
</div>

<style>
  .tabs { display: flex; flex-wrap: wrap; gap: 8px; }
  button { padding: 8px 14px; border-radius: 8px; background: var(--hover); font-size: 14px; font-weight: 600; }
  button:hover { background: var(--selected); }
  button[aria-pressed='true'] { background: var(--action); color: var(--on-action); }
  .new { display: flex; align-items: center; gap: 6px; margin-left: auto; background: none; border: 1px solid var(--line, #ffffff2e); }
</style>
