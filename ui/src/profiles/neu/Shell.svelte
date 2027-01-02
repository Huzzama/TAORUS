<script lang="ts">
  import '@fontsource-variable/onest';
  import '@fontsource-variable/unbounded';
  import { app } from '../../lib/app.svelte';
  import Dialogs from '../../kit/Dialogs.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Menu from '../../kit/Menu.svelte';
  import { GRAPHITE } from './colour';
  import Dock from './Dock.svelte';
  import Full from './Full.svelte';
  import { look, still, tintOf } from './look.svelte';
  import Pages from './Pages.svelte';
  import Player from './Player.svelte';
  import { clear } from './relief';
  import Search from './Search.svelte';
  // Neumorphism: the window is one piece of material under one lamp at the upper left. What can be pressed stands up,
  // what holds something is sunk in, and colour is a light below. The direction: docs/profiles/NEUMORPHISM.md.
  let wide = $state(innerWidth), nav = $state<HTMLElement>(), puck = $state<{ x: number; w: number } | null>(null), named = $state(0);
  const view = $derived(app.route.view), over = $derived(app.nowPlaying || app.fullscreen), quiet = $derived(app.fullscreen && !app.awake && app.playing && !app.playback.error);
  const room = $derived(app.fullscreen ? GRAPHITE : app.nowPlaying ? look.song.room : look.room), edge = $derived(Math.round(Math.min(64, Math.max(18, wide * 0.023))));
  const places = $derived([{ id: 'home', label: 'Home', go: () => app.go({ view: 'home' }) }, { id: 'library', label: 'Library', go: () => app.go({ view: 'library', section: app.provider.info.library[0] }) }, ...(app.offers('explore') ? [{ id: 'explore', label: 'Explore', go: () => app.go({ view: 'explore' }) }] : [])]);
  // One raised key slides along the channel to the place that is open.
  $effect(() => { void [view, wide, over, places, named]; const el = nav?.querySelector<HTMLElement>('[aria-current="page"]'); puck = el ? { x: el.offsetLeft, w: el.offsetWidth } : null; });
  $effect(() => { void document.fonts.ready.then(() => named++); });
  $effect(() => { const url = app.current?.artwork; let on = true; void tintOf(url).then((t) => { if (on) look.song = t; }); return () => { on = false; }; });
  $effect(() => { if (app.fullscreen) app.wake(); });
  $effect(() => { const t = setTimeout(() => { look.stands = true; }, 60); return () => { clearTimeout(t); look.stands = false; clear(); }; });
</script>

