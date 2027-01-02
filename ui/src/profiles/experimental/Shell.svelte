<script lang="ts">
  import '@fontsource-variable/archivo/wdth.css';
  import '@fontsource-variable/big-shoulders/wght.css';
  import '@fontsource-variable/source-serif-4';
  import '@fontsource/geist-mono/400.css';
  import { app } from '../../lib/app.svelte';
  import Dialogs from '../../kit/Dialogs.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Menu from '../../kit/Menu.svelte';
  import { PALE } from './colour';
  import { dress, measure } from './dress.svelte';
  import Full from './Full.svelte';
  import { look } from './look.svelte';
  import Pages from './Pages.svelte';
  import Plate from './Plate.svelte';
  import Player from './Player.svelte';
  import Search from './Search.svelte';
  // Experimental: every record has its own sign, and the signs build the interface. Flat colour, hard edges, things
  // that slide and lock. The direction: docs/profiles/EXPERIMENTAL_DESIGN_BRIEF.md.
  let wide = $state(innerWidth), tall = $state(innerHeight);
  const over = $derived(app.nowPlaying), at = $derived(app.route.view), flat = $derived(wide < 1100 || wide < tall * 1.05);
  const edge = $derived(Math.round(Math.min(56, Math.max(18, wide * 0.0185)))), side = $derived(Math.round(Math.min(780, Math.max(400, wide * 0.33))));
  const own = $derived(dress(app.current) ?? PALE), ground = $derived(over ? own : look.page), spot = $derived(over ? null : look.spot);
  const x = $derived((spot?.x ?? 0) + edge), w = $derived(Math.min(720, (spot?.w ?? side) - edge * 2));
  const quiet = $derived(app.fullscreen && !app.awake && app.playing && !app.playback.error);
  $effect(() => { if (app.fullscreen) app.wake(); });
  // The colours of the song are known before the large player opens.
  $effect(() => measure(app.current, true));
  $effect(() => { look.stands = true; return () => { look.stands = false; }; });
</script>

<div class={['shell', { still: app.settings.reduceMotion, flat }]} bind:clientWidth={wide} bind:clientHeight={tall} style:--edge="{edge}px" style:--side="{side}px">
  <main inert={over || app.fullscreen}><Pages /></main>
  {#if over}<Player />{/if}
  <header inert={app.fullscreen} style:translate="{x}px 0" style:color={ground.ink}><nav aria-label="Places" data-stage="navigation">
    {#if over}<button onclick={() => (app.nowPlaying = false)}>Close</button>
    {:else}
      {#if app.at > 0}<button class="back" aria-label="Back" title="Back" onclick={() => app.step(-1)}><Icon name="back" size={22} /></button>{/if}
      <button aria-current={at === 'home' ? 'page' : undefined} onclick={() => app.go({ view: 'home' })}>Home</button>
      <button aria-current={at === 'library' ? 'page' : undefined} onclick={() => app.go({ view: 'library', section: app.provider.info.library[0] })}>Library</button>
      <Search />
      {#if app.provider.account === 'signedOut'}<button onclick={app.showOfficial}>Sign in</button>{/if}
      <button onclick={() => (app.menu = true)}>Settings</button>
    {/if}
  </nav></header>
  {#if !app.fullscreen}<Plate {ground} {x} {w} {flat} />{/if}
  {#if app.fullscreen}<Full {quiet} />{/if}
  <div class="over"><Menu /></div>
  <Dialogs />
</div>

<style>
  .shell {
    /* Named here, because the build breaks a width that stands directly beside `font`. */
    --wide: 118%; --plate: 188px;
    --text: #d9d9d7; --muted: #d9d9d7; --soft: #d9d9d7; --accent: #bfff33; --action: #d9d9d7; --on-action: #151517; --raised: #2a2a2d; --hover: color-mix(in srgb, currentColor 14%, transparent); --selected: color-mix(in srgb, currentColor 22%, transparent); --focus: currentColor;
    --art-radius: 0; --art-empty: #2a2a2d; --button-radius: 0; --row-radius: 0; --menu-radius: 0; --menu-ground: #151517; --dialog-radius: 0; --gutter: var(--edge); --slider-radius: 0;
    position: relative; height: 100%; overflow: hidden; background: #09090a; color: #d9d9d7; font: 500 17px/1.35 'Archivo Variable', sans-serif;
  }
  main { position: absolute; inset: 0; } .flat main { bottom: var(--plate); }
  header { position: absolute; z-index: 6; top: 0; left: 0; height: 72px; display: flex; align-items: center; transition: translate 320ms cubic-bezier(0.2, 0.9, 0.1, 1); } .still header { transition: none; }
  nav { display: flex; align-items: center; gap: clamp(14px, 1.3vw, 30px); font-weight: 680; } nav > button { padding: 8px 0; } nav > button:hover, nav [aria-current] { text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 6px; } .back { display: grid; margin-left: -6px; }
  .over { display: contents; } .over :global(.menu) { animation: drop 140ms cubic-bezier(0.2, 0.9, 0.1, 1); } @keyframes drop { from { transform: translateY(-10px); opacity: 0; } } .still .over :global(.menu) { animation: none; }
  @media (max-height: 640px) { .shell { --plate: 150px; } }
</style>
