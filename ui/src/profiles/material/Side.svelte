<script lang="ts">
  import { app, type Panel } from '../../lib/app.svelte';
  import { controls } from '../../lib/controls';
  import { clock } from '../../lib/format';
  import { parts } from '../../lib/title';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import QualityPicker from '../../kit/QualityPicker.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Slider from '../../kit/Slider.svelte';
  import Block from './Block.svelte';
  import { look } from './look.svelte';
  import Ring from './Ring.svelte';
  import { wear } from './scheme';
  import { shape } from './shapes';
  import Transport from './Transport.svelte';
  import Wave from './Wave.svelte';
  // The player is a column of its own, always there, in the colours of the song. On a narrow window only its spine stays.
  const c = controls(app), idle = $derived(c.idle()), p = $derived(app.playback);
  let wide = $state(0), tall = $state(0), room = $state(0), rest = $state(0);
  const slim = $derived(wide > 0 && wide < 200), upcoming = $derived(app.queue.items.map((item, at) => ({ item, at })).slice((app.queue.index ?? -1) + 1).slice(0, Math.max(0, Math.floor((rest - 40) / 59))));
  const show = (panel: Panel) => { app.panel = panel; app.nowPlaying = true; }, open = () => { app.nowPlaying = true; };
</script>

<aside aria-label="Player" class={['tone', { slim, idle }]} style={wear(look.deck)} bind:clientWidth={wide} bind:clientHeight={tall}>
  {#if slim}
    <button class="cover" aria-label="Open the large player" disabled={idle} onclick={open}><span class="ring"><Ring waves={14} thick={6} /></span><span class="pic" style:clip-path={shape('circle')}><Artwork item={app.current} size={200} stage /></span></button>
    <button class={['big', { on: app.playing }]} {...c.play()}><Icon name={c.playIcon()} size={30} /></button>
    <button class="btn icon" {...c.next()}><Icon name="next" size={24} /></button><button class="btn icon" {...c.previous()}><Icon name="previous" size={24} /></button>
    <span class="spine clip" aria-hidden="true">{app.current ? parts(app.current.title).main : ''}</span>
    <button class="btn icon" aria-label="Queue" title="Queue" onclick={() => show('queue')}><Icon name="queue" size={22} /></button>
    <button class="btn icon" aria-label="Full screen" title="Full screen" disabled={idle} onclick={() => app.setFullscreen(true)}><Icon name="expand" size={20} /></button>
  {:else}
    <div class="stage" style:height="{Math.min(wide - 44, tall * 0.4)}px">
      <i class={['turn', { on: app.playing }]} style:clip-path={shape('cookie12')}></i>
      <button class="cover" aria-label="Open the large player" disabled={idle} onclick={open}>{#key app.current?.id}<span class="pic" style:clip-path={shape(app.playing ? 'cookie4' : 'square')}><Artwork item={app.current} size={640} stage /></span>{/key}</button>
      <span class="full"><button class="btn icon" aria-label="Full screen" title="Full screen" disabled={idle} onclick={() => app.setFullscreen(true)}><Icon name="expand" size={20} /></button></span>
      {#if app.current && !p.advert}<span class="keep"><SaveButton item={app.current} size={22} /></span>{/if}
    </div>
    <div class="names" bind:clientWidth={room} data-stage="title">
      {#key app.current?.id}<button class="name" disabled={idle} onclick={open}>{#if room}<Block tag="span" text={p.advert ? 'Ad' : app.current ? parts(app.current.title).main : 'Nothing playing'} width={room} height={Math.max(58, Math.min(118, tall * 0.11))} lines={3} most={100} least={21} />{/if}</button>{/key}
      <p class="by clip">{#if p.advert}Your music continues after this{:else if p.error}{p.error}{:else if app.current}<Links item={app.current} />{:else}Choose something to start{/if}</p>
    </div>
    <Wave />
    <Transport />
    <div class="loud"><button class="btn icon mute" {...c.mute()}><Icon name={c.muteIcon()} size={22} /></button><Slider {...c.volume()} /><QualityPicker icon /></div>
    <div class="group views">{#if app.offers('lyrics')}<button class="btn" disabled={idle} onclick={() => show('lyrics')}>Lyrics</button>{/if}<button class="btn" onclick={() => show('queue')}>Queue</button>{#if app.can('credits').status !== 'unavailable'}<button class="btn" disabled={idle} onclick={() => show('credits')}>Credits</button>{/if}</div>
    <div class="next" bind:clientHeight={rest}>{#if upcoming.length}<h2>Up next</h2><ol>{#each upcoming as u (u.at)}<li><button onclick={() => app.jump(u.at)} aria-label="Play {u.item.title}" oncontextmenu={(e) => app.openMenu(e, { item: u.item, index: u.at, inQueue: true })}><span class="art"><Artwork item={u.item} size={120} /></span><span class="two"><span class="clip">{u.item.title}</span><span class="clip who">{u.item.artists.map((a) => a.name).join(', ') || u.item.subtitle}</span></span><span class="time">{clock(u.item.duration)}</span></button></li>{/each}</ol>{/if}</div>
  {/if}
</aside>

<style>
  aside { --ground: var(--pri-c); --ink: var(--on-pri-c); --focus: var(--on-pri-c); position: absolute; inset: 0; display: flex; flex-direction: column; gap: 14px; padding: 22px; border-radius: 36px; overflow: hidden; background: var(--pri-c); color: var(--on-pri-c); transition: background-color 500ms, color 500ms; }
  aside :global(.btn) { background: color-mix(in srgb, var(--pri) 20%, var(--pri-c)); color: inherit; }
  .stage { position: relative; flex: none; display: grid; place-items: center; } .turn { position: absolute; height: 106%; aspect-ratio: 1; background: var(--ter); animation: turn 60s linear infinite paused; } .turn.on { animation-play-state: running; } @keyframes turn { to { rotate: 1turn; } }
  .stage .cover { position: relative; height: 90%; aspect-ratio: 1; transition: scale 400ms var(--spatial-fast); } .stage .cover:hover { scale: 1.025; } .stage .cover:active { scale: 0.97; } .pic { display: block; --art-radius: 0; transition: clip-path 620ms var(--settle); animation: put 480ms var(--spatial); } @keyframes put { from { opacity: 0; scale: 0.8; rotate: -12deg; } } .cover:focus-visible { outline: 3px solid var(--focus); outline-offset: 4px; border-radius: 40px; }
  .full, .keep { position: absolute; top: -4px; right: -6px; } .keep { right: auto; left: -6px; } .keep :global(.save) { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 24px; background: color-mix(in srgb, var(--pri) 20%, var(--pri-c)); color: inherit; }
  .names { flex: none; } .name { display: block; width: 100%; text-align: start; } .name:disabled { opacity: 1; } .by { margin: 9px 0 0; font-size: 1.07em; font-weight: 600; }
  .loud { display: flex; align-items: center; gap: 14px; flex: none; } .loud :global(.quality) { margin: 0; } .loud .mute { background: none; margin: 0 -8px 0 -6px; } .views > .btn { flex: 1; padding: 0 10px; }
  .next { flex: 1 1 0; min-height: 0; overflow: hidden; } .next h2 { font-size: 19px; font-weight: 820; font-stretch: 130%; letter-spacing: -0.025em; margin: 6px 0 8px; } ol { display: grid; gap: 3px; } ol button { display: flex; align-items: center; gap: 12px; width: 100%; height: 56px; padding: 0 14px 0 8px; text-align: start; border-radius: 8px; background: color-mix(in srgb, var(--pri) 11%, var(--pri-c)); transition: border-radius 300ms var(--spatial-fast), background-color 160ms; } li:first-child button { border-start-start-radius: 20px; border-start-end-radius: 20px; } li:last-child button { border-end-start-radius: 20px; border-end-end-radius: 20px; } ol button:hover { background: color-mix(in srgb, var(--pri) 24%, var(--pri-c)); border-radius: 28px !important; } .art { width: 40px; flex: none; --art-radius: 10px; } .two { flex: 1; min-width: 0; display: grid; font-weight: 620; line-height: 1.25; } .who { font-size: 0.88em; font-weight: 480; } .time { font-size: 0.85em; font-variant-numeric: tabular-nums; }
  .slim { align-items: center; padding: 10px 0 14px; gap: 10px; border-radius: 32px; } .slim .cover { position: relative; width: calc(100% - 20px); aspect-ratio: 1; flex: none; } .slim .pic { position: absolute; inset: 11%; } .ring { position: absolute; inset: 0; } .big { display: grid; place-items: center; width: 64px; height: 64px; max-width: 88%; flex: none; border-radius: 32px; background: var(--pri); color: var(--on-pri); transition: border-radius 360ms var(--spatial-fast); } .big.on { border-radius: 20px; } .big:active { border-radius: 12px; }
  .spine { flex: 1 1 0; min-height: 0; writing-mode: vertical-rl; rotate: 180deg; font-size: 30px; font-weight: 900; font-stretch: 75%; letter-spacing: -0.03em; line-height: 1; text-transform: uppercase; text-align: center; }
  :global(.still) :is(.pic, .turn) { animation: none; } @media (max-height: 670px) { aside:not(.slim) { gap: 9px; } .loud { display: none; } }
</style>
