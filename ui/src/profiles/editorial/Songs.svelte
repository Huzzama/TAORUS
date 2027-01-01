<script lang="ts">
  import type { Item } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { clock, isTrack } from '../../lib/format';
  import type { Reorder } from '../../lib/reorder.svelte';
  import Bars from '../../kit/Bars.svelte';
  import Links from '../../kit/Links.svelte';
  import RowTools from '../../kit/RowTools.svelte';
  // Songs as a list to use, not to look at. `by`: whose record it is, so that a name is only written where it differs.
  let { items, by = null, playlist = null, drag = null, double = false, from = 0 }: { items: Item[]; by?: string | null; playlist?: Item | null; drag?: Reorder | null; double?: boolean; from?: number } = $props();
  const who = (i: Item) => i.artists.map((a) => a.name).join(', ') || i.subtitle;
</script>

<ol data-rows class={{ double }} style:--half={Math.ceil(items.length / 2)}>
  {#each items as i, k (k + i.id)}
    <li class={[playlist && drag?.mark(k), { now: app.isNow(i), held: !!playlist && drag?.from === k, off: !i.play }]} data-row={k} oncontextmenu={(e) => app.openMenu(e, { item: i, index: k, playlist })}>
      <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" aria-current={app.isNow(i) ? 'true' : undefined} disabled={isTrack(i) && !i.play} onclick={() => app.activate(i)}></button>
      <span class="n">{#if app.isNow(i) && app.playing}<Bars />{:else}{from + k + 1}{/if}</span>
      <span class="names"><span class="name">{i.title}</span>{#if who(i) && who(i) !== by}<span class="clip who"><Links item={i} /></span>{/if}</span>
      <RowTools item={i} index={k} {playlist} {drag} />
      <span class="time">{clock(i.duration)}</span>
    </li>
  {/each}
</ol>

<style>
  ol { animation: come 380ms cubic-bezier(0.16, 1, 0.3, 1) backwards; } @keyframes come { from { opacity: 0; transform: translateY(var(--far)); } }
  .double { display: grid; grid-template: repeat(var(--half), auto) / minmax(0, 1fr) minmax(0, 1fr); grid-auto-flow: column; column-gap: clamp(28px, 3cqw, 64px); }
  li { position: relative; display: grid; grid-template-columns: 2.1em minmax(0, 1fr) auto 3.2em; align-items: center; min-height: 48px; border-bottom: 1px solid color-mix(in srgb, currentColor 16%, transparent); font-size: clamp(16px, 0.82cqw, 21px); font-weight: 520; }
  .hit { position: absolute; inset: 0; } .hit:focus-visible { outline-offset: -2px; }
  li:hover { background: var(--hover); }
  .n, .time { font: 400 0.9em/1 'Courier Prime', monospace; color: var(--soft); }
  .time { grid-column: 4; text-align: right; } li > :global(.tools) { grid-column: 3; grid-row: 1; }
  .names { display: grid; min-width: 0; padding: 6px 0; pointer-events: none; }
  /* A long name takes a second line before it is cut. */
  .name { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; line-height: 1.25; }
  .who { font-size: 0.82em; font-weight: 420; color: var(--soft); } .who :global(button) { pointer-events: auto; position: relative; }
  /* What plays is heavier and has a bar at its edge, so it is not told by colour alone. */
  .now { font-weight: 760; } .now::before { content: ''; position: absolute; left: -14px; top: 10px; bottom: 10px; width: 5px; background: currentColor; }
  .off { opacity: 0.45; } .held { opacity: 0.4; }
  .before { box-shadow: 0 -2px currentColor; } .after { box-shadow: 0 2px currentColor; }
  li > :global(.tools) { z-index: 1; }
  /* The signs take no room from the name until somebody comes near. */
  @media (hover: hover) { li:not(:hover, :focus-within) > :global(.tools:not(.keep)) { display: none; } }
</style>
