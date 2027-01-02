<script lang="ts">
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import type { PageDesk } from '../../lib/pageview.svelte';
  import Icon from '../../kit/Icon.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  // What can be done with a record or an artist: one connected group, and the first of it is large.
  let { item, page, desk, start, shuffle = false }: { item: Item; page: Page | null; desk: PageDesk; start: boolean; shuffle?: boolean } = $props();
  const here = $derived(!!page && desk.playsHere(page));
</script>

<div class="acts">
  {#if page && start}<button class={['btn', 'main', 'go', { here }]} onclick={() => desk.press(page)}><Icon name={here ? 'pause' : 'play'} size={28} />{here ? 'Pause' : 'Play'}</button>{/if}
  {#if page && start && shuffle && app.shuffles(item)}<button class="btn icon" aria-label="Shuffle {item.title}" title="Shuffle" onclick={() => desk.start(page, true)}><Icon name="shuffle" size={22} /></button>{/if}
  {#if page}<span class="save"><SaveButton {item} size={22} /></span><button class="btn icon" aria-label="More for {item.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item })}><Icon name="more" size={22} /></button>{/if}
</div>

<style>
  .acts { display: flex; align-items: center; gap: 4px; min-height: 68px; } .acts > .btn, .save :global(.save) { height: 68px; } .acts > .icon, .save :global(.save) { width: 62px; border-radius: 14px; } .acts > :last-child { border-start-end-radius: 34px; border-end-end-radius: 34px; } .acts > .btn:active { border-radius: 12px; }
  .go { padding: 0 34px 0 26px; font-size: 22px; font-weight: 780; font-stretch: 115%; border-radius: 34px 14px 14px 34px; } .go.here { border-radius: 34px; } .save { display: flex; } .save :global(.save) { display: grid; place-items: center; background: var(--sec-c); color: var(--on-sec-c); } .save :global(.save:hover) { background: color-mix(in srgb, var(--on-sec-c) 9%, var(--sec-c)); }
</style>
