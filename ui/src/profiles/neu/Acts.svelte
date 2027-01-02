<script lang="ts">
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import type { PageDesk } from '../../lib/pageview.svelte';
  import Icon from '../../kit/Icon.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  // What can be done with a record or an artist: a dome that is lit from below, and small keys beside it.
  let { item, page, desk, start, shuffle = false }: { item: Item; page: Page | null; desk: PageDesk; start: boolean; shuffle?: boolean } = $props();
  const here = $derived(!!page && desk.playsHere(page));
</script>

<div class="acts">
  {#if page && start}<button class={['go', { here }]} onclick={() => desk.press(page)}><Icon name={here ? 'pause' : 'play'} size={24} />{here ? 'Pause' : 'Play'}</button>{/if}
  {#if page && start && shuffle && app.shuffles(item)}<button class="key round" aria-label="Shuffle {item.title}" title="Shuffle" onclick={() => desk.start(page, true)}><Icon name="shuffle" size={20} /></button>{/if}
  {#if page}<span class="key round"><SaveButton {item} size={20} /></span><button class="key round" aria-label="More for {item.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item })}><Icon name="more" size={20} /></button>{/if}
</div>

<style>
  .acts { display: flex; align-items: center; gap: 18px; --row: 56px; } .acts .round { width: 56px; height: 56px; } .acts .round :global(.save) { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; }
  .go { position: relative; isolation: isolate; display: flex; align-items: center; gap: 11px; height: 64px; padding: 0 34px 0 26px; margin-right: 4px; border-radius: 99px; color: var(--on); font-size: 20px; font-weight: 720; background: linear-gradient(145deg, color-mix(in srgb, var(--spot) 82%, #fff), var(--spot) 60%); box-shadow: -5px -5px 12px var(--hi), 7px 9px 20px color-mix(in srgb, var(--spot) 42%, var(--lo)), inset 1px 1px 2px #ffffff8c, inset -2px -3px 5px #0000002e; transition: scale 160ms; }
  .go::after { content: ''; position: absolute; z-index: -1; inset: 0; border-radius: inherit; background: var(--spot); box-shadow: inset 5px 6px 12px #00000059, inset -3px -3px 7px #ffffff4d; opacity: 0; transition: opacity 150ms; } .go:is(.here, :active)::after { opacity: 1; } .go:active { scale: 0.98; } .go:focus-visible { outline: 2px solid var(--ink); outline-offset: 4px; }
</style>
