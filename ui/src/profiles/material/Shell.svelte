<script lang="ts">
  import '@fontsource-variable/google-sans-flex/wdth.css';
  import { app } from '../../lib/app.svelte';
  import Dialogs from '../../kit/Dialogs.svelte';
  import Menu from '../../kit/Menu.svelte';
  import Full from './Full.svelte';
  import { look, seedFor, still } from './look.svelte';
  import Pages from './Pages.svelte';
  import Player from './Player.svelte';
  import Rail from './Rail.svelte';
  import { wear } from './scheme';
  import Side from './Side.svelte';
  // Material 3, pasted up like a poster: strict colour roles, shapes and springs below, and above them slanted panels,
  // tapes with names and type that fills its place. The direction: docs/profiles/MATERIAL.md.
  const over = $derived(app.nowPlaying || app.fullscreen), quiet = $derived(app.fullscreen && !app.awake && app.playing && !app.playback.error);
  $effect(() => look.watch());
  $effect(() => { const url = app.current?.artwork; let on = true; if (!url) { look.song = null; return; } void seedFor(url).then((s) => { if (on) look.song = s; }); return () => { on = false; }; });
  $effect(() => { if (app.fullscreen) app.wake(); });
  $effect(() => { const t = setTimeout(() => { look.stands = true; }, 60); return () => { clearTimeout(t); look.stands = false; }; });
  // The shared settings are a window of their own beside this one. They read the same colours from the root.
  $effect(() => {
    const root = document.documentElement, all = Object.entries(look.frame);
    for (const [k, v] of all) root.style.setProperty(`--${k}`, v);
    root.style.colorScheme = look.dark ? 'dark' : 'light';
    return () => { for (const [k] of all) root.style.removeProperty(`--${k}`); root.style.colorScheme = ''; };
  });
</script>

