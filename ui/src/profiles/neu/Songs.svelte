<script lang="ts">
  import type { Item } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { clock, isTrack } from '../../lib/format';
  import type { Reorder } from '../../lib/reorder.svelte';
  import Links from '../../kit/Links.svelte';
  import RowTools from '../../kit/RowTools.svelte';
  // Songs as long keys that lie flush with the surface. The one under the pointer comes up, and the one that plays is down.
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
  li { position: relative; isolation: isolate; display: grid; grid-template-columns: 2.6em minmax(0, 1fr) auto 3.4em; align-items: center; min-height: 58px; margin: 0 -18px; padding: 0 18px; border-radius: 20px; font-size: clamp(16.5px, 0.98cqw, 23px); }
  li::before, li::after { content: ''; position: absolute; z-index: -1; inset: 3px 0; border-radius: inherit; opacity: 0; transition: opacity 180ms; pointer-events: none; } li::before { background: var(--face); box-shadow: var(--up-s); } li::after { background: var(--floor); box-shadow: var(--in-s); }
  .hit { position: absolute; inset: 3px 0; border-radius: inherit; } .hit:focus-visible { outline: 2px solid var(--ink); outline-offset: -3px; }
  .n, .time { font-size: 0.88em; font-weight: 560; font-variant-numeric: tabular-nums; color: var(--soft); } .time { grid-column: 4; text-align: right; } li > :global(.tools) { grid-column: 3; grid-row: 1; z-index: 1; }
  .names { display: grid; min-width: 0; padding: 8px 0; pointer-events: none; } .name { font-weight: 640; line-height: 1.24; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; } .who { font-size: 0.88em; color: var(--soft); } .who :global(button) { pointer-events: auto; position: relative; }
  .now::after, li:has(.hit:active:not(:disabled))::after { opacity: 1; } .now .name, .now .n { color: var(--live); } .off { opacity: 0.55; } .held { opacity: 0.4; } .before { box-shadow: 0 -3px var(--live); } .after { box-shadow: 0 3px var(--live); }
  @media (hover: hover) { li:hover:not(.now, :has(.hit:active))::before { opacity: 1; } li:not(:hover, :focus-within) > :global(.tools:not(.keep)) { display: none; } }
</style>
