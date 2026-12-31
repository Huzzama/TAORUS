<script lang="ts">
  import { saveLabel } from '../lib/format';
  import type { Item } from '../../../shared';
  import { app } from '../lib/app.svelte';
  import { getContext } from 'svelte';
  import Icon, { type IconName } from './Icon.svelte';
  let { item, size = 20 }: { item: Item; size?: number } = $props();
  const on = $derived(app.isSaved(item));
  /** Off and on. A profile may keep things with another sign than a heart. */
  const [off, full] = getContext<[IconName, IconName] | undefined>('keep') ?? ['heart', 'heartFull'];
</script>

{#if app.canSave(item)}
  <button type="button" class={['save', { on }]} aria-label="{saveLabel(app.provider.info.id, item, on)}: {item.title}" aria-pressed={on} title={saveLabel(app.provider.info.id, item, on)} onclick={(e) => { e.stopPropagation(); void app.toggleSave(item); }}>
    <Icon name={on ? full : off} {size} />
  </button>
{/if}

<style>
  .save { padding: 8px; border-radius: 50%; }
  .save:hover { background: var(--hover); }
  .on { color: var(--accent); }
</style>
