<script lang="ts">
  import type { TransitionConfig } from 'svelte/transition';
  import { app } from '../../lib/app.svelte';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Links from '../../kit/Links.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import Globe from './Globe.svelte';
  import Held from './Held.svelte';
  import Mix from './Mix.svelte';
  // The full screen: the record in its ring, as large as the screen allows, and its name. The metal player melts
  // away when nobody moves the mouse. `low`: the height that the player needs. A film makes room for it.
  let { quiet, low }: { quiet: boolean; low: number } = $props();
  let wide = $state(0), tall = $state(0), room = $state(0);
  const high = $derived(wide < tall * 1.05);
  function away(el: HTMLElement): TransitionConfig { el.inert = true; return { duration: app.video ? 0 : 220, css: (t) => `opacity: ${t}` }; }
</script>

<section aria-label="Full screen" class={{ quiet, high }} role="presentation" onmousemove={() => app.wake()} out:away bind:clientWidth={wide} bind:clientHeight={tall}>
  {#if app.video}<div class="film" style:--low="{low}px"><VideoStage hide={quiet ? 0 : low} /></div>
  {:else}
    <div class="globe"><Globe /></div>
    <div class="object"><Held large {quiet} /></div>
    {#key app.current?.id}<div class="names" bind:clientWidth={room}>
      {#if room && app.current}<Mix text={app.current.title} width={room} height={tall * (high ? 0.15 : 0.5)} most={300} /><p class="by"><Links item={app.current} /></p><p class="album"><AlbumLink sep="" /></p>{/if}
    </div>{/key}
  {/if}
</section>

<style>
  section { position: absolute; inset: 0; overflow: hidden; background: radial-gradient(60vw 74vh at 66% 46%, color-mix(in srgb, var(--accent) 38%, transparent), transparent 74%), radial-gradient(40vw 50vh at 0 0, color-mix(in srgb, var(--accent) 12%, transparent), transparent), var(--ground); animation: arrive 420ms; --tools: var(--soft); --tools-on: currentColor; --tools-hover: color-mix(in srgb, currentColor 14%, transparent); }
  @keyframes arrive { from { opacity: 0; } }
  .quiet { cursor: none; } .film { position: absolute; inset: 0; background: #000; }
  /* What the film leaves free belongs to the player. */
  .film::after { content: ''; position: absolute; inset: auto 0 0; height: var(--low); background: radial-gradient(50vw 100% at 12% 100%, color-mix(in srgb, var(--accent) 34%, transparent), transparent), var(--ground); transition: opacity 260ms; } .quiet .film::after { opacity: 0; }
  .globe { position: absolute; z-index: 0; left: 36vw; top: -12vh; width: 124vh; height: 124vh; color: var(--accent); } .globe :global(div) { left: 0; top: 0; width: 100%; }
  .object { position: absolute; inset: 8vh 8vw 5vh 33vw; }
  /* The name keeps clear of the record on one side and of the player below. */
  .names { position: absolute; left: var(--edge); top: 11vh; width: 31vw; }
  .by { display: inline-block; margin-top: 3vh; font: 400 clamp(18px, 1.5vw, 34px)/1.3 Michroma, sans-serif; letter-spacing: -0.05em; padding: 10px 28px 11px 20px; background: var(--accent); color: var(--on-accent); clip-path: polygon(0 0, 100% 0, calc(100% - 14px) 100%, 0 100%); }
  .album { margin-top: 12px; font-size: clamp(17px, 1.15vw, 26px); font-weight: 620; }
  
  .high .object { inset: 35vh 2vw 24vh; } .high .names { width: auto; right: var(--edge); top: 9vh; } .high .globe { left: -12vw; top: 14vh; }
</style>
