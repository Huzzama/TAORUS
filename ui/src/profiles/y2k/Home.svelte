<script lang="ts">
  import type { Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { detail, isTrack } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import { look } from './look.svelte';
  import Mix from './Mix.svelte';
  import Shelf from './Shelf.svelte';
  import { HOLES } from './stage/objects';
  // Home: a web holds the first records that the service shows today. Everything it shows follows below.
  let { page, wide, tall }: { page: Page; wide: number; tall: number } = $props();
  const place = app.route, hour = new Date().getHours(), word = hour < 5 || hour >= 18 ? 'Tonight' : hour < 12 ? 'Morning' : 'Today';
  const first = $derived.by(() => { const seen = new Set<string>(); return page.sections.flatMap((s) => s.items).filter((i) => i.artwork && i.kind !== 'artist' && !seen.has(i.artwork) && seen.add(i.artwork)).slice(0, HOLES.length); });
  /** A narrow window has no room for both: the web then stands under the word. */
  const narrow = $derived(wide < 940 || wide < tall), s = $derived(narrow ? Math.min(wide / 1000, tall / 1300) : Math.min(tall / 1080, wide / 1760));
  const x = $derived(narrow ? wide * 0.47 : wide - 745 * s), y = $derived(narrow ? tall * 0.475 : tall / 2);
  let hero = $state<HTMLElement>();
  $effect(() => {
    const el = hero, [X, Y, scale] = [x, y, s];
    if (app.route === place && el) look.metal = { web: { name: 'web', at: () => { const r = el.getBoundingClientRect(); return r.bottom < -200 ? null : { x: r.left + X, y: r.top + Y, scale }; } } };
  });
  /** Where the names stand, from the middle of the web, and on which side of the cover their line begins. */
  const LABEL = [[462, -392], [462, -150], [462, 196], [-560, 190], [330, 452]] as const;
</script>

<div class="hero" bind:this={hero}>
  <div class="word"><Mix text={word} width={narrow ? wide * 0.9 : Math.max(200, x - 430 * s)} height={narrow ? tall * 0.2 : tall * 0.5} /></div>
  {#each first as i, n (i.id)}
    {const [hx, hy, hole] = $derived(HOLES[n])}{const size = $derived(hole * 0.84)}
    <div class="held" style="left: {x + hx * s - (size * s) / 2}px; top: {y + hy * s - (size * s) / 2}px; width: {size * s}px; --n: {n}">
      <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)} oncontextmenu={(e) => app.openMenu(e, { item: i })}></button><Artwork item={i} size={480} />
    </div>
    {#if !narrow}
      {const [lx, ly] = $derived(LABEL[n])}{const from = $derived(lx > hx ? hx + size / 2 : hx - size / 2)}{const to = $derived(lx > hx ? lx - 12 : lx + 210)}
      <svg style="left: {x}px; top: {y}px" aria-hidden="true"><path d="M{from * s} {hy * s}L{((from + to) / 2) * s} {ly * s + 16}H{to * s}" fill="none" stroke="currentColor" stroke-width="1.4" /></svg>
      <button class="label" style="left: {x + lx * s}px; top: {y + ly * s}px; max-width: {Math.max(150, lx > hx ? wide - x - lx * s - 20 : 205 * s)}px; --n: {n}" tabindex="-1" aria-hidden="true" onclick={() => app.activate(i)}><span class="clip name" dir="auto">{i.title}</span><span class="clip">{i.subtitle || detail(i)}</span></button>
    {/if}
  {/each}
</div>
<div class="rest">{#each page.sections as sec, n (n + sec.title)}{#if sec.items.length}<Shelf section={sec} />{/if}{/each}
  {#if page.more}<button class="more" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}</div>

<style>
  .hero { position: relative; height: 100cqh; min-height: 560px; overflow: hidden; background: radial-gradient(50cqw 60cqh at 100% 0, color-mix(in srgb, var(--accent) 30%, transparent), transparent), radial-gradient(40cqw 50cqh at 0 100%, #ffc9e680, transparent); }
  .word { position: absolute; left: var(--edge); top: calc(var(--head) + 4cqh); }
  .held { position: absolute; animation: held 620ms calc(160ms + var(--n) * 60ms) cubic-bezier(0.22, 0.8, 0.2, 1) backwards; } @keyframes held { from { opacity: 0; transform: scale(calc(1 - var(--far-n) * 0.3)); } }
  .hit { position: absolute; inset: 0; z-index: 1; }
  svg { position: absolute; overflow: visible; width: 1px; height: 1px; pointer-events: none; animation: late 300ms 620ms backwards; } @keyframes late { from { opacity: 0; } }
  .label { position: absolute; display: grid; text-align: left; line-height: 1.25; font-size: clamp(14px, 1cqw, 18px); animation: late 300ms calc(500ms + var(--n) * 50ms) backwards; } .label > span { padding: 0 7px; text-shadow: 0 0 5px var(--ground), 0 0 5px var(--ground), 0 0 10px var(--ground); justify-self: start; max-width: 100%; } .name { font-weight: 840; font-size: clamp(17px, 1.3cqw, 25px); } .label:hover .name { text-shadow: none; background: var(--accent); color: var(--on-accent); }
  .rest { display: grid; grid-template-columns: minmax(0, 1fr); gap: 60px; padding: 40px var(--edge) calc(300px * var(--dock)); }
  .more { justify-self: start; padding: 10px 24px; font-weight: 800; background: var(--accent); color: var(--on-accent); }
</style>
