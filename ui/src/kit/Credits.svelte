<script lang="ts">
  import type { Credit } from '../../../shared';
  import { untrack } from 'svelte';
  import { app } from '../lib/app.svelte';
  import { asError } from '../lib/backend';

  const support = $derived(app.can('credits'));
  const id = $derived(app.current?.id);
  let credits = $state.raw<Credit[] | null>(null), problem = $state<string | null>(null);

  $effect(() => {
    // Only a different song starts a new lookup, not every playback update.
    const item = untrack(() => app.current);
    void id;
    credits = null;
    problem = null;
    if (!item || support.status === 'unavailable') return;
    let stale = false;
    app.credits(item).then((c) => { if (!stale) credits = c; }, (e) => { if (!stale) problem = asError(e).message; });
    return () => { stale = true; };
  });
</script>

{#if support.status === 'unavailable' || problem}
  <p class="quiet">{problem ?? (support.status === 'unavailable' ? support.reason : '')}</p>
{:else if !app.current}
  <p class="quiet">Play a song to see who made it.</p>
{:else if !credits}
  <p class="quiet">Loading credits</p>
{:else}
  <dl>
    {#each credits as c}<div><dt>{c.role}</dt><dd>{c.names.join(', ')}</dd></div>{/each}
  </dl>
{/if}

<style>
  .quiet { color: var(--muted); padding: 16px 12px; }
  dl { margin: 0; padding: 12px; display: grid; gap: 16px; user-select: text; }
  dt { color: var(--muted); font-size: 13px; margin-bottom: 2px; }
  dd { margin: 0; line-height: 1.45; }
</style>
