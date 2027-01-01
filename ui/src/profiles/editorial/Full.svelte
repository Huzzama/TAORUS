<script lang="ts">
  import type { TransitionConfig } from 'svelte/transition';
  import { app } from '../../lib/app.svelte';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Links from '../../kit/Links.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import { look } from './look.svelte';
  import { MEDIA } from './media';
  import Title from './Title.svelte';
  // The full screen is the cover of the issue: one colour, the name of the song as large as it gets, and the record.
  let { quiet, low }: { quiet: boolean; low: number } = $props();
  let wide = $state(0), tall = $state(0), room = $state(0);
  const c = $derived(look.player), high = $derived(wide < tall * 1.05);
  function away(el: HTMLElement): TransitionConfig { el.inert = true; return { duration: app.video ? 0 : 240, css: (t) => `opacity: ${t}` }; }
</script>

<section aria-label="Full screen" class={{ quiet, high, film: app.video }} role="presentation" onmousemove={() => app.wake()} out:away bind:clientWidth={wide} bind:clientHeight={tall} style:--field={c.field} style:--words={c.words} style:--soft={c.soft}>
  {#if app.video}<VideoStage hide={quiet ? 0 : low} />
  {:else}
    <div class="object">{#if app.settings.media.enabled && app.current}<PhysicalMedia {...MEDIA} large {quiet} />{:else}<div class="cover"><Artwork item={app.current} size={1200} stage /></div>{/if}</div>
    {#key app.current?.id}<div class="names" bind:clientWidth={room}>
      {#if room && app.current}<Title text={app.current.title} width={room} height={tall * (high ? 0.24 : 0.6)} /><p class="by"><Links item={app.current} /></p><p class="album"><AlbumLink sep="" /></p>{/if}
    </div>{/key}
  {/if}
</section>

<style>
  section { position: absolute; z-index: 6; inset: 0; overflow: hidden; background: var(--field); color: var(--words); transition: background-color 520ms, color 420ms; animation: open 560ms cubic-bezier(0.16, 1, 0.3, 1); --tools: var(--soft); --tools-on: currentColor; --tools-hover: color-mix(in srgb, currentColor 14%, transparent); }
  @keyframes open { from { opacity: 0; transform: translateY(calc(var(--far) * 2)); } }
  .film { background: #000; animation: none; } .quiet { cursor: none; }
  .object { position: absolute; inset: 3vh 2vw 3vh 40vw; } .cover { position: absolute; inset: 0; margin: auto; width: min(82vh, 100%); aspect-ratio: 1; }
  /* The name has a place of its own, so it never lies on the picture of a record. */
  .names { position: absolute; left: calc(var(--spine) + var(--edge)); top: 10vh; width: calc(41vw - var(--spine) - var(--edge)); }
  .by { margin-top: 4vh; font: 800 clamp(22px, 1.9vw, 52px)/1.1 'Archivo Variable', sans-serif; font-stretch: var(--wide); letter-spacing: -0.03em; }
  .album { margin-top: 10px; font: 400 clamp(16px, 1.1vw, 26px)/1.4 'Courier Prime', monospace; color: var(--soft); }
  .high .object { inset: 36vh 2vw 14vh; } .high .names { left: var(--edge); width: auto; right: var(--edge); top: 9vh; } .high .by { margin-top: 2vh; }
</style>
