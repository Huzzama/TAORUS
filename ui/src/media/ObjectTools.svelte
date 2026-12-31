<script lang="ts">
  import type { MediaFormat } from '../../../shared';
  import { app } from '../lib/app.svelte';
  import Icon from '../kit/Icon.svelte';
  import { keys } from './hands';
  import type { Paper } from './objects/common';
  import { reversed } from './objects/turns';
  import { shelf } from './shelf.svelte';
  // The buttons for the album object, as the default interfaces have them. A profile with its own
  // must offer the same actions, because not everybody can use the object itself.
  let { quiet = false, large = false }: { quiet?: boolean; large?: boolean } = $props();

  const WORDS = {
    vinyl: { take: 'Take out', back: 'Put back', open: 'Open sleeve', close: 'Close sleeve', turn: 'Turn sleeve', flip: 'Turn record' },
    cd: { take: 'Take out', back: 'Put back', open: 'Open case', close: 'Close case', turn: 'Turn case', flip: 'Turn disc' },
    cassette: { take: 'Take out', back: 'Put back', open: 'Open case', close: 'Close case', turn: 'Turn case', flip: 'Turn cassette' },
  };
  const PAPER: Record<Paper, string> = { poster: 'Poster', photos: 'Photobook', booklet: 'Booklet' };
  const w = $derived(WORDS[shelf.format]), pose = $derived(shelf.pose);
  const NAMES: Record<MediaFormat, string> = { auto: 'Automatic', vinyl: 'Vinyl', cd: 'CD', cassette: 'Cassette' };
</script>

<div class={['tools', { quiet }]} role="toolbar" aria-label="Album" tabindex="-1" onkeydown={keys}>
  {#if pose.extra}
    {#if pose.paper !== 'poster'}
      <button class="round" aria-label="Previous page" disabled={pose.page === 0} onclick={() => shelf.page(-1)}><Icon name="back" size={20} /></button>
      <span class="count" role="status">{pose.page + 1} of {shelf.pages}</span>
      <button class="round" aria-label="Next page" disabled={pose.page === shelf.pages - 1} onclick={() => shelf.page(1)}><Icon name="forward" size={20} /></button>
    {/if}
    {#if pose.paper === 'booklet'}{#if shelf.about}<button onclick={() => shelf.find('story')}>This song</button>{/if}{#if app.offers('lyrics') && !shelf.entry?.release.virtual}<button onclick={() => shelf.find('lyrics')}>Lyrics</button>{/if}{/if}
    {#each shelf.papers as p (p)}{#if p !== pose.paper}<button onclick={() => shelf.extra(p)}>{PAPER[p]}</button>{/if}{/each}
    <button onclick={() => shelf.extra()}>Put away</button>
  {:else}
    <button onclick={shelf.take}>{pose.out ? w.back : w.take}</button>
    <button onclick={shelf.open}>{pose.open ? w.close : w.open}</button>
    <button aria-pressed={reversed(pose.turned)} onclick={() => shelf.turn()}>{w.turn}</button>
    <button aria-pressed={reversed(pose.flipped)} onclick={() => shelf.flip()}>{w.flip}</button>
    {#each shelf.papers as p (p)}<button onclick={() => shelf.extra(p)}>{PAPER[p]}</button>{/each}
    <select aria-label="Format" value={app.settings.media.format} onchange={(e) => app.save({ media: { format: e.currentTarget.value as MediaFormat } })}>
      {#each Object.entries(NAMES) as [v, name]}<option value={v}>{name}</option>{/each}
    </select>
    {#if !large}<button class="round" aria-label="Full screen" title="Full screen (F)" onclick={() => app.setFullscreen(true)}><Icon name="expand" size={20} /></button>{/if}
  {/if}
</div>

<style>
  .tools { transition: opacity 160ms ease-out; }
  .quiet:not(:focus-within) { opacity: 0; pointer-events: none; }
  .tools { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 2px; min-height: 40px; margin-top: 8px; color: var(--tools, #dcdad6); font-size: 14px; }
  .tools button, .tools select { padding: 9px; border-radius: 8px; font: inherit; font-weight: 600; color: inherit; background: transparent; border: 0; }
  .tools select { appearance: none; text-decoration: underline; text-decoration-color: currentColor; text-underline-offset: 4px; }
  .tools select option { background: #1d1c1b; color: #fff; }
  .tools button:hover:not(:disabled), .tools select:hover { background: var(--tools-hover, #ffffff1f); color: var(--tools-on, #fff); }
  .tools button[aria-pressed='true'] { background: var(--tools-hover, #ffffff24); color: var(--tools-on, #fff); }
  .tools button:disabled { opacity: 0.35; }
  .round { display: grid; padding: 9px; }
  .count { min-width: 5.5em; text-align: center; font-variant-numeric: tabular-nums; }
</style>
