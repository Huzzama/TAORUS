<script lang="ts">
  import type { Item } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { detail, kindName } from '../../lib/format';
  import { parts } from '../../lib/title';
  import Artwork from '../../kit/Artwork.svelte';
  import { lot, PAIRS, type Pair } from './colour';
  import { dress, measure } from './dress.svelte';
  import { look } from './look.svelte';
  import { number } from './sign';
  import Sign from './Sign.svelte';
  // Home begins as a wall of blocks without gaps. The first thing the service offers leads, four more stand beside it.
  let { items, tall, wide, down, more }: { items: Item[]; tall: number; wide: number; down: number; more: () => void } = $props();
  const route = app.route, high = $derived(wide < tall * 1.05);
  $effect(() => { for (const i of items) measure(i, true); });
  const worn = $derived(items.map((i): Pair => dress(i) ?? lot(number(i.title))));
  $effect(() => { if (app.route === route) look.page = down > tall * 0.72 ? { ...PAIRS[0], field: '#09090a', ink: '#f4f2cc' } : worn[0]; });
  // The player stays beside the cover of the first block.
  $effect(() => { if (app.route === route) look.spot = high || down > tall * 0.72 ? null : { x: 0, w: wide * 0.3417 }; });
  const under = (i: Item) => i.subtitle || detail(i) || kindName(i);
  const name = (i: Item) => parts(i.title).main;
  /** Blocks by their place: their cover stands at the foot, at the head, at the side, or not at all. */
  const KIND = ['foot', 'head', 'side', 'none'];
  // The signs need the real shape of their places.
  const col = $derived(wide / 12), row = $derived(tall / 8);
  const box = $derived(high ? [[wide / 2 - 36, tall * 0.155], [wide / 2 - 36, tall * 0.155], [wide / 2 - 36, tall * 0.155], [wide / 2 - 36, tall * 0.155]] : [[2 * col - 28, Math.max(60, 4 * row - 2 * col - 62)], [2 * col - 28, Math.max(60, 4 * row - 2 * col - 62)], [4 * row - 28, 0.7 * col], [2 * col - 28, 2 * row - 62]]);
</script>

