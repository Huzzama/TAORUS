<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { motion } from '../lib/artist.svelte';
  import { sized, type Extras } from '../media/artist';
  // A wide photograph behind an artist's name, and then the artist's own moving
  // picture: silent, and only while it can be seen. It is let go when the page is left.
  /** `always`: it plays beside a song that has a video too, which stays hidden on these pages. */
  let { extras, always = false }: { extras: Extras; always?: boolean } = $props();

  let box = $state<HTMLElement>(), film = $state<HTMLVideoElement>(), loaded = $state(false), seen = $state(false), awake = $state(!document.hidden), file = $state<string | null>(null), plays = $state(false);
  const width = Math.min(1920, Math.ceil((window.innerWidth * Math.min(2, window.devicePixelRatio)) / 320) * 320);
  // A music video, the large player or a hidden window need the computer more than this does.
  // It does not wait for the photograph: whichever comes first is shown.
  const wanted = $derived(seen && awake && !app.settings.reduceMotion && !app.nowPlaying && !app.fullscreen && (always || !app.video));
  $effect(() => {
    const o = new IntersectionObserver(([e]) => { seen = e.intersectionRatio > 0.15; }, { threshold: [0, 0.15, 0.3] });
    if (box) o.observe(box);
    return () => o.disconnect();
  });
  $effect(() => {
    if (!wanted || file || !extras.motion) return;
    let stale = false;
    motion(extras.motion).then((f) => { if (!stale) file = f; }, () => {});
    return () => { stale = true; };
  });
  $effect(() => {
    const v = film;
    if (!v) return;
    if (wanted) void v.play().catch(() => {}); else v.pause();
  });
  // Taking the address away frees the picture memory at once, not at some later time.
  $effect(() => { const v = film; return () => { if (v) { v.pause(); v.removeAttribute('src'); v.load(); } }; });
</script>

<svelte:document onvisibilitychange={() => (awake = !document.hidden)} />

{#if extras.photo}
  <div class={['backdrop', { loaded: loaded || plays }]} bind:this={box} aria-hidden="true">
    <img src={sized(extras.photo.url, width, width / extras.photo.ratio)} alt="" referrerpolicy="no-referrer" decoding="async" onload={() => (loaded = true)} />
    {#if file && !app.settings.reduceMotion}<video bind:this={film} class={{ plays }} src={file} muted loop playsinline disablepictureinpicture preload="auto" onplaying={() => (plays = true)} onerror={() => { file = null; }}></video>{/if}
  </div>
{/if}

<style>
  .backdrop { position: absolute; inset: 0; overflow: hidden; opacity: 0; transition: opacity 500ms; pointer-events: none; }
  .loaded { opacity: 1; }
  img, video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 20%; }
  video { opacity: 0; transition: opacity 700ms; }
  .plays { opacity: 1; }
  @media (prefers-reduced-motion: reduce) { .backdrop { transition: none; } }
</style>
