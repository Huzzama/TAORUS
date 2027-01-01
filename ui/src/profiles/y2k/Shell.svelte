<script lang="ts">
  import '@fontsource/michroma';
  import '@fontsource/unifrakturcook';
  import '@fontsource/stalinist-one';
  import '@fontsource/silkscreen';
  import '@fontsource-variable/bodoni-moda';
  import '@fontsource-variable/saira/wdth.css';
  import '@fontsource-variable/martian-mono/wdth.css';
  import { untrack } from 'svelte';
  import { app } from '../../lib/app.svelte';
  import { coverColours } from '../../media/shelf.svelte';
  import Dialogs from '../../kit/Dialogs.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Menu from '../../kit/Menu.svelte';
  import { night } from './colour';
  import Full from './Full.svelte';
  import Dock from './Dock.svelte';
  import { dock as scaled, look, still } from './look.svelte';
  import Pages from './Pages.svelte';
  import Player from './Player.svelte';
  import Search from './Search.svelte';
  import type { Actor, Chrome } from './stage/chrome';
  // Y2K Chrome: every page is a poster, and one piece of liquid metal rules it. This is the prototype.
  // The direction: docs/profiles/Y2K_CHROME_DESIGN_BRIEF.md.
  // From the back to the front: the page, a veil behind the player, the metal, and what is pressed.
  const at = $derived(app.route.view), c = $derived(look.now);
  let canvas = $state<HTMLCanvasElement>(), stage = $state.raw<Chrome | null>(null), dock = $state.raw<Actor | null>(null), tries = $state(0), wide = $state(0), tall = $state(0), awake = $state(!document.hidden);

  $effect(() => {
    const el = canvas;
    void tries;
    if (!el) return;
    let gone = false, made: Chrome | null = null, again = 0;
    // The metal comes when it can. The page never waits for it, and is complete without it.
    import('./stage/chrome').then(({ Chrome }) => {
      if (gone) return;
      made = new Chrome(el, () => { if (untrack(() => tries) < 3) again = window.setTimeout(() => tries++, 1200); });
      stage = made;
    }).catch((e) => console.warn('No liquid metal:', e));
    return () => { gone = true; clearTimeout(again); stage = null; made?.dispose(); };
  });
  $effect(() => () => void import('./stage/smithy').then((s) => s.forget()));
  $effect(() => stage?.size(wide, tall));
  $effect(() => stage?.visible(awake));
  $effect(() => { if (stage) stage.playing = app.playing; });
  $effect(() => { if (stage) stage.calm = app.settings.reduceMotion || still(); });
  $effect(() => stage?.tone({ ground: c.ground, accent: c.accent, light: c.words !== '#ffffff' }));
  /** In the full screen the player leaves when nothing happens, and comes back with the mouse. */
  let inside = $state(false);
  const over = $derived(app.fullscreen || app.nowPlaying), quiet = $derived(app.fullscreen && !app.awake && !inside && app.playing && !app.playback.error);
  $effect(() => { if (app.fullscreen) app.wake(); });
  $effect(() => stage?.cast({ ...(dock && !quiet ? { dock } : {}), ...(over ? look.held : look.metal) }));
  $effect(() => { const s = stage; look.stir = (ms) => s?.wake(ms); });
  // The service speaks several times a second. Only another song is a reason to draw more, so its id is watched and not the song.
  const song = $derived(app.current?.id);
  $effect(() => { void over; void app.route; void app.page; void song; stage?.wake(1100); });

  $effect(() => {
    const url = app.current?.artwork;
    let stale = false;
    if (url) coverColours(url).then((all) => { if (!stale) look.player = night(all); }, () => {});
    return () => { stale = true; };
  });
  /** The player is smaller in a small window, and its pieces keep their places. */
  const size = $derived(scaled(wide));
</script>

<svelte:document onvisibilitychange={() => (awake = !document.hidden)} />

