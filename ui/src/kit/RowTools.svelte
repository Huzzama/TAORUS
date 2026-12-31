<script lang="ts">
  import type { Item } from '../../../shared';
  import { app } from '../lib/app.svelte';
  import type { Reorder } from '../lib/reorder.svelte';
  import Icon from './Icon.svelte';
  import SaveButton from './SaveButton.svelte';
  // The end of a row: save, more, and a grip where the order can be changed.
  let { item, index, playlist = null, drag = null }: { item: Item; index: number; playlist?: Item | null; drag?: Reorder | null } = $props();
</script>

<span class={['tools', { keep: app.isSaved(item) && app.canSave(item) }]}>
  <SaveButton {item} />
  <button class="dots" aria-label="More for {item.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item, index, playlist })}><Icon name="more" size={20} /></button>
  {#if drag}<button class="dots grip" tabindex="-1" aria-hidden="true" onpointerdown={(e) => drag.start(e, index)} onpointermove={drag.move} onpointerup={drag.end} onpointercancel={drag.cancel}><Icon name="grip" size={20} /></button>{/if}
</span>

<style>
  .tools { display: flex; align-items: center; justify-content: flex-end; position: relative; color: var(--muted); }
  .tools :global(button:hover) { color: var(--text, #fff); }
  .tools :global(button) { opacity: 0; }
  .dots { padding: 8px; border-radius: 50%; }
  .dots:hover { background: var(--hover); }
  .grip { cursor: grab; touch-action: none; }
  :global([data-row]:hover) .tools :global(button), .tools :global(button:focus-visible), .tools :global(.save.on) { opacity: 1; }
  /* Without a mouse there is no hover to reveal them. */
  @media (hover: none), (max-width: 760px) {
    .dots { opacity: 1; }
    .tools :global(.save:not(.on)) { display: none; }
  }
</style>
