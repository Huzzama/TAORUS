<script lang="ts">
  import type { Item } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { clock, isTrack } from '../../lib/format';
  import type { Reorder } from '../../lib/reorder.svelte';
  import Links from '../../kit/Links.svelte';
  import RowTools from '../../kit/RowTools.svelte';
  // Songs as one list of connected rows. The one that plays is round all over and wears the strong colour.
  let { items, by = null, playlist = null, drag = null }: { items: Item[]; by?: string | null; playlist?: Item | null; drag?: Reorder | null } = $props();
  const who = (i: Item) => i.artists.map((a) => a.name).join(', ') || i.subtitle;
</script>

<ol data-rows>
  {#each items as i, k (k + i.id)}
    <li class={[playlist && drag?.mark(k), { now: app.isNow(i), held: !!playlist && drag?.from === k, off: !i.play }]} data-row={k} oncontextmenu={(e) => app.openMenu(e, { item: i, index: k, playlist })}>
      <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" aria-current={app.isNow(i) ? 'true' : undefined} disabled={isTrack(i) && !i.play} onclick={() => app.activate(i)}></button>
      <span class="n">{k + 1}</span>
      <span class="names"><span class="name">{i.title}</span>{#if who(i) && who(i) !== by}<span class="clip who"><Links item={i} /></span>{/if}</span>
      <RowTools item={i} index={k} {playlist} {drag} />
      <span class="time">{clock(i.duration)}</span>
    </li>
  {/each}
</ol>

<style>
  ol { display: grid; gap: 3px; } li { position: relative; isolation: isolate; display: grid; grid-template-columns: 2.5em minmax(0, 1fr) auto 3.4em; align-items: center; min-height: 58px; padding: 0 20px 0 18px; border-radius: 6px; background: var(--c2); transition: border-radius 340ms var(--spatial-fast), background-color 180ms; } li:first-child { border-start-start-radius: 24px; border-start-end-radius: 24px; } li:last-child { border-end-start-radius: 24px; border-end-end-radius: 24px; }
  .hit { position: absolute; inset: 0; border-radius: inherit; } .hit:focus-visible { outline: 3px solid var(--focus); outline-offset: -3px; }
  .n { font-size: 1.05em; font-weight: 820; font-stretch: 78%; font-variant-numeric: tabular-nums; color: var(--on-var); } .time { grid-column: 4; text-align: right; font-size: 0.9em; font-weight: 560; font-variant-numeric: tabular-nums; color: var(--on-var); } li > :global(.tools) { grid-column: 3; grid-row: 1; z-index: 1; }
  .names { display: grid; min-width: 0; padding: 9px 0; pointer-events: none; } .name { font-weight: 640; line-height: 1.24; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; } .who { font-size: 0.9em; color: var(--on-var); } .who :global(button) { pointer-events: auto; position: relative; }
  .now { background: var(--pri); color: var(--on-pri); border-radius: 29px !important; --muted: var(--on-pri); --text: var(--on-pri); --accent: var(--on-pri); } .now :is(.n, .time, .who) { color: inherit; } li:has(.hit:active:not(:disabled)) { border-radius: 16px; } .off { opacity: 0.55; } .held { opacity: 0.4; } .before { box-shadow: 0 -3px var(--pri); } .after { box-shadow: 0 3px var(--pri); }
  @media (hover: hover) { li:hover:not(.now) { background: var(--c4); border-radius: 20px; } li:not(:hover, :focus-within) > :global(.tools:not(.keep)) { display: none; } }
</style>
