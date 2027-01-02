<script lang="ts">
  import { untrack } from 'svelte';
  import type { TransitionConfig } from 'svelte/transition';
  import { app } from '../../lib/app.svelte';
  import { parts } from '../../lib/title';
  import Artwork from '../../kit/Artwork.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import Liquid from './Liquid.svelte';
  import { drops, look, number, over, still } from './look.svelte';
  import { MEDIA } from './media';
  import Words from './Words.svelte';
  // The full screen: the liquid of the cover, the name of the song, its record beside it, and drops on the name.
  let { quiet }: { quiet: boolean } = $props();
  let wide = $state(0), tall = $state(0), field = $state<HTMLElement>();
  const high = $derived(wide < tall * 1.05), shut = (_: HTMLElement): TransitionConfig => ({ duration: still() || app.video ? 0 : 420, css: (t) => `opacity: ${t}` });
  $effect(() => {
    const f = field, tip = high;
    const cast = f ? { mol: () => (app.video ? null : drops(f, tip ? [[0.85, 0.2, 0.06], [0.7, 0.27, 0.035], [0.12, 0.74, 0.07]] : [[0.3, 0.16, 0.085], [0.235, 0.085, 0.04], [0.36, 0.085, 0.03], [0.07, 0.755, 0.1], [0.135, 0.63, 0.045], [0.165, 0.79, 0.055], [0.235, 0.84, 0.026]], 0.09)) } : undefined;
    untrack(() => look.hold('full', cast));
    return () => look.hold('full', undefined);
  });
</script>

<section aria-label="Full screen" class={{ quiet, high, film: app.video }} role="presentation" onmousemove={() => app.wake()} transition:shut bind:this={field} bind:clientWidth={wide} bind:clientHeight={tall} style:color={over(look.song)}>
  {#if app.video}<VideoStage hide={quiet ? 0 : 130} />
  {:else}
    <Liquid tint={look.song} seed={number(app.current?.title ?? '')} />
    {#key app.current?.id}{#if wide && app.current}<div class="name"><Words text={parts(app.current.title).main} width={wide * (high ? 0.94 : 0.37)} height={high ? tall * 0.24 : tall * 0.64} lines={high ? 2 : 4} most={900} /></div>{/if}{/key}
    <div class="object">{#if app.settings.media.enabled && app.current}<PhysicalMedia {...MEDIA} large {quiet} />{:else}<div class="cover"><Artwork item={app.current} size={1200} stage /></div>{/if}</div>
  {/if}
</section>

<style>
  section { position: absolute; z-index: 1; inset: 0; overflow: hidden; --tools: currentColor; --tools-on: currentColor; --tools-hover: color-mix(in srgb, currentColor 14%, transparent); } .film { background: #000; } .quiet { cursor: none; }
  .name { position: absolute; inset: 72px 3% 118px; display: grid; align-items: center; } .object { position: absolute; inset: 6vh 2vw 124px 40vw; transition: inset 460ms cubic-bezier(0.3, 0, 0.1, 1); } .quiet .object { inset: 5vh 2vw 4vh 40vw; } .high .name { align-items: start; } .high .object, .high.quiet .object { inset: 32vh 2vw 124px; } .cover { position: absolute; inset: 0; margin: auto; width: min(66vh, 90%); height: min-content; --art-radius: 48px; }
</style>
