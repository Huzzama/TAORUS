<script lang="ts">
  import type { Item } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { clock, isTrack } from '../../lib/format';
  import type { Reorder } from '../../lib/reorder.svelte';
  import Links from '../../kit/Links.svelte';
  import RowTools from '../../kit/RowTools.svelte';
  // Songs as a list to use. What plays is a solid bar. `by`: whose record it is, so that a name is only written where it differs.
  let { items, by = null, playlist = null, drag = null, from = 0 }: { items: Item[]; by?: string | null; playlist?: Item | null; drag?: Reorder | null; from?: number } = $props();
  const who = (i: Item) => i.artists.map((a) => a.name).join(', ') || i.subtitle;
</script>

<ol data-rows>
  {#each items as i, k (k + i.id)}
    <li class={[playlist && drag?.mark(k), { now: app.isNow(i), held: !!playlist && drag?.from === k, off: !i.play }]} data-row={k} oncontextmenu={(e) => app.openMenu(e, { item: i, index: k, playlist })}>
      <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" aria-current={app.isNow(i) ? 'true' : undefined} disabled={isTrack(i) && !i.play} onclick={() => app.activate(i)}></button>
      <span class="n">{from + k + 1}</span>
      <span class="names"><span class="name">{i.title}</span>{#if who(i) && who(i) !== by}<span class="clip who"><Links item={i} /></span>{/if}</span>
      <RowTools item={i} index={k} {playlist} {drag} />
      <span class="time">{clock(i.duration)}</span>
    </li>
  {/each}
</ol>

<style>
  li { position: relative; display: grid; grid-template-columns: 1.55em minmax(0, 1fr) auto 3.1em; align-items: center; min-height: 54px; padding: 0 10px 0 0; border-top: 2px solid currentColor; font-size: clamp(17px, 0.95cqw, 22px); }
  .hit { position: absolute; inset: 0; } .hit:focus-visible { outline-offset: -4px; } li:hover:not(.now) { background: var(--hover); }
  .n { font: 900 2em/1 'Big Shoulders Variable', sans-serif; transition: translate 140ms cubic-bezier(0.2, 0.9, 0.1, 1); } li:hover .n { translate: 5px 0; }
  .time { grid-column: 4; text-align: right; font: 400 0.84em/1 'Geist Mono', monospace; letter-spacing: -0.03em; } li > :global(.tools) { grid-column: 3; grid-row: 1; z-index: 1; }
  .names { display: grid; min-width: 0; padding: 7px 0 7px 12px; pointer-events: none; }
  .name { font-weight: 660; line-height: 1.22; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
  .who { font-size: 0.86em; } .who :global(button) { pointer-events: auto; position: relative; }
  .now { background: var(--bar, currentColor); } .now > * { color: var(--on-bar, #151517); } .now .n { padding-left: 8px; } .now { --muted: var(--on-bar); --soft: var(--on-bar); --accent: var(--on-bar); --hover: color-mix(in srgb, var(--on-bar) 20%, transparent); }
  .off { opacity: 0.5; } .held { opacity: 0.4; } .before { box-shadow: 0 -4px currentColor; } .after { box-shadow: 0 4px currentColor; }
  @media (hover: hover) { li:not(:hover, :focus-within) > :global(.tools:not(.keep)) { display: none; } }
</style>
