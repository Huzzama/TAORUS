<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { sized } from '../lib/format';
  import Icon from './Icon.svelte';
  // The place where the official player's own picture appears. The picture lies
  // above everything here, so it steps aside while a menu or dialog is open.
  // `hide`: how much of the lower edge the controls cover, in pixels.
  let { hide = 0 }: { hide?: number } = $props();
  const me = {};
  let el = $state<HTMLElement>();
  const p = $derived(app.playback);
  const covered = $derived(app.menu || !!app.dialog || !!app.itemMenu || app.searching);
  const ready = $derived(p.picture && !app.pending);

  $effect(() => {
    if (!el || !ready || covered) return;
    const place = () => {
      const r = el!.getBoundingClientRect(), room = el!.closest('.scroll')?.getBoundingClientRect();
      // The picture is a view of its own above this page. It does not scroll with it, so it has to be told, and
      // it cannot be cut at its upper edge. Scrolled out there, it rests and the still picture stands in.
      if (room && r.top < room.top - 1) return void app.placeVideo(me, null);
      const height = Math.min(r.height - hide, room ? room.bottom - r.top : Infinity);
      app.placeVideo(me, height < 40 ? null : { x: r.left, y: r.top, width: r.width, height, fullHeight: r.height });
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(el);
    watch.observe(document.body);
    let next = 0;
    const soon = () => { cancelAnimationFrame(next); next = requestAnimationFrame(place); };
    // Also when a player has finished sliding in.
    const ends = ['scroll', 'animationend', 'transitionend'] as const;
    addEventListener('resize', place);
    for (const e of ends) addEventListener(e, soon, { capture: true, passive: true });
    return () => { watch.disconnect(); cancelAnimationFrame(next); removeEventListener('resize', place); for (const e of ends) removeEventListener(e, soon, { capture: true }); };
  });
  // Taken away only when nothing asks for it any more, so that a new size does not make it blink.
  $effect(() => { if (!ready || covered) app.placeVideo(me, null); });
  $effect(() => () => app.placeVideo(me, null));
</script>

<div class="video" bind:this={el} data-video>
  {#if app.current?.artwork}<img src={sized(app.current.artwork, 1080)} alt="" referrerpolicy="no-referrer" />{/if}
  {#if p.error}<p role="alert"><Icon name="film" size={28} />{p.error}</p>
  {:else if !ready}<p role="status"><span class="spin"></span>{p.advert ? 'Ad' : 'Loading video'}</p>{/if}
</div>

<style>
  .video { position: relative; width: 100%; height: 100%; background: #000; overflow: hidden; }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; opacity: 0.45; }
  p { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 14px; padding: 24px; text-align: center; font-weight: 600; color: #fff; }
  .spin { width: 34px; height: 34px; border-radius: 50%; border: 3px solid #ffffff3d; border-top-color: #fff; animation: spin 0.9s linear infinite; }
  @keyframes spin { to { rotate: 1turn; } }
  @media (prefers-reduced-motion: reduce) { .spin { animation-duration: 3s; } }
</style>
