<script lang="ts">
  import type { Item } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Block from './Block.svelte';
  import { look, Seed } from './look.svelte';
  import { wear } from './scheme';
  // One slanted panel with its name on a tape along the edge.
  let { item, title, under, open, aim, focus, high, room }: { item: Item; title: string; under: string; open: boolean; aim: () => void; focus: () => void; high: number; room: number } = $props();
  const seed = new Seed(() => item.artwork), colours = $derived(wear(look.of(seed.now ?? look.accent, false))), now = $derived(app.isNow(item));
</script>

<li class={{ open, now }} style={colours} onpointerenter={aim} oncontextmenu={(e) => app.openMenu(e, { item })}>
  <button class="hit" aria-label="Open {title}" onfocus={focus} onclick={() => app.activate(item)}></button>
  <div class="print"><div class="pic"><Artwork {item} size={900} /></div><i class="light"></i><i class="dark"></i></div>
  <span class="tape" aria-hidden="true"><span class="clip">{title}</span></span>
  <div class="words" aria-hidden="true"><div class="name"><Block tag="span" text={title} width={room} height={high * 0.26} lines={3} most={120} /></div><span class="clip by">{under}</span><span class="go"><Icon name="forward" size={24} /></span></div>
</li>

<style>
  li { position: relative; flex: 1 1 0; min-width: 0; transform: skewX(-8deg); border-radius: 26px; overflow: hidden; background: var(--pri-c); transition: flex-grow 560ms var(--settle), border-radius 400ms; } .open { flex-grow: 4.3; border-radius: 34px; }
  .hit { position: absolute; z-index: 4; inset: 0; border-radius: inherit; } .hit:focus-visible { outline: 4px solid var(--on-sur); outline-offset: -8px; }
  .print { position: absolute; inset: 0; isolation: isolate; } .pic { position: absolute; left: 50%; top: 50%; height: 116%; min-width: 118%; aspect-ratio: 1; transform: translate(-50%, -50%) skewX(8deg); --art-radius: 0; filter: grayscale(1) contrast(1.12); transition: filter 420ms, transform 700ms var(--settle); } .pic > :global(.art) { position: absolute; inset: 0; height: 100%; }
  /* Two printing inks: the light one takes the whites and the dark one the blacks. */
  .light, .dark { position: absolute; inset: 0; transition: opacity 380ms; } .light { background: color-mix(in srgb, var(--pri) 62%, var(--pri-c)); mix-blend-mode: multiply; } .dark { background: var(--on-pri-c); mix-blend-mode: lighten; } .open .pic { filter: none; } .open :is(.light, .dark) { opacity: 0; }
  .tape { position: absolute; z-index: 2; left: 0; top: 0; bottom: 0; width: 46px; display: grid; place-items: center; background: var(--pri); color: var(--on-pri); transition: translate 420ms var(--settle); } .tape > span { max-height: calc(100% - 36px); writing-mode: vertical-rl; rotate: 180deg; font-size: 25px; font-weight: 880; font-stretch: 92%; letter-spacing: -0.02em; line-height: 1.2; text-transform: uppercase; } .open .tape { translate: -102% 0; } .now .tape { background: var(--ter); color: var(--on-ter); }
  .words { position: absolute; z-index: 3; left: 0; bottom: 0; max-width: 92%; padding: 20px 110px 20px 26px; border-radius: 0 30px 0 0; background: var(--pri); color: var(--on-pri); opacity: 0; translate: 0 40%; transition: opacity 160ms, translate 300ms var(--settle); } .open .words { opacity: 1; translate: 0 0; transition: opacity 260ms 180ms, translate 560ms 140ms var(--spatial); } .name { transform: skewX(8deg); transform-origin: 0 100%; } .by { display: block; transform: skewX(8deg); font-weight: 640; font-size: 17px; margin-top: 10px; }
  .go { position: absolute; right: 18px; bottom: 18px; display: grid; place-items: center; width: 52px; height: 52px; border-radius: 18px; background: var(--ter); color: var(--on-ter); } .go > :global(svg) { transform: skewX(8deg); } :global(.still) li { transition: none; }
</style>