{#if wide && tall}<div class={['front', { high }]} style:height="{tall}px">
  <div class="block lead" style:--field={worn[0].field} style:--ink={worn[0].ink} style:--disc={worn[0].spot} role="group" oncontextmenu={(e) => app.openMenu(e, { item: items[0] })}>
    <button class="hit" data-from={items[0].id} aria-label="Open {items[0].title}" onclick={() => app.activate(items[0])}></button>
    <div class="giant"><Sign text={name(items[0])} seed={items[0].id} width={high ? wide - 56 : col * 8 - 56} height={high ? tall * 0.17 : tall * 0.215} rows={high ? 0 : 1} least={22} arrive /></div>
    <div class="about"><b>{kindName(items[0])} to start with</b><span class="title">{items[0].title}</span><span class="mono">{under(items[0])}</span></div>
    <div class="cover" data-cover><Artwork item={items[0]} size={960} /></div>
  </div>
  {#each items.slice(1) as i, n (i.id)}{const p = $derived(worn[n + 1])}
    <div class={['block', `b${n}`, KIND[n]]} style:--field={p.field} style:--ink={p.ink} style:--disc={p.spot} role="group" oncontextmenu={(e) => app.openMenu(e, { item: i })}>
      <button class="hit" data-from={i.id} aria-label="Open {i.title}" onclick={() => app.activate(i)}></button>
      <div class="name" style:width="{box[n][0]}px" style:--thick="{0.7 * col}px"><Sign text={name(i)} seed={i.id} width={box[n][0]} height={box[n][1]} least={high ? 9 : 8} rows={KIND[n] === 'side' && !high ? 1 : 0} /></div>
      {#if KIND[n] !== 'none'}<div class="cover" data-cover><Artwork item={i} size={480} /></div>{/if}
      <span class="mono clip">{under(i)}</span>
    </div>
  {/each}
  <button class="block down" onclick={more}><i></i><b>Everything<br>else</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v18M3 12l9 9 9-9" /></svg></button>
</div>{/if}

<style>
  .front { display: grid; grid-template: repeat(8, minmax(0, 1fr)) / repeat(12, minmax(0, 1fr)); min-height: 560px; overflow: hidden; --art-empty: #0002; }
  .block { position: relative; min-width: 0; min-height: 0; overflow: hidden; background: var(--field); color: var(--ink); transition: background-color 200ms, color 200ms; } .hit { position: absolute; inset: 0; z-index: 2; } .hit:focus-visible { outline: 4px solid var(--ink); outline-offset: -8px; }
  .mono { font: 400 clamp(14.5px, 0.95cqw, 20px)/1.4 'Geist Mono', monospace; letter-spacing: -0.03em; }
  .lead { grid-area: 1 / 1 / 9 / 9; } .giant { position: absolute; left: var(--edge); top: 84px; width: calc(100% - var(--edge) * 2); display: flex; align-items: flex-start; height: 21.5cqh; } .giant > :global(svg) { max-height: 100%; width: auto; max-width: 100%; }
  .lead .cover { position: absolute; left: 51.25%; right: 0; top: calc(84px + 21.5cqh + 24px); bottom: 0; background: #151517; } .lead .cover :global(.art) { height: 100%; aspect-ratio: auto; }
  .about { position: absolute; left: var(--edge); top: calc(84px + 21.5cqh + 24px); width: calc(51.25% - var(--edge) * 2); display: grid; gap: 4px; } .about b { font-size: clamp(19px, 1.5cqw, 36px); font-weight: 900; font-stretch: var(--wide); line-height: 1.02; letter-spacing: -0.03em; text-transform: uppercase; } .title { margin-top: 8px; font-size: clamp(18px, 1.2cqw, 28px); font-weight: 660; line-height: 1.15; }
  .b0 { grid-area: 1 / 9 / 5 / 11; } .b1 { grid-area: 3 / 11 / 7 / 13; } .b2 { grid-area: 5 / 9 / 9 / 11; } .b3 { grid-area: 7 / 11 / 9 / 13; } .down { grid-area: 1 / 11 / 3 / 13; }
  .name { position: absolute; left: 14px; } .foot .name { top: 14px; } .foot .cover { position: absolute; inset: auto 0 0; } .foot .mono { position: absolute; inset-inline: 14px; bottom: calc(100cqw / 6 + 8px); }
  .head .cover { position: absolute; inset: 0 0 auto; } .head .name { bottom: 42px; } .head .mono, .none .mono { position: absolute; inset-inline: 14px; bottom: 10px; } .none .name { top: 14px; }
  .side .name { top: 14px; transform: translateX(var(--thick)) rotate(90deg); transform-origin: 0 0; } .side .cover { position: absolute; right: 0; bottom: 0; width: 56%; } .side .mono { position: absolute; right: 12px; top: 12px; width: 50%; text-align: right; white-space: normal; }
  .cover { transition: scale 240ms cubic-bezier(0.2, 0.9, 0.1, 1); transform-origin: 100% 100%; } .hit:hover ~ .cover { scale: 0.94; }
  .down { background: #151517; color: #d9d9d7; text-align: start; } .down i { position: absolute; inset: 0 0 auto; height: 34px; background: repeating-linear-gradient(-55deg, currentColor 0 13px, transparent 13px 30px); } .down b { position: absolute; left: 14px; top: 50px; font-size: clamp(18px, 1.6cqw, 40px); font-weight: 900; font-stretch: var(--wide); line-height: 1; letter-spacing: -0.03em; text-transform: uppercase; }
  .down svg { position: absolute; right: 12px; bottom: 12px; width: 26%; max-width: 90px; fill: none; stroke: currentColor; stroke-width: 4.6; transition: translate 160ms cubic-bezier(0.2, 0.9, 0.1, 1); } .down:hover svg { translate: 0 6px; }
  .high { grid-template: 56fr 22fr 22fr / 1fr 1fr; } .high .lead { grid-area: 1 / 1 / 2 / 3; } .high .giant { height: 17cqh; top: 76px; } .high .lead .cover, .high .about { top: calc(76px + 17cqh + 20px); } .high .lead .cover { left: 42%; } .high .about { width: calc(42% - var(--edge) * 1.6); }
  .high .b0 { grid-area: 2 / 1; } .high .b1 { grid-area: 2 / 2; } .high .b2 { grid-area: 3 / 1; } .high .b3 { grid-area: 3 / 2; } .high .down { display: none; } .high .block:not(.lead) .cover { display: none; } .high .block:not(.lead) .name { top: 14px; bottom: auto; left: 18px; transform: none; } .high .block:not(.lead) .mono { inset: auto 18px 10px; width: auto; text-align: start; }
  :global(.still) .cover { transition: none; }
</style>