<div class={['shell', { still: app.settings.reduceMotion }]} bind:clientWidth={wide} bind:clientHeight={tall} style:--ground={c.ground} style:--words={c.words} style:--soft={c.soft} style:--accent={c.accent} style:--on-accent={c.ink} style:--dock={size}>
  <main inert={over}><Pages /></main>
  {#if app.fullscreen}<Full {quiet} low={226 * size} />{:else if app.nowPlaying}<Player />{/if}
  <div class={['veil', { on: !over && (look.scrolled || look.plain) }]}></div>
  {#key tries}<canvas bind:this={canvas} aria-hidden="true"></canvas>{/key}
  <header class={{ plate: look.scrolled && !over, quiet }} inert={quiet}>
    <nav aria-label="Places" data-stage="navigation">
      {#if over}<button class="on" onclick={() => (app.fullscreen ? app.setFullscreen(false) : (app.nowPlaying = false))}>Close</button>
      {:else}
        {#if app.at > 0}<button class="back" aria-label="Back" title="Back" onclick={() => app.step(-1)}><Icon name="back" size={22} /></button>{/if}
        <button class={{ on: at === 'home' }} aria-current={at === 'home' ? 'page' : undefined} onclick={() => app.go({ view: 'home' })}>Home</button>
        <button class={{ on: at === 'library' }} aria-current={at === 'library' ? 'page' : undefined} onclick={() => app.go({ view: 'library', section: app.provider.info.library[0] })}>Library</button>
        <Search />
        {#if app.provider.account === 'signedOut'}<button onclick={app.showOfficial}>Sign in</button>{/if}
        <button onclick={() => (app.menu = true)}>Settings</button>
      {/if}
    </nav>
  </header>
  <Dock bind:metal={dock} {quiet} oninside={(on) => (inside = on)} />
  <div class="over"><Menu /></div>
  <div class="sheets"><Dialogs /></div>
</div>

<style>
  .shell {
    --edge: clamp(18px, 2.3vw, 64px); --head: 84px; --far: 20px; --far-n: 1;
    --text: var(--words); --muted: var(--soft); --action: var(--accent); --on-action: var(--on-accent); --raised: color-mix(in srgb, var(--words) 12%, var(--ground));
    --hover: color-mix(in srgb, currentColor 13%, transparent); --selected: color-mix(in srgb, currentColor 20%, transparent); --focus: currentColor;
    --art-radius: 0; --art-empty: color-mix(in srgb, currentColor 16%, transparent); --button-radius: 0; --row-radius: 0; --menu-radius: 0; --menu-ground: #08080c; --dialog-radius: 0; --gutter: 0px; --slider-radius: 0;
    position: relative; isolation: isolate; height: 100%; overflow: hidden; background: var(--ground); color: var(--words); font: 560 17px/1.35 'Saira Variable', sans-serif; transition: background-color 420ms, color 260ms;
  }
  .still { --far: 0px; --far-n: 0; }
  main { position: absolute; inset: 0; transition: opacity 200ms; } main[inert] { opacity: 0; visibility: hidden; transition: opacity 200ms, visibility 0s 220ms; }
  canvas { position: absolute; z-index: 2; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  .veil { position: absolute; z-index: 1; left: 0; bottom: 0; width: min(1000px, 100%); height: calc(290px * var(--dock)); background: linear-gradient(0deg, var(--ground) 62%, transparent); -webkit-mask: linear-gradient(90deg, #000 72%, transparent); mask: linear-gradient(90deg, #000 72%, transparent); pointer-events: none; opacity: 0; transition: opacity 260ms; } .veil.on { opacity: 1; }
  header { transition: opacity 260ms; } header.quiet { opacity: 0; }
  header { position: absolute; z-index: 5; top: 20px; left: calc(var(--edge) - 14px); padding: 0 6px; }
  .plate { background: var(--ground); clip-path: polygon(12px 0, 100% 0, calc(100% - 12px) 100%, 0 100%); padding: 0 18px; }
  .plate:focus-within { clip-path: none; }
  nav { display: flex; align-items: center; gap: 4px; font: 400 clamp(15px, 1vw, 20px)/1.2 Michroma, sans-serif; letter-spacing: -0.04em; }
  nav > button { padding: 11px 16px; } nav > button:hover { background: var(--hover); } .back { display: grid; }
  nav .on, nav .on:hover { background: var(--accent); color: var(--on-accent); padding: 11px 26px; clip-path: polygon(12px 0, 100% 0, calc(100% - 12px) 100%, 0 100%); }
  nav > :global(form) { margin: 0 14px; }
  .over { position: relative; z-index: 20; --text: #fff; --words: #fff; --soft: #c9cede; --muted: #c9cede; }
  .sheets { display: contents; --text: #fff; --muted: #c9cede; --soft: #c9cede; --action: #fff; --on-action: #08080c; --hover: #ffffff1f; --raised: #1a1b24; }
  @media (max-width: 760px) { .shell { --head: 74px; } nav > button { padding: 10px 9px; } nav .on, nav .on:hover { padding: 10px 18px; } nav > :global(form) { margin: 0 6px; } }
  @media (prefers-reduced-motion: reduce) { .shell { --far: 0px; --far-n: 0; transition: none; } }
</style>
