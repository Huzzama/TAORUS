<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { dress } from './finishes';
  import { app } from '../lib/app.svelte';
  import Artwork from '../kit/Artwork.svelte';
  import type { Look } from './objects/common';
  import { reversed } from './objects/turns';
  import type { Print } from './paint';
  import { scene } from '../lib/watch.svelte';
  import { keys } from './hands';
  import { last, lately, type Shot } from './last';
  import { shelf } from './shelf.svelte';
  import type { Bounds, Theater } from './theater';
  // The album as an object, without a single button: `shelf` turns, opens and pages it, from wherever a
  // profile puts its own controls. The flat cover is always there first, and stays when this computer or
  // the picture's host cannot do more.
  // `on`: an object is shown. `failed`: there will be none, until `retry()`. `large`: it fills the screen.
  // `bounds`: asks where the record is at this moment, in pixels of the window.
  let { look, print, large = false, on = $bindable(false), failed = $bindable(false), bounds = $bindable() }: { look: Look; print: Print; large?: boolean; on?: boolean; failed?: boolean; bounds?: () => Bounds | null } = $props();
  bounds = () => { const b = on ? theater?.bounds() : null, r = b && canvas?.getBoundingClientRect(); return b && r ? { ...b, x: r.left + b.x, y: r.top + b.y } : null; };
  let box = $state<HTMLElement>(), canvas = $state<HTMLCanvasElement>();
  let theater = $state.raw<Theater | null>(null), life = $state(0), again: () => void = () => {};
  // `drawn`: it can be seen. Until then there is the picture of the view before this one, or the flat cover, and never a hole.
  let drawn = $state(false), ghost = $state.raw<(Shot & { k: number }) | null>(null);
  const name = () => `${shelf.key} ${shelf.format}`, shoot = () => theater?.shoot(name()) ?? null;
  const stays = (_: Element) => ({ duration: 200, css: () => '' });
  export function retry() { again(); }

  const pose = $derived(shelf.pose);
  const still = $derived(app.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches);

  onMount(() => {
    let gone = false;
    const stop = () => { if (theater && scene.held === held) scene.held = null; if (theater) { const s = shoot(); if (s) { last.shot = s; setTimeout(() => { if (last.shot === s) last.shot = null; }, 1000); } } if (last.take === shoot) last.take = null; theater?.dispose(); theater = null; on = drawn = false; };
    const held = () => ({ ...theater!.held(), ...theater!.about(), format: shelf.format });
    if (shelf.pose.out) ghost = (() => { const s = lately(name()); return s && { ...s, k: 1 }; })();
    let tries = 0, later = 0, calmed = 0;
    // A graphics driver can restart at any time, for example when another
    // program needs it. A lost canvas cannot be used again, so a new one comes.
    const restart = () => {
      clearTimeout(calmed);
      stop();
      if (gone) return;
      if (++tries > 4) { failed = true; ghost = null; return; }
      later = setTimeout(start, 400 * tries);
    };
    async function start() {
      try {
        // A typeface that does not load is no reason to go without the object.
        const [m] = await Promise.all([import('./theater'), ...[print.heavy, print.plain].map((n) => document.fonts.load(`${n} 40px "${print.family}"`).catch(() => []))]);
        if (gone) return;
        life++;
        await tick();
        if (gone) return;
        first = true;
        theater = new m.Theater(canvas!, look, restart, () => { drawn = true; ghost = null; });
        last.take = shoot;
        scene.held = held;
        failed = false;
        calmed = setTimeout(() => { tries = 0; }, 30_000);
      } catch (e) { console.warn('3D drawing did not start:', e); restart(); }
    }
    again = () => { failed = false; tries = 0; void start(); };
    void start();
    let scaleFor: typeof import('./theater').scaleFor | null = null;
    const place = () => { if (ghost && scaleFor && box!.clientHeight) ghost = { ...ghost, k: scaleFor(ghost.frame, box!.clientWidth, box!.clientHeight) / ghost.px }; };
    void import('./theater').then((m) => { scaleFor = m.scaleFor; place(); });
    const size = new ResizeObserver(() => { theater?.size(box!.clientWidth, box!.clientHeight); place(); });
    size.observe(box!);
    const seen = () => theater?.visible(!document.hidden);
    document.addEventListener('visibilitychange', seen);
    const tidy = setInterval(shelf.sweep, 60_000);
    shelf.viewed(1);
    return () => { gone = true; shelf.viewed(-1); clearTimeout(later); clearTimeout(calmed); clearInterval(tidy); size.disconnect(); document.removeEventListener('visibilitychange', seen); stop(); };
  });

  // The song leads.
  $effect(() => { const id = app.current?.id, p = app.core.active; void id; untrack(() => void shelf.follow(p, app.current)); });
  // Another part of the same video: nothing moves, only the marks change.
  $effect(() => { if (app.part?.id) untrack(() => { if (shelf.entry?.release.virtual) shelf.marked++; }); });
  $effect(() => { void app.settings.media.format; untrack(() => shelf.arrange()); });
  $effect(() => { if (app.settings.media.consistent) untrack(() => shelf.keep()); });
  $effect(() => { if (shelf.key && app.playing) shelf.awake(); });

  // An album that was already on when this view opened is simply there.
  let first = true;
  $effect(() => {
    const t = theater, key = shelf.key, format = shelf.format;
    { const m = app.settings.media; void [m.finish, m.custom, m.colour, m.finishes, m.always]; }
    if (!t) return;
    untrack(() => {
      const c = shelf.content(print);
      on = !!c;
      if (!key || !c) { t.clear(); first = false; return; }
      t.now = shelf.now; t.calm = still;
      if (box) t.size(box.clientWidth, box.clientHeight);
      const settled = first && shelf.pose.out;
      if (settled) t.pose = shelf.pose; else t.pose = { ...shelf.pose, out: false };
      t.show(format, c, settled);
      t.pose = shelf.pose;
      first = false;
      if (shelf.pose.extra && shelf.pose.paper === 'poster') hang();
    });
  });
  $effect(() => { const n = shelf.printed; if (n) untrack(() => { const c = shelf.content(print); if (c) theater?.reprint(c); }); });
  $effect(() => { const n = shelf.marked; if (n) untrack(() => { const c = shelf.content(print); if (c) theater?.mark(c); }); });
  $effect(() => { if (!theater) return; theater.now = shelf.now; theater.calm = still; theater.wake(); });
  $effect(() => { if (!theater) return; theater.pose = shelf.pose; theater.wake(); });

  // The buttons change with the booklet, and the arrow keys must still have somewhere to go.
  $effect(() => { void pose.extra; if (on) void tick().then(() => { if (document.activeElement === document.body && !large) box?.focus({ preventScroll: true, focusVisible: false } as FocusOptions); }); });

  // Turning by hand: the object follows the finger and settles on the nearer side.
  let grip: { x: number; what: 'turned' | 'flipped' | 'page'; by: number; moved: boolean } | null = null, dragged = false;
  const release = () => { if (theater) { theater.hold = null; theater.wake(); } };
  function down(e: PointerEvent) {
    if (e.button || !theater) return;
    dragged = false;
    const h = theater.hit(...where(e));
    if (!h || (pose.open && h.act !== 'disc')) return;
    grip = { x: e.clientX, what: pose.extra ? 'page' : h.act === 'disc' ? 'flipped' : 'turned', by: 0, moved: false };
  }
  function up(e: PointerEvent) {
    const g = grip;
    grip = null;
    if (!g?.moved) return;
    release();
    if (e.type === 'pointercancel') return;
    const n = Math.abs(g.by) < 0.25 ? 0 : Math.sign(g.by) * Math.max(1, Math.round(Math.abs(g.by)));
    if (!n) return;
    if (g.what === 'page') shelf.page(n < 0 ? 1 : -1); else if (g.what === 'flipped') shelf.flip(n); else shelf.turn(n);
  }

  function hang() { const s = shelf.sheet(print); if (s) theater?.hang(s); }
  $effect(() => { if (theater && shelf.key && pose.extra && pose.paper === 'poster') untrack(hang); });

  const where = (e: MouseEvent) => { const r = canvas!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] as const; };
  let hand = $state(false);
  function click(e: MouseEvent) {
    if (dragged) { dragged = false; return; }
    const h = theater?.hit(...where(e));
    if (!h) { if (pose.extra) shelf.extra(); return; }
    if (h.play) return void app.play(h.play);
    if (h.act === 'page-on') shelf.page(1);
    else if (h.act === 'page-back') shelf.page(-1);
    else if (h.act === 'poster') shelf.extra();
    else if (pose.extra) shelf.extra();
    else if (h.act === 'disc') { if (reversed(pose.flipped)) shelf.flip(); else shelf.take(); }
    else if (h.act === 'booklet') shelf.extra('booklet');
    else if (reversed(pose.turned)) shelf.turn();
    // A click that just misses a song should not close the sleeve.
    else if (pose.open && h.act === 'inside') return;
    else shelf.open();
  }
  function move(e: PointerEvent) {
    if (grip && theater) {
      const dx = e.clientX - grip.x;
      if (!grip.moved && Math.abs(dx) > 7) { grip.moved = dragged = true; canvas!.setPointerCapture(e.pointerId); }
      if (!grip.moved) return;
      grip.by = dx / Math.max(140, Math.min(box!.clientWidth, box!.clientHeight) * 0.75);
      if (grip.what !== 'page') { theater.hold = { what: grip.what, by: grip.by }; theater.wake(); }
      return;
    }
    const [x, y] = where(e);
    if (e.pointerType === 'mouse') { theater?.lean(x * 2 - 1, y * 2 - 1); hand = !!theater?.hit(x, y); }
  }
  if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).taorusMedia = { app, dress, shelf, held: () => theater?.held(), hit: (x: number, y: number) => theater?.hit(x, y) };
