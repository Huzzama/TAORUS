<script lang="ts">
  import { app, type Panel } from '../../lib/app.svelte';
  import { controls } from '../../lib/controls';
  import { clock } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import QualityPicker from '../../kit/QualityPicker.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Slider from '../../kit/Slider.svelte';
  import type { Body } from './glass';
  import { look } from './look.svelte';
  // The player: pieces of glass that stand so close that they hold on to each other. The song is a liquid in a tube, and
  // its end is a drop that can be pulled. While it is pulled, a bubble rises out of the glass and says where you are.
  // The grounds lie under the glass and the controls above it, so nothing that is read is ever bent.
  let { dark, quiet = false, body = $bindable() }: { dark: boolean; quiet?: boolean; body: (() => Body[] | null) | null } = $props();
  const c = controls(app), idle = $derived(c.idle()), p = $derived(app.playback), part = $derived(p.duration ? Math.min(1, app.shown / p.duration) : 0);
  let foot = $state<HTMLElement>(), tube = $state<HTMLElement>(), press = $state(false);
  const held = $derived(app.held !== null);
  $effect(() => {
    const f = foot, t = tube;
    body = !f ? null : () => {
      const all: Body[] = [...f.querySelectorAll<HTMLElement>('[data-glass]')].flatMap((el) => {
        const r = el.getBoundingClientRect(), k = el.dataset.glass === 'play' && press ? 0.9 : 1, h = (r.height / 2) * k;
        return r.width ? [{ x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.max(0, r.width / 2 - h), h: 0, r: h, deep: 19, pane: true, melt: 20, quick: 1.5 }] : [];
      });
      const r = t?.getBoundingClientRect();
      if (r?.width && !idle) {
        const x = r.left + r.width * part, top = f.getBoundingClientRect().top;
        // It waits inside the glass and rises through it.
        all.push({ x, y: held ? top - 42 : top + 42, w: held ? 14 : 0, h: 0, r: held ? 23 : 1, deep: 15, pane: true, melt: held ? 46 : 0, quick: 2 });
      }
      return all;
    };
  });
  $effect(() => { void part; void held; look.wake(held ? 300 : 30); });
  $effect(() => { void app.current?.id; void p.advert; look.wake(600); });
  function show(panel: Panel) {
    if (app.nowPlaying && !app.fullscreen && app.panel === panel) return void (app.nowPlaying = false);
    app.panel = panel; app.nowPlaying = true;
    if (app.fullscreen) app.setFullscreen(false);
  }
  const open = () => { if (app.fullscreen) app.setFullscreen(false); else app.nowPlaying = !app.nowPlaying; };
</script>

