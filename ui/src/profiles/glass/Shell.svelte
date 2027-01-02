<script lang="ts">
  import '@fontsource-variable/mona-sans/wdth.css';
  import '@fontsource/geist-mono/400.css';
  import { untrack } from 'svelte';
  import { app } from '../../lib/app.svelte';
  import Dialogs from '../../kit/Dialogs.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Menu from '../../kit/Menu.svelte';
  import Dock from './Dock.svelte';
  import Full from './Full.svelte';
  import { Glass, type Body } from './glass';
  import { look, NIGHT, still, tintOf } from './look.svelte';
  import { forget, mirror } from './mirror';
  import Pages from './Pages.svelte';
  import Player from './Player.svelte';
  import Search from './Search.svelte';
  // Liquid Glass: heavy words on quiet paper, and glass that lies on them and bends them. The direction: docs/profiles/LIQUID_GLASS.md.
  // From the back to the front: the page, the grounds of the controls (1), the glass (3), the controls (5).
  let root = $state<HTMLElement>(), canvas = $state<HTMLCanvasElement>(), places = $state<HTMLElement>(), wide = $state(innerWidth), tall = $state(innerHeight), tries = $state(0), awake = $state(!document.hidden), dock = $state.raw<(() => Body[] | null) | null>(null);
  const at = $derived(app.route.view), over = $derived(app.nowPlaying || app.fullscreen), quiet = $derived(app.fullscreen && !app.awake && app.playing && !app.playback.error);
  const edge = $derived(Math.round(Math.min(60, Math.max(18, wide * 0.021)))), room = $derived(over ? NIGHT : look.room);

  $effect(() => {
    const el = canvas, r = root;
    void tries;
    if (!el || !r) return;
    let made: Glass | null = null, again = 0;
    // The page is complete without the glass, so a computer that cannot draw it only misses the glass.
    try { made = new Glass(el, (w, h) => mirror(r, untrack(() => room.ground), w, h, () => look.soil()), () => { look.glass = null; if (untrack(() => tries) < 3) again = window.setTimeout(() => tries++, 1200); }); look.glass = made; }
    catch (e) { console.warn('No glass:', e); }
    return () => { clearTimeout(again); look.glass = null; made?.dispose(); };
  });
  $effect(() => () => forget());
  $effect(() => look.glass?.size(wide, tall));
  $effect(() => look.glass?.visible(awake));
  $effect(() => { if (look.glass) look.glass.playing = app.playing; });
  $effect(() => { if (look.glass) look.glass.calm = app.settings.reduceMotion || still(); });
  $effect(() => { if (look.glass) { look.glass.dark = room.dark ? 1 : 0; look.glass.pearl = room.dark ? 0.85 : 0.5; } void room; look.soil(500); });
  $effect(() => { void app.route; void app.page; void over; look.soil(900); });
  $effect(() => { void look.focus; void app.playing; look.wake(300); });

  const pane = (r: DOMRect, more: number, round: number, deep: number): Body => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.max(0, r.width / 2 + more - round), h: Math.max(0, r.height / 2 + more - round), r: round, deep, pane: true, quick: 1.7 });
  const open = (el: Element | null | undefined) => el?.closest('.page')?.hasAttribute('inert') === false || !!el?.closest('header');
  $effect(() => look.glass?.cast({
    place: () => { const r = places?.querySelector('[aria-current="page"], [data-on]')?.getBoundingClientRect(); return r?.width && !quiet ? [pane(r, 1, r.height / 2 + 1, 13)] : null; },
    ...(over ? (app.fullscreen ? look.held.full : look.held.player) : { ...look.page,
      plays: () => { const el = root?.querySelector('.page:not([inert]) [data-playing]'), r = el?.getBoundingClientRect(); return r?.width && r.top > 60 && r.bottom < tall - 90 ? [{ ...pane(r, 0, 28, 17), quick: 2.4 }] : null; },
      focus: () => { const el = look.focus, r = el?.isConnected ? el.getBoundingClientRect() : null; return r?.width && open(el) ? [el!.matches('li') ? pane(r, -2, 26, 12) : pane(r, 9, el!.classList.contains('round') ? r.width / 2 + 9 : 25, 24)] : null; } }),
    ...(dock && !(app.fullscreen && app.video && quiet) ? { dock } : {}),
    opening: () => { const o = look.opening?.(); if (!o) { look.opening = null; return null; } return [{ x: o.x, y: o.y, w: 0, h: 0, r: o.r, deep: Math.min(80, o.r), pane: true, exact: true }]; },
  }));

  $effect(() => { const url = app.current?.artwork; let on = true; void tintOf(url).then((t) => { if (on) { look.song = t; look.soil(500); } }); return () => { on = false; }; });
  $effect(() => { if (app.fullscreen) app.wake(); });
  $effect(() => { look.stands = true; return () => { look.stands = false; look.page = {}; look.held = {}; look.focus = null; }; });
