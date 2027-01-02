<script lang="ts">
  import type { Snippet } from 'svelte';
  import { app } from '../lib/app.svelte';
  import { motion, type ArtistExtras } from '../lib/artist.svelte';
  import Icon from './Icon.svelte';
  // A wide photograph behind an artist's name, and then the artist's own moving
  // picture: silent, and only while it can be seen. It is let go when the page is left.
  /** `always`: it plays beside a song that has a video too, which stays hidden on these pages.
   *  `whole`: this is the only picture of the page. So it takes the service's own one when there is no better, and `empty` when there is none at all. */
  let { more, always = false, whole = false, empty }: { more: ArtistExtras; always?: boolean; whole?: boolean; empty?: Snippet } = $props();

  let box = $state<HTMLElement>(), film = $state<HTMLVideoElement>(), seen = $state(false), awake = $state(!document.hidden), got = $state.raw<{ list: string; file: string } | null>(null), plays = $state<string | null>(null);
  const list = $derived(more.now?.motion ?? null), file = $derived(got && got.list === list ? got.file : null), still = $derived(whole ? more.still : (more.now?.photo?.url ?? null));
  // A music video, the large player or a hidden window need the computer more than this does.
  // It does not wait for the photograph: whichever comes first is shown.
  const wanted = $derived(seen && awake && !app.settings.reduceMotion && !app.nowPlaying && !app.fullscreen && (always || !app.video));
  $effect(() => {
    const o = new IntersectionObserver(([e]) => { seen = e.intersectionRatio > 0.15; }, { threshold: [0, 0.15, 0.3] });
    if (box) o.observe(box);
    return () => o.disconnect();
  });
  $effect(() => {
    const l = list;
    if (!wanted || file || !l) return;
    let stale = false;
    motion(l).then((f) => { if (stale) return; if (f) got = { list: l, file: f }; else more.lostFilm(); }, () => { if (!stale) more.lostFilm(); });
    return () => { stale = true; };
  });
  $effect(() => {
    const v = film;
    if (!v) return;
    if (wanted) void v.play().catch(() => {}); else v.pause();
  });
  // Taking the address away frees the picture memory at once, not at some later time.
  $effect(() => { const v = film; return () => { if (v) { v.pause(); v.removeAttribute('src'); v.load(); } }; });
  // A picture that is replaced stays until the better one lies over it, so there is never a hole between them.
  const stays = (_: Element) => ({ duration: app.settings.reduceMotion ? 0 : 600 });
</script>

<svelte:document onvisibilitychange={() => (awake = !document.hidden)} />

{#if whole || still || list}
  <div class="backdrop" bind:this={box} aria-hidden="true">
    {#if whole && more.none}<div class="empty">{#if empty}{@render empty()}{:else}<Icon name="person" size={160} />{/if}</div>{/if}
    {#key still}{#if still}<img src={still} alt="" referrerpolicy="no-referrer" out:stays />{/if}{/key}
    {#if file && !app.settings.reduceMotion}<video bind:this={film} class={{ plays: plays === file }} src={file} muted loop playsinline disablepictureinpicture preload="auto" onplaying={() => (plays = file)} onerror={(e) => { if (e.currentTarget.getAttribute('src')) more.lostFilm(); }}></video>{/if}
  </div>
{/if}

<style>
  .backdrop, .empty { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
  img, video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center var(--photo-top, 20%); }
  img { animation: come 500ms; } @keyframes come { from { opacity: 0; } }
  video { opacity: 0; transition: opacity 700ms; }
  .plays { opacity: 1; }
  .empty { display: grid; place-items: center; animation: come 500ms; } .empty :global(svg) { opacity: 0.35; }
  @media (prefers-reduced-motion: reduce) { img, .empty { animation: none; } }
</style>