</script>

<!-- Everything a click does here is also a button below. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div class="view" bind:this={box} data-media={on ? shelf.format : 'flat'} data-stage="artwork" role="group" aria-label="The album as an object. Left and right turn it, with Shift what is inside." tabindex={on ? 0 : -1} onkeydown={keys} onclick={click} onpointerdown={down} onpointerup={up} onpointercancel={up} onpointermove={move} onpointerleave={() => theater?.lean(0, 0)}>
  {#key life}<canvas class={{ on: on && drawn, hand }} bind:this={canvas} aria-hidden="true"></canvas>{/key}
  {#if ghost}<div class="ghost" aria-hidden="true" out:stays style:width="{ghost.w * ghost.k}px" style:height="{ghost.h * ghost.k}px" {@attach (el) => { if (ghost) el.append(ghost.picture); }}></div>{:else if !(on && drawn)}<div class="flat" out:stays><Artwork item={app.current} size={1200} /></div>{/if}
</div>

<style>
  .view { position: relative; width: 100%; height: 100%; min-height: 0; container-type: size; }
  .view:focus-visible { outline: 2px solid var(--focus, #ffffff8f); outline-offset: -2px; border-radius: 8px; }
  canvas { touch-action: pan-y; position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; transition: opacity 160ms ease-out; }
  canvas.on { opacity: 1; }
  .hand { cursor: pointer; }
  .ghost { position: absolute; left: 50%; top: 50%; translate: -50% -50%; pointer-events: none; } .ghost > :global(canvas) { position: static; display: block; width: 100%; height: 100%; opacity: 1; }
  .flat { position: absolute; inset: 0; display: grid; place-content: center; }
  .flat :global(.art) { width: min(90cqw, 90cqh); }
</style>