<div class={['shell', 'tone', { still: still() }]} style={wear(look.frame)}>
  <Rail />
  <main class="tone" style={wear(look.sheet)} inert={over}><Pages /></main>
  <div class="bay" inert={over}><Side /></div>
  {#if app.fullscreen}<Full {quiet} />{:else if app.nowPlaying}<Player />{/if}
  <div class="menus"><Menu /></div>
  <Dialogs />
</div>

<style>
  .shell { --spatial-fast: linear(0, 0.12, 0.372, 0.638, 0.853, 0.997, 1.071, 1.094, 1.086, 1.063, 1.038, 1.016, 1.002, 0.994, 0.991, 0.994, 1); --spatial: linear(0, 0.11, 0.326, 0.546, 0.726, 0.854, 0.935, 0.982, 1.005, 1.014, 1.015, 1.012, 1.009, 1.006, 1.003, 1); --opt-ease: var(--spatial-fast); --settle: cubic-bezier(0.2, 0, 0, 1); --rail: 96px; --bay: clamp(336px, 23vw, 480px); }
  /* A part of the page with colours of its own. The names that the shared parts use are made anew from its roles. */
  .shell, :where(.shell) :global(.tone) { --ground: var(--sur); --text: var(--on-sur); --muted: var(--on-var); --soft: var(--on-var); --accent: var(--pri); --action: var(--pri); --on-action: var(--on-pri); --raised: var(--c3); --field: var(--c0); --line: transparent; --hover: color-mix(in srgb, var(--on-sur) 8%, transparent); --selected: var(--sec-c); --picked: var(--sec-c); --focus: var(--on-sur);
    --art-radius: 18px; --art-empty: var(--c4); --button-radius: 99px; --row-radius: 16px; --menu-radius: 20px; --menu-ground: var(--c3); --dialog-radius: 32px; --gutter: 0px; --tip-ground: var(--inv); --tip-ink: var(--on-inv); --tip-radius: 99px; --slider-height: 16px; --slider-fill: var(--pri); --slider-rest: color-mix(in srgb, var(--pri) 24%, transparent); --opt-rest: var(--sec-c); --opt-on: var(--pri); --opt-on-ink: var(--on-pri); --opt-line: var(--outl); --opt-ground: var(--c3); --opt-soft: var(--on-var); --section-size: 30px; }
  .shell { position: relative; isolation: isolate; display: grid; grid-template-columns: var(--rail) minmax(0, 1fr) var(--bay); height: 100%; padding: 12px 12px 12px 0; gap: 12px; overflow: hidden; background: var(--c3); color: var(--on-sur); font: 460 clamp(16px, 0.5vw + 8px, 23px)/1.38 'Google Sans Flex Variable', 'Noto Sans CJK JP', 'Yu Gothic UI', 'Hiragino Sans', sans-serif; letter-spacing: -0.005em; transition: background-color 400ms; }
  main { position: relative; min-width: 0; border-radius: 36px; overflow: hidden; background: var(--sur); color: var(--on-sur); transition: background-color 400ms; } .bay { position: relative; min-width: 0; }
  .menus { position: relative; z-index: 20; display: contents; } .shell :global(.menu) { box-shadow: 0 2px 6px #0003, 0 10px 30px #0003; }
  /* Buttons. Hover and press are a film in the colour of their words, and a pressed one changes its shape. */
  :where(.shell) :global(.btn) { position: relative; isolation: isolate; display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 48px; padding: 0 24px; border-radius: 24px; background: var(--sec-c); color: var(--on-sec-c); font-weight: 640; white-space: nowrap; transition: border-radius 320ms var(--spatial-fast), background-color 200ms, color 200ms; }
  :where(.shell) :global(.btn)::after { content: ''; position: absolute; z-index: -1; inset: 0; border-radius: inherit; background: currentColor; opacity: 0; transition: opacity 150ms; } .shell :global(.btn:not(:disabled):hover)::after { opacity: 0.08; } .shell :global(.btn:not(:disabled):active)::after { opacity: 0.14; } .shell :global(.btn:not(:disabled):active) { border-radius: 12px; } .shell :global(.btn:disabled) { opacity: 0.45; } .shell :global(.btn:focus-visible) { outline: 3px solid var(--focus); outline-offset: 2px; }
  :where(.shell) :global(.btn.main) { background: var(--pri); color: var(--on-pri); } :where(.shell) :global(.btn.icon) { width: 48px; padding: 0; flex: none; } .shell :global(.btn:is([aria-pressed='true'], [aria-selected='true'], [aria-current='page'])) { background: var(--pri); color: var(--on-pri); }
  /* A connected group: small corners inside, round ones at its ends, and the chosen one is round all over. */
  :where(.shell) :global(.group) { display: flex; gap: 3px; } .shell :global(.group > .btn) { border-radius: 10px; } .shell :global(.group > .btn:first-child) { border-start-start-radius: 24px; border-end-start-radius: 24px; } .shell :global(.group > .btn:last-child) { border-start-end-radius: 24px; border-end-end-radius: 24px; } .shell :global(.group > .btn:is([aria-pressed='true'], [aria-selected='true'], [aria-current='page'])) { border-radius: 24px; }
  /* The handle of a slider is an upright bar. */
  .shell :global(.slider .knob) { scale: 1; width: 4px; height: 32px; margin-left: -2px; border-radius: 9px; box-shadow: 0 0 0 4px var(--ground); } .shell :global(.slider.held .knob) { scale: 0.6 1.1; }
  .still :global(*) { transition-duration: 1ms !important; }
  @media (max-width: 1160px) { .shell { --bay: 92px; --rail: 84px; } } @media (max-width: 620px) { .shell { --rail: 64px; --bay: 72px; gap: 6px; padding: 6px 6px 6px 0; } main { border-radius: 26px; } }
  @media (prefers-contrast: more) { .shell :global(:is(.btn, li, main)) { outline: 1px solid var(--outl); } }
</style>
