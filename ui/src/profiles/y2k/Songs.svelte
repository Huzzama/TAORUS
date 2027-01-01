<script lang="ts">
  import type { Item } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { clock, isTrack } from '../../lib/format';
  import type { Reorder } from '../../lib/reorder.svelte';
  import Links from '../../kit/Links.svelte';
  import RowTools from '../../kit/RowTools.svelte';
  // `tall`: every row has the height of one piece of the spine, so that each thorn points at its song.
  let { items, by = null, playlist = null, drag = null, tall = 0 }: { items: Item[]; by?: string | null; playlist?: Item | null; drag?: Reorder | null; tall?: number } = $props();
  const who = (i: Item) => i.artists.map((a) => a.name).join(', ') || i.subtitle;
</script>

<ol data-rows class={{ spine: tall > 0 }} style:--tall="{tall}px">
  {#each items as i, k (k + i.id)}
    <li class={[playlist && drag?.mark(k), { now: app.isNow(i), held: !!playlist && drag?.from === k, off: !i.play }]} data-row={k} style:--n={Math.min(k, 16)} oncontextmenu={(e) => app.openMenu(e, { item: i, index: k, playlist })}>
      {#if tall}<i class="lead"></i>{/if}
      <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" aria-current={app.isNow(i) ? 'true' : undefined} disabled={isTrack(i) && !i.play} onclick={() => app.activate(i)}></button>
      <span class="names"><span class="clip name" dir="auto">{i.title}</span>{#if who(i) && who(i) !== by}<span class="clip who"><Links item={i} /></span>{/if}</span>
      <RowTools item={i} index={k} {playlist} {drag} />
      <span class="time">{clock(i.duration)}</span>
    </li>
  {/each}
</ol>

<style>
  li { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: 12px; min-height: 52px; padding: 0 14px; font-size: 20px; font-weight: 640; animation: come 420ms calc(var(--n) * 20ms) cubic-bezier(0.22, 0.8, 0.2, 1) backwards; } @keyframes come { from { opacity: 0; transform: translateX(var(--far)); } }
  .spine li { height: var(--tall); font-size: clamp(19px, calc(var(--tall) * 0.37), 32px); }
  /* A line leads from the thorn to its song. */
  .lead { position: absolute; left: calc(var(--tall) * -1.15); width: var(--tall); height: 1.5px; background: currentColor; opacity: 0.55; pointer-events: none; }
  ol:not(.spine) li { border-bottom: 1.5px solid color-mix(in srgb, currentColor 26%, transparent); }
  .hit { position: absolute; inset: 0; } .hit:focus-visible { outline-offset: -3px; }
  .names { display: grid; min-width: 0; pointer-events: none; line-height: 1.16; } .who { font-size: 0.62em; font-weight: 560; } .who :global(button) { pointer-events: auto; position: relative; }
  .time { grid-column: 3; font: 500 14px/1 'Martian Mono Variable', monospace; letter-spacing: -0.04em; } li > :global(.tools) { z-index: 1; }
  li::before { content: ''; position: absolute; z-index: -1; inset: 0; clip-path: polygon(0 0, 100% 0, calc(100% - 16px) 100%, 0 100%); } li { z-index: 0; } li:hover::before { background: var(--hover); }
  /* What plays wears the accent and is heavier. */
  li.now::before { background: var(--accent); } .now { color: var(--on-accent); font-weight: 850; padding-right: 26px; } .now .lead { background: var(--accent); height: 3px; opacity: 1; }
  .off { opacity: 0.5; } .held { opacity: 0.4; } .before { box-shadow: 0 -3px currentColor; } .after { box-shadow: 0 3px currentColor; }
  @media (hover: hover) { li:not(:hover, :focus-within) > :global(.tools:not(.keep)) { display: none; } }
</style>
