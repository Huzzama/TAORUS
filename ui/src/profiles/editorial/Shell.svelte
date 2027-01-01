<script lang="ts">
  import '@fontsource-variable/archivo/wdth.css';
  import '@fontsource-variable/bodoni-moda/opsz.css';
  import '@fontsource-variable/source-serif-4';
  import '@fontsource/courier-prime/400.css';
  import { app } from '../../lib/app.svelte';
  import Dialogs from '../../kit/Dialogs.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Menu from '../../kit/Menu.svelte';
  import { coverColours } from '../../media/shelf.svelte';
  import { issue } from './colour';
  import Full from './Full.svelte';
  import { look, PLAIN } from './look.svelte';
  import Pages from './Pages.svelte';
  import Player from './Player.svelte';
  import Search from './Search.svelte';
  import Spine from './Spine.svelte';
  // Editorial: every record is an issue, and the window is its open spread. The player is the spine at the left, the
  // places stand at the head of the page. The direction: docs/profiles/EDITORIAL_DESIGN_BRIEF.md.
  const at = $derived(app.route.view), over = $derived(app.nowPlaying || app.fullscreen);
  const ground = $derived(over ? look.player : look.past ? PLAIN : look.now);
  let wide = $state(innerWidth), tall = $state(innerHeight);
  /** A narrow window has no room for a spine, and a film that fills the screen must not be moved aside by one. */
  const flat = $derived(wide < 900 || wide < tall || (app.fullscreen && app.video));
  /** In the full screen everything but the song leaves when nothing happens, and comes back with
   *  the mouse. A mouse that rests on the spine does not hold it: whoever pressed "Full screen" there wants to see it go. */
  const quiet = $derived(app.fullscreen && !app.awake && app.playing && !app.playback.error);
  $effect(() => { if (app.fullscreen) app.wake(); });
  // The colours of the song are known before the large player opens, so it never arrives in the wrong ones.
  $effect(() => {
    const url = app.current?.artwork;
    let stale = false;
    if (url) coverColours(url).then((all) => { if (!stale) look.player = issue(all); }, () => {});
    return () => { stale = true; };
  });
  $effect(() => { look.stands = true; return () => { look.stands = false; }; });
</script>

<div class={['shell', { still: app.settings.reduceMotion, flat }]} bind:clientWidth={wide} bind:clientHeight={tall}>
  <div class="sheet">
    <main inert={over}><Pages /></main>
    {#if app.nowPlaying}<Player />{/if}
  </div>
  {#if app.fullscreen}<Full {quiet} low={76} />{/if}
  <header class={{ quiet, high: app.fullscreen }} inert={quiet} style:background={over || !look.scrolled ? 'transparent' : ground.field} style:color={app.fullscreen && app.video ? '#fff' : ground.words} style:right="{(over || look.past ? 0 : look.aside) + (over ? 0 : look.bar)}px">
    <nav aria-label="Places" data-stage="navigation">
      {#if over}<button onclick={() => (app.fullscreen ? app.setFullscreen(false) : (app.nowPlaying = false))}>Close</button>
      {:else}
        {#if app.at > 0}<button class="back" aria-label="Back" title="Back" onclick={() => app.step(-1)}><Icon name="back" size={22} /></button>{/if}
        <button aria-current={at === 'home' ? 'page' : undefined} onclick={() => app.go({ view: 'home' })}>Home</button>
        <button aria-current={at === 'library' ? 'page' : undefined} onclick={() => app.go({ view: 'library', section: app.provider.info.library[0] })}>Library</button>
        <Search />
        {#if app.provider.account === 'signedOut'}<button onclick={app.showOfficial}>Sign in</button>{/if}
        <button onclick={() => (app.menu = true)}>Settings</button>
      {/if}
    </nav>
  </header>
  <Spine {flat} {wide} {tall} {quiet} />
  <div class="over"><Menu /></div>
  <Dialogs />
</div>

<style>
  .shell {
    --paper: #ecebe7; --ink: #141312; --signal: #e2331b;
    --edge: clamp(18px, 2.5vw, 96px); --head: 72px; --spine: clamp(100px, 6.6vw, 190px); --spine-foot: 76px;
    --text: var(--ink); --muted: #55524d; --soft: #55524d; --accent: var(--ink); --action: var(--ink); --on-action: var(--paper); --raised: #dddbd5;
    --hover: color-mix(in srgb, currentColor 9%, transparent); --selected: color-mix(in srgb, currentColor 14%, transparent); --focus: currentColor;
    /* Named here, because the build breaks a width that stands directly beside `font`. */
    --wide: 122%; --thin: 62%; --plain: 100%;
    /* How far things travel when they arrive. Without movement they only fade. */
    --far: 18px;
    --art-radius: 0; --art-empty: color-mix(in srgb, currentColor 14%, transparent); --button-radius: 0; --row-radius: 0; --menu-radius: 0; --menu-ground: var(--ink); --dialog-radius: 0; --gutter: var(--edge); --slider-radius: 0;
    position: relative; height: 100%; overflow: hidden;
    background: var(--paper); color: var(--ink); font: 480 16px/1.35 'Archivo Variable', sans-serif;
  }
  .sheet { position: absolute; inset: 0 0 0 var(--spine); overflow: hidden; } .flat .sheet { inset: 0 0 var(--spine-foot); }
  main { position: absolute; inset: 0; }
  /* The page stays until the player covers it, and is back at once when the player leaves. */
  main[inert] { visibility: hidden; transition: visibility 0s 640ms; }
  .still { --far: 0px; }
  header { position: absolute; z-index: 6; top: 0; left: var(--spine); height: var(--head); display: flex; align-items: center; padding-left: var(--edge); transition: color 420ms, opacity 260ms; } .flat header { left: 0; } header.quiet { opacity: 0; }
  nav { display: flex; align-items: center; gap: clamp(16px, 1.6vw, 34px); font-size: clamp(16px, 0.86vw, 21px); font-weight: 520; }
  nav > :global(*) { animation: come 300ms cubic-bezier(0.16, 1, 0.3, 1); }
  nav > button { padding: 8px 0; } nav > button:hover { text-decoration: underline; text-underline-offset: 5px; } nav [aria-current] { font-weight: 760; } .back { display: grid; margin-left: -6px; }

  /* The menu is a piece of ink on the paper, so its words are paper. */
  .over :global(.menu) { animation: appear 180ms cubic-bezier(0.2, 0, 0, 1); } @keyframes appear { from { opacity: 0; } }
  .shell :global(dialog[open]) { animation: come 320ms cubic-bezier(0.16, 1, 0.3, 1); } .shell :global(dialog[open]::backdrop) { animation: appear 220ms; }
  .over { display: contents; --text: var(--paper); --soft: #aaa69e; --muted: var(--soft); --accent: var(--paper); }
  @keyframes come { from { opacity: 0; transform: translateY(calc(var(--far) * 0.5)); } }
  @media (max-width: 860px) { .shell { --head: 60px; } }
  @media (prefers-reduced-motion: reduce) { .shell { --far: 0px; } header { transition: none; } }
</style>
