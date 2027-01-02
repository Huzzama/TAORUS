<script lang="ts">
  import type { Item } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { clock, isTrack } from '../../lib/format';
  import type { Reorder } from '../../lib/reorder.svelte';
  import Links from '../../kit/Links.svelte';
  import RowTools from '../../kit/RowTools.svelte';
  import { look } from './look.svelte';
  // Songs as a list to use. What plays lies under a pane of glass, and a second pane follows the pointer.
  let { items, by = null, playlist = null, drag = null }: { items: Item[]; by?: string | null; playlist?: Item | null; drag?: Reorder | null } = $props();
  const who = (i: Item) => i.artists.map((a) => a.name).join(', ') || i.subtitle;
</script>

<ol data-rows onpointerleave={() => (look.focus = null)}>
  {#each items as i, k (k + i.id)}
    <li class={[playlist && drag?.mark(k), { now: app.isNow(i), held: !!playlist && drag?.from === k, off: !i.play }]} data-row={k} data-playing={app.isNow(i) ? '' : undefined} onpointerenter={(e) => (look.focus = e.currentTarget)} oncontextmenu={(e) => app.openMenu(e, { item: i, index: k, playlist })}>
      <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" aria-current={app.isNow(i) ? 'true' : undefined} disabled={isTrack(i) && !i.play} onclick={() => app.activate(i)}></button>
      <span class="n">{k + 1}</span>
      <span class="names"><span class="name">{i.title}</span>{#if who(i) && who(i) !== by}<span class="clip who"><Links item={i} /></span>{/if}</span>
      <RowTools item={i} index={k} {playlist} {drag} />
      <span class="time">{clock(i.duration)}</span>
    </li>
  {/each}
</ol>

<style>
  li { position: relative; display: grid; grid-template-columns: 2.7em minmax(0, 1fr) auto 3.4em; align-items: center; min-height: 56px; margin: 0 -14px; padding: 0 16px 0 14px; border-radius: 28px; font-size: clamp(17px, 0.98cqw, 23px); }
  li + li::before { content: ''; position: absolute; inset: 0 14px auto; height: 1px; background: var(--line); }
  .hit { position: absolute; inset: 0; border-radius: inherit; } .hit:focus-visible { outline-offset: -4px; }
  .n, .time { font: 400 0.84em/1 'Geist Mono', monospace; letter-spacing: -0.03em; color: var(--soft); } .time { grid-column: 4; text-align: right; } li > :global(.tools) { grid-column: 3; grid-row: 1; z-index: 1; }
  .names { display: grid; min-width: 0; padding: 7px 0; pointer-events: none; } .name { font-weight: 600; letter-spacing: -0.015em; line-height: 1.22; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
  .who { font-size: 0.86em; color: var(--soft); } .who :global(button) { pointer-events: auto; position: relative; }
  .now .name { font-weight: 760; } .now .n { color: var(--ink); font-weight: 400; }
  .off { opacity: 0.5; } .held { opacity: 0.4; } .before { box-shadow: 0 -3px var(--spot); } .after { box-shadow: 0 3px var(--spot); }
  @media (hover: hover) { li:not(:hover, :focus-within) > :global(.tools:not(.keep)) { display: none; } }
</style>