<footer bind:this={foot} aria-label="Player" class={{ dark, quiet }} inert={quiet} ontransitionrun={() => look.wake(700)} onpointermove={() => { if (app.fullscreen) app.wake(); }} onfocusin={() => { if (app.fullscreen) app.wake(); }}>
  <div class="piece art" data-glass="art"><i class="ground"></i><button class="up" aria-label={app.nowPlaying ? 'Close the large player' : 'Open the large player'} disabled={idle} onclick={open}>{#key app.current?.id}<span><Artwork item={app.current} size={240} round /></span>{/key}</button></div>
  <div class="piece ring" data-glass="ring"><i class="ground"></i><button class="up" {...c.previous()}><Icon name="previous" size={22} /></button></div>
  <div class="piece ring play" data-glass="play" data-stage="transport"><i class="ground"></i><button class={['up', { busy: app.busy }]} {...c.play()} onpointerdown={() => { press = true; look.wake(400); }} onpointerup={() => (press = false)} onpointerleave={() => (press = false)}><Icon name={c.playIcon()} size={40} /></button></div>
  <div class="piece ring" data-glass="ring"><i class="ground"></i><button class="up" {...c.next()}><Icon name="next" size={22} /></button></div>
  <div class="piece main" data-glass="main"><i class="ground"></i>
    <div class="song up" data-stage="title">
      <button class="name clip" dir="auto" disabled={idle} onclick={open}>{p.advert ? 'Ad' : (app.current?.title ?? 'Nothing playing')}</button>
      <span class="by clip">{#if p.advert}Your music continues after this{:else if p.error}{p.error}{:else if app.current}<Links item={app.current} />{:else}Choose something to start{/if}</span>
      <span class="tools">
        {#if c.shuffle()}<button class="mode" {...c.shuffle()}><Icon name="shuffle" size={18} /></button>{/if}
        {#if c.repeat()}<button class="mode" {...c.repeat()}><Icon name={c.repeatIcon()} size={18} /></button>{/if}
        {#if app.current && !p.advert}<SaveButton item={app.current} size={18} />{/if}
        <QualityPicker icon />
      </span>
    </div>
    <div class="time" data-stage="progress"><span class="clock up">{clock(app.shown) || '0:00'}</span>
      <div class="tube" bind:this={tube}><i class="hollow"></i><i class="full" style:width="{part * 100}%"></i>{#if !idle}<i class={["drop up", { held }]} style:left="{part * 100}%"></i>{/if}<span class="up"><Slider {...c.position()} tip={undefined} /></span>{#if held}<i class="bubble" style:left="{part * 100}%"></i><output class="up" style:left="{part * 100}%">{clock(app.shown) || '0:00'}</output>{/if}</div>
      <span class="clock up">{clock(p.duration) || '0:00'}</span></div>
  </div>
  {#if app.offers('lyrics')}<div class="piece word" data-glass="word"><i class="ground"></i><button class="up" aria-pressed={app.nowPlaying && app.panel === 'lyrics'} disabled={idle} onclick={() => show('lyrics')}>Lyrics</button></div>{/if}
  <div class="piece word" data-glass="word"><i class="ground"></i><button class="up" aria-pressed={app.nowPlaying && app.panel === 'queue'} onclick={() => show('queue')}>Queue</button></div>
  <div class="piece loud" data-glass="loud"><i class="ground"></i><button class="up" {...c.mute()}><Icon name={c.muteIcon()} size={20} /></button><span class="volume up"><Slider {...c.volume()} /></span></div>
  <div class="piece ring last" data-glass="ring"><i class="ground"></i><button class="up" aria-label={app.fullscreen ? 'Leave full screen' : 'Full screen'} title={app.fullscreen ? 'Leave full screen (Esc)' : 'Full screen'} disabled={idle && !app.fullscreen} onclick={() => app.setFullscreen(!app.fullscreen)}><Icon name={app.fullscreen ? 'shrink' : 'expand'} size={18} /></button></div>
</footer>

<style>
  /* No layer of its own here: the grounds go under the glass and the controls above it, and both are named in the shell. */
  footer { position: absolute; left: var(--edge); right: var(--edge); bottom: 22px; height: 92px; display: flex; align-items: center; justify-content: center; gap: 5px; transition: bottom 460ms cubic-bezier(0.3, 0, 0.1, 1); pointer-events: none;
    --pane: #ffffffb8; --glass-ink: #0b0b0d; --soft-ink: #3e3f46; } .quiet { bottom: -130px; } .dark { --pane: #24252bb0; --glass-ink: #fff; --soft-ink: #d3d4da; }
  footer { --text: var(--glass-ink); --muted: var(--soft-ink); --soft: var(--soft-ink); --accent: var(--glass-ink); --raised: color-mix(in srgb, var(--pane) 30%, var(--ground)); --hover: color-mix(in srgb, var(--glass-ink) 12%, transparent); --slider-rest: color-mix(in srgb, var(--glass-ink) 22%, transparent); --slider-fill: var(--glass-ink); --slider-height: 4px; color: var(--glass-ink); }
  .piece { position: relative; flex: none; height: 54px; border-radius: 99px; pointer-events: auto; } .up { position: relative; z-index: 5; }
  .ground { position: absolute; z-index: 1; inset: 0; border-radius: inherit; background: var(--pane); -webkit-backdrop-filter: blur(16px) saturate(1.5); backdrop-filter: blur(16px) saturate(1.5); box-shadow: inset 0 0 0 1px #ffffff40; transition: background-color 300ms; }
  button:disabled { opacity: 0.5; } .ring { width: 54px; } .ring > button { display: grid; place-items: center; width: 100%; height: 100%; border-radius: 50%; } .ring > button:not(:disabled):hover, .word > button:hover { background: var(--hover); }
  .play { width: 88px; height: 88px; } .art { width: 78px; height: 78px; } .art > button { display: block; width: 100%; padding: 8px; border-radius: 50%; } .art > button:disabled { opacity: 1; } .art span { display: block; animation: swap 420ms cubic-bezier(0.16, 1, 0.3, 1); } @keyframes swap { from { opacity: 0; transform: scale(0.6); } }
  .main { flex: 1 1 300px; min-width: 0; max-width: 620px; height: 84px; display: grid; grid-template-rows: auto auto; align-content: center; gap: 5px; padding: 0 30px; }
  .song { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 12px; } .name { text-align: start; font-size: 19px; font-weight: 700; letter-spacing: -0.03em; line-height: 1.2; } .name:disabled { opacity: 1; } .name:not(:disabled):hover { text-decoration: underline; text-underline-offset: 3px; } .by { grid-row: 2; font-size: 15px; line-height: 1.25; color: var(--soft-ink); }
  .tools { grid-area: 1 / 2 / 3 / 3; display: flex; align-items: center; } .tools button, .tools > :global(button) { display: grid; place-items: center; width: 34px; height: 34px; padding: 0; margin: 0; border-radius: 50%; } .tools button:not(:disabled):hover { background: var(--hover); } .mode[aria-pressed='true'], .mode[aria-pressed='true']:hover { background: var(--glass-ink); color: var(--ground); }
  .time { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 14px; } .clock { font: 400 14px/1 'Geist Mono', monospace; letter-spacing: -0.04em; }
  .tube { position: relative; height: 12px; } .hollow, .full { position: absolute; z-index: 1; left: 0; top: 2px; height: 8px; border-radius: 9px; } .hollow { right: 0; background: color-mix(in srgb, var(--glass-ink) 20%, transparent); } .full { background: var(--song); min-width: 8px; }
  /* The drop at the end of the liquid: light from above, and the colour of the song gathered at its foot. */
  .drop { position: absolute; top: 50%; width: 20px; height: 20px; margin: -10px; border-radius: 50%; background: radial-gradient(circle at 34% 26%, #fff 0 9%, #fff0 26%), radial-gradient(circle at 60% 84%, color-mix(in srgb, var(--song) 45%, #fff) 0, #fff0 56%), color-mix(in srgb, var(--song) 62%, #ffffffb0); box-shadow: inset 0 0 0 1.2px #ffffffb0, inset 0 -3px 5px #0003, 0 2px 7px #0005; transition: scale 260ms cubic-bezier(0.3, 1.7, 0.5, 1); pointer-events: none; } .time:hover .drop { scale: 1.15; } .drop.held { scale: 1.6; }
  .tube > span { position: absolute; inset: -12px 0; --slider-rest: transparent; --slider-fill: transparent; } .tube > span > :global(.slider) { height: 100%; }
  .bubble { position: absolute; z-index: 1; bottom: calc(100% + 106px); width: 72px; height: 44px; margin-left: -36px; translate: 0 50%; border-radius: 99px; background: var(--pane); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); animation: show 200ms 90ms backwards; }
  output { position: absolute; bottom: calc(100% + 106px); translate: -50% 50%; font-size: 19px; font-weight: 720; letter-spacing: -0.03em; color: var(--glass-ink); animation: show 160ms 60ms backwards; pointer-events: none; } @keyframes show { from { opacity: 0; } }
  .word > button { height: 100%; padding: 0 19px; border-radius: 99px; font-size: 16px; font-weight: 640; } .word [aria-pressed='true'], .word [aria-pressed='true']:hover { background: var(--glass-ink); color: var(--ground); }
  .loud { display: flex; align-items: center; padding: 0 20px 0 6px; } .loud > button { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 50%; } .loud > button:hover { background: var(--hover); } .volume { width: 78px; }
  .busy { animation: wait 700ms ease-in-out infinite alternate; } @keyframes wait { to { opacity: 0.45; } } :global(.still) .busy, :global(.still) .art span { animation: none; } :global(.still) footer { transition: none; }
  @media (max-width: 1240px) { .volume { display: none; } .loud { padding: 0 6px; } } @media (max-width: 1060px) { .art, .loud, .tools > :global(:not(:first-child)) { display: none; } } @media (max-width: 860px) { .word, .tools, .ring:not(.play):not(.last) { display: none; } .main { padding: 0 24px; } }
  @media (min-width: 2200px) { .main { max-width: 860px; } }
</style>