<div class={['shell', { night: room.dark, still: still() }]} bind:clientWidth={wide} style:--edge="{edge}px" style:--ground={room.ground} style:--ink={room.ink} style:--soft={room.soft} style:--lamp={look.song.lamp} style:--on-lamp={look.song.on} style:--live={look.song.live[room.dark ? 1 : 0]}>
  <main inert={over}><Pages /></main>
  {#if app.fullscreen}<Full {quiet} />{:else if app.nowPlaying}<Player />{/if}
  <header class={{ quiet, over }} inert={quiet}>
    {#if over}<button class="key word" onclick={() => { if (app.fullscreen) app.setFullscreen(false); else app.nowPlaying = false; }}><Icon name="back" size={20} />Close</button>
    {:else}
      <button class="key round" aria-label="Back" title="Back" disabled={app.at === 0} onclick={() => app.step(-1)}><Icon name="back" size={20} /></button>
      <nav class="channel" aria-label="Places" data-stage="navigation" bind:this={nav}>{#if puck}<i class="puck" style:width="{puck.w}px" style:translate="{puck.x}px 0"></i>{/if}{#each places as p (p.id)}<button aria-current={view === p.id ? 'page' : undefined} onclick={p.go}>{p.label}</button>{/each}</nav>
      <Search />
      <span class="gap"></span>
      {#if app.provider.account === 'signedOut'}<button class="key word" onclick={app.showOfficial}>Sign in</button>{/if}
      <button class="key word" onclick={() => (app.menu = true)}>Settings</button>
    {/if}
  </header>
  <Dock {quiet} />
  <div class="over"><Menu /></div>
  <Dialogs />
</div>

<style>
  /* The material. Every shadow in this profile is one of these, so the lamp never moves. */
  .shell, .shell :global(.material) { --hi: #ffffff; --lo: color-mix(in srgb, #7d8cab 62%, transparent); --deep: color-mix(in srgb, #66759a 58%, transparent); --rim: #ffffffd9;
    --up-s: -2px -2px 5px var(--hi), 3px 3px 7px var(--lo), inset 1px 1px 1px var(--rim); --up: -5px -5px 12px var(--hi), 6px 7px 15px var(--lo), inset 1px 1px 1px var(--rim); --up-l: -12px -12px 28px var(--hi), 16px 20px 40px var(--lo), inset 1.5px 1.5px 1px var(--rim);
    --in-s: inset 2px 2px 4px var(--deep), inset -2px -2px 4px var(--hi); --in: inset 4px 5px 10px var(--deep), inset -4px -4px 9px var(--hi); --in-l: inset 10px 12px 26px var(--deep), inset -9px -9px 20px var(--hi);
    --face: linear-gradient(145deg, color-mix(in srgb, var(--ground) 45%, #fff), var(--ground) 62%); --dome: linear-gradient(145deg, color-mix(in srgb, var(--ground) 22%, #fff), color-mix(in srgb, var(--ground) 93%, #5a6a8c)); --dish: linear-gradient(145deg, color-mix(in srgb, var(--ground) 91%, #5a6a8c), color-mix(in srgb, var(--ground) 50%, #fff)); --floor: color-mix(in srgb, var(--ground) 95%, #66759a); }
  .shell.night, .shell :global(.material.night) { --hi: #3b404c; --lo: #0c0e13; --deep: #0b0d12; --rim: #4d5362; --face: linear-gradient(145deg, #2e323c, #21242b); --dome: linear-gradient(145deg, #3a3f4b, #20232a); --dish: linear-gradient(145deg, #1b1d23, #2b2f38); --floor: #1e2027; }
  .shell { --dock: 134px; }
  .shell, .shell :global(.material) { --text: var(--ink); --muted: var(--soft); --accent: var(--live); --action: var(--ink); --on-action: var(--ground); --raised: var(--ground); --field: var(--floor); --line: color-mix(in srgb, var(--ink) 13%, transparent); --hover: color-mix(in srgb, var(--ink) 7%, transparent); --selected: color-mix(in srgb, var(--ink) 11%, transparent); --focus: var(--ink);
    --art-radius: 14px; --art-empty: var(--floor); --button-radius: 99px; --row-radius: 16px; --menu-radius: 22px; --menu-ground: var(--ground); --dialog-radius: 30px; --gutter: 0px; --tip-ground: var(--ink); --tip-ink: var(--ground); --tip-radius: 99px; }
  .shell { position: relative; isolation: isolate; height: 100%; overflow: hidden; background: var(--ground); color: var(--ink); font: 480 16.5px/1.36 'Onest Variable', 'Noto Sans CJK JP', 'Yu Gothic UI', 'Hiragino Sans', sans-serif; letter-spacing: -0.012em; transition: background-color 420ms; }
  main { position: absolute; z-index: 0; inset: 0; }
  /* A key. Raised and pressed are two layers that fade into each other, so nothing is drawn anew while it goes down. */
  :where(.shell) :global(.key) { position: relative; isolation: isolate; border-radius: 99px; font-weight: 620; color: var(--ink); transition: color 200ms; }
  :where(.shell) :global(.key)::before, :where(.shell) :global(.key)::after { content: ''; position: absolute; z-index: -1; inset: 0; border-radius: inherit; transition: opacity 170ms ease-out; }
  :where(.shell) :global(.key)::before { background: var(--face); box-shadow: var(--up); } :where(.shell) :global(.key)::after { background: var(--dish); box-shadow: var(--in); opacity: 0; }
  .shell :global(.key:is([aria-pressed='true'], [aria-selected='true'], [aria-current], :active:not(:disabled)))::before { opacity: 0; } .shell :global(.key:is([aria-pressed='true'], [aria-selected='true'], [aria-current], :active:not(:disabled)))::after { opacity: 1; }
  .shell :global(.key:active:not(:disabled))::before, .shell :global(.key:active:not(:disabled))::after { transition-duration: 50ms; }
  .shell :global(.key:is([aria-pressed='true'], [aria-selected='true'], [aria-current])) { color: var(--live); } .shell :global(.key > svg) { transition: scale 170ms; } .shell :global(.key:active:not(:disabled) > svg) { scale: 0.9; } .shell :global(.key:disabled) { color: color-mix(in srgb, var(--ink) 45%, var(--ground)); }
  .shell :global(.key:not(:disabled):hover)::before { background: var(--dome); } .shell :global(.key:focus-visible) { outline: 2px solid var(--ink); outline-offset: 4px; }
  :where(.shell) :global(.key.round) { display: grid; place-items: center; flex: none; width: 46px; height: 46px; padding: 0; border-radius: 50%; } :where(.shell) :global(.key.word) { display: inline-flex; align-items: center; gap: 8px; height: 46px; padding: 0 22px; white-space: nowrap; }
  /* A channel with one raised key in it that slides. */
  :where(.shell) :global(.channel) { position: relative; display: flex; padding: 5px; border-radius: 99px; background: var(--floor); box-shadow: var(--in); } .shell :global(.channel > button) { position: relative; height: 40px; padding: 0 20px; border-radius: 99px; font-weight: 600; color: var(--soft); transition: color 200ms; } .shell :global(.channel > button:hover), .shell :global(.channel > :is([aria-current], [aria-selected='true'])) { color: var(--ink); }
  .shell :global(.puck) { position: absolute; left: 0; top: 5px; height: 40px; border-radius: 99px; background: var(--face); box-shadow: var(--up-s); transition: translate 380ms cubic-bezier(0.3, 1.25, 0.5, 1), width 300ms cubic-bezier(0.3, 0, 0.1, 1); }
  header { position: absolute; z-index: 4; top: 0; left: 0; right: 0; display: flex; align-items: center; gap: 18px; padding: 18px var(--edge) 26px; transition: translate 400ms; pointer-events: none; } header > :global(*) { pointer-events: auto; } header.quiet { translate: 0 -100px; } header:not(.over)::before { content: ''; position: absolute; z-index: -1; inset: 0; background: linear-gradient(var(--ground) 66%, transparent); transition: background 420ms; } .gap { flex: 1; pointer-events: none; }
  .over { z-index: 20; } div.over { position: relative; display: contents; } header.over { z-index: 4; }
  .shell :global(.menu) { box-shadow: 14px 22px 50px var(--deep), 3px 5px 12px var(--lo), inset 1.5px 1.5px 1px var(--rim); }
  :global(.still) .puck, .still :global(*) { transition-duration: 1ms !important; }
  @media (max-width: 820px) { header { gap: 12px; } .shell :global(.channel > button) { padding: 0 13px; } .shell { --dock: 128px; } }
  @media (prefers-contrast: more) { .shell :global(:is(.key, .channel, .puck, .tile, .slot)) { outline: 1px solid var(--ink); } }
</style>
