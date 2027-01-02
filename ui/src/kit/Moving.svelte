<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { motion } from '../lib/artist.svelte';
  // A cover that moves, over the still one. Silent, and at most one at a time: the album page rests while the
  // large player is open. Nothing is loaded before it is seen, and it is let go when its place is left.
  // `none` hears that this one has no film TAORUS can play.
  let { list, back = false, none }: { list: string; /** Lies behind the large player. */ back?: boolean; none?: () => void } = $props();
  let box = $state<HTMLElement>(), film = $state<HTMLVideoElement>(), file = $state<string | null>(null), seen = $state(false), awake = $state(!document.hidden), plays = $state(false), failed = $state(false);
  const wanted = $derived(seen && awake && !(back && app.nowPlaying) && !app.settings.reduceMotion);
  $effect(() => {
    const o = new IntersectionObserver(([e]) => { seen = e.intersectionRatio > 0.2; }, { threshold: [0, 0.2, 0.4] });
    if (box) o.observe(box);
    return () => o.disconnect();
  });
  $effect(() => {
    if (!wanted || file || failed) return;
    let stale = false;
    motion(list, 800).then((f) => { if (stale) return; if (f) file = f; else none?.(); }, () => { if (!stale) none?.(); });
    return () => { stale = true; };
  });
  $effect(() => { if (!film) return; if (wanted) void film.play().catch(() => {}); else film.pause(); });
  // Taking the address away frees the picture memory at once.
  $effect(() => { const v = film; return () => { if (v) { v.pause(); v.removeAttribute('src'); v.load(); } }; });
</script>

<svelte:document onvisibilitychange={() => (awake = !document.hidden)} />

<span bind:this={box} aria-hidden="true" data-moving>
  {#if file && !app.settings.reduceMotion}<video bind:this={film} class={{ plays }} src={file} muted loop playsinline disablepictureinpicture preload="auto" onplaying={() => (plays = true)} onerror={() => { if (film?.getAttribute('src')) { failed = true; file = null; none?.(); } }}></video>{/if}
</span>

<style>
  span { position: absolute; inset: 0; overflow: hidden; border-radius: var(--art-radius, 0); pointer-events: none; }
  video { width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity 500ms; }
  .plays { opacity: 1; }
</style>
