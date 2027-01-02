<script lang="ts">
  import type { TransitionConfig } from 'svelte/transition';
  import { app } from '../../lib/app.svelte';
  import { parts } from '../../lib/title';
  import Links from '../../kit/Links.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import { GRAPHITE } from './colour';
  import Deck from './Deck.svelte';
  import Ground from './Ground.svelte';
  import { look, number, still } from './look.svelte';
  import Sculpt from './Sculpt.svelte';
  // The full screen: the same surface at night. Threads have grown around the record, and the light of its cover comes
  // from behind them. The name of the song rises while the song goes on.
  let { quiet }: { quiet: boolean } = $props();
  $effect(() => { look.full = true; return () => { setTimeout(() => { look.full = false; }, 0); }; });
  let wide = $state(0), tall = $state(0);
  const high = $derived(wide < tall * 1.05), shut = (_: HTMLElement): TransitionConfig => ({ duration: still() || app.video ? 0 : 420, css: (t) => `opacity: ${t}` });
</script>

<section aria-label="Full screen" class={['material', 'night', { quiet, high, film: app.video }]} style:--ground={GRAPHITE.ground} style:--ink={GRAPHITE.ink} style:--soft={GRAPHITE.soft} role="presentation" onmousemove={() => app.wake()} transition:shut bind:clientWidth={wide} bind:clientHeight={tall} style:--glow={look.song.lamp}>
  {#if app.video}<VideoStage hide={quiet ? 0 : 150} />
  {:else}
    <div class="ground">{#if wide}<Ground dark shape={(w, h) => ({ kind: 'bone', cell: high ? 160 : 250, seed: number(app.current?.title ?? ''), holes: [high ? [w * 0.1, h * 0.36, w * 0.8, h * 0.46, w * 0.3] : [w * 0.56, h * 0.13, h * 0.68, h * 0.68, h * 0.34]] })} glow={look.song.lamp} lit={0.34} />{/if}</div>
    {#key app.current?.id}{#if wide && app.current}<div class="name"><Sculpt dark text={parts(app.current.title).main} way="song" glow={look.song.lamp} lit={0.9} width={wide * (high ? 0.9 : 0.42)} height={high ? tall * 0.2 : tall * 0.5} lines={high ? 2 : 4} most={420} /><p><Links item={app.current} /></p></div>{/if}{/key}
    <div class="object"><Deck large {quiet} /></div>
  {/if}
</section>

<style>
  section { position: absolute; z-index: 2; inset: 0; overflow: hidden; background: #23262e; color: var(--ink); --tools: #c9cfdb; --tools-on: #fff; --tools-hover: #ffffff1c; } .film { background: #000; } .quiet { cursor: none; }
  .ground > :global(div) { -webkit-mask: linear-gradient(90deg, #0006 42%, #000 54%); mask: linear-gradient(90deg, #0006 42%, #000 54%); } .high .ground > :global(div) { -webkit-mask: none; mask: none; } .ground { position: absolute; inset: 0; background: radial-gradient(60vh 60vh at 76% 46%, color-mix(in srgb, var(--glow) 30%, #23262e), #23262e); } .high .ground { background: radial-gradient(50vw 50vw at 50% 58%, color-mix(in srgb, var(--glow) 30%, #23262e), #23262e); }
  .name { position: absolute; left: var(--edge); top: 80px; bottom: calc(var(--dock) + 10px); display: grid; align-content: center; gap: 26px; } .name p { font-size: clamp(22px, 1.9vw, 46px); font-weight: 620; letter-spacing: -0.03em; } .object { position: absolute; inset: 7vh 2vw calc(var(--dock) + 8px) 48vw; transition: inset 460ms cubic-bezier(0.3, 0, 0.1, 1); } .quiet .object { inset: 6vh 2vw 5vh 48vw; }
  .high .name { align-content: start; } .high .object, .high.quiet .object { inset: 33vh 4vw calc(var(--dock) + 10px); }
</style>