</script>

<svelte:document onvisibilitychange={() => (awake = !document.hidden)} />

<div class={['shell', { still: app.settings.reduceMotion }]} bind:this={root} bind:clientWidth={wide} bind:clientHeight={tall} onpointerdowncapture={(e) => { look.pressed = { x: e.clientX, y: e.clientY, when: performance.now() }; }}
  style:--edge="{edge}px" style:--ground={room.ground} style:--ink={room.ink} style:--song={look.song.spot} style:--spot={look.song.spot}>
  <main inert={over}><Pages /></main>
  {#if app.fullscreen}<Full {quiet} />{:else if app.nowPlaying}<Player />{/if}
  {#key tries}<canvas bind:this={canvas} aria-hidden="true"></canvas>{/key}
  <header class={{ quiet, dark: room.dark }} inert={quiet}><nav aria-label="Places" data-stage="navigation" bind:this={places}><i></i>
    {#if over}<button data-on onclick={() => { if (app.fullscreen) app.setFullscreen(false); else app.nowPlaying = false; }}>Close</button>
    {:else}
      {#if app.at > 0}<button class="back" aria-label="Back" title="Back" onclick={() => app.step(-1)}><Icon name="back" size={20} /></button>{/if}
      <button aria-current={at === 'home' ? 'page' : undefined} onclick={() => app.go({ view: 'home' })}>Home</button>
      <button aria-current={at === 'library' ? 'page' : undefined} onclick={() => app.go({ view: 'library', section: app.provider.info.library[0] })}>Library</button>
      <Search />
      {#if app.provider.account === 'signedOut'}<button onclick={app.showOfficial}>Sign in</button>{/if}
      <button onclick={() => (app.menu = true)}>Settings</button>
    {/if}
  </nav></header>
  <Dock dark={room.dark} {quiet} bind:body={dock} />
  <div class="over"><Menu /></div>
  <Dialogs />
</div>

<style>
  .shell { --dock: 126px; --text: var(--ink); --soft: color-mix(in srgb, var(--ink) 70%, var(--ground)); --muted: var(--soft); --accent: var(--ink); --action: var(--ink); --on-action: var(--ground); --raised: color-mix(in srgb, var(--ink) 8%, var(--ground)); --hover: color-mix(in srgb, currentColor 11%, transparent); --selected: color-mix(in srgb, currentColor 18%, transparent); --focus: currentColor;
    --art-radius: 12px; --art-empty: color-mix(in srgb, var(--ink) 10%, transparent); --button-radius: 99px; --row-radius: 16px; --menu-radius: 24px; --menu-ground: #16171b; --dialog-radius: 30px; --gutter: 0px;
    position: relative; isolation: isolate; height: 100%; overflow: hidden; background: var(--ground); color: var(--ink); font: 500 17px/1.35 'Mona Sans Variable', 'Noto Sans CJK JP', 'Yu Gothic UI', 'Hiragino Sans', sans-serif; letter-spacing: -0.01em; transition: background-color 420ms; }
  main { position: absolute; z-index: 0; inset: 0; } canvas { position: absolute; z-index: 3; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  /* No layer of its own, like the player: its ground lies under the glass and its words above. */
  header { position: absolute; top: 20px; left: calc(var(--edge) - 10px); transition: top 400ms; } header.quiet { top: -90px; }
  nav { position: relative; display: flex; align-items: center; gap: 2px; font-weight: 620; color: var(--ink); } nav > i { position: absolute; z-index: 1; inset: -4px; border-radius: 99px; background: color-mix(in srgb, var(--ground) 74%, transparent); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); }
  nav > :global(:not(i)) { position: relative; z-index: 5; } nav > button { padding: 11px 18px; border-radius: 99px; } nav > button:hover { background: var(--hover); } .back { display: grid; padding: 12px !important; }
  .over { position: relative; z-index: 20; display: contents; --ink: #f6f5f3; --text: #f6f5f3; --soft: #c6c7cd; --muted: #c6c7cd; --hover: #ffffff1f; }
  @media (max-width: 760px) { .shell { --dock: 120px; } nav > button { padding: 11px 12px; } }
</style>
