<script lang="ts">
  import type { TransitionConfig } from 'svelte/transition';
  import { app } from '../../lib/app.svelte';
  import { controls } from '../../lib/controls';
  import { parts } from '../../lib/title';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Slider from '../../kit/Slider.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import Block from './Block.svelte';
  import { look, still } from './look.svelte';
  import { wear } from './scheme';
  import Stage from './Stage.svelte';
  import Transport from './Transport.svelte';
  import Wave from './Wave.svelte';
  // The full screen is a poster of the song: slanted bands in the strong colours of its cover, the record on its shape with
  // the progress line around it, and the name as large as it goes. The keys leave when nobody moves.
  let { quiet }: { quiet: boolean } = $props();
  const c = controls(app);
  let wide = $state(0), tall = $state(0);
  const high = $derived(wide < tall * 1.05), colours = $derived(wear(look.of(look.song ?? look.accent, true)));
  const open = (_: HTMLElement): TransitionConfig => ({ duration: still() || app.video ? 0 : 460, css: (t, u) => `opacity: ${Math.min(1, t * 2)}; transform: scale(${1 + 0.03 * u * u})` });
</script>

<section aria-label="Full screen" class={['tone', { quiet, high, film: app.video }]} style={colours} role="presentation" onmousemove={() => app.wake()} transition:open bind:clientWidth={wide} bind:clientHeight={tall}>
  {#if app.video}<VideoStage hide={quiet ? 0 : 190} />
  {:else}
    {#key app.current?.id}<div class="bands" aria-hidden="true"><i></i><i></i><i></i><i></i></div>{/key}
    <div class="object"><Stage large {quiet} /></div>
  {/if}
  <div class="left">
    {#if !app.video}{#key app.current?.id}<div class="name">{#if wide && app.current}<Block text={parts(app.current.title).main} width={wide * (high ? 0.9 : 0.4)} height={tall * (high ? 0.17 : 0.44)} lines={4} most={420} />{/if}</div>{/key}{#if app.current}<p class="by"><Links item={app.current} /></p>{/if}{/if}
    <div class="desk" inert={quiet} onfocusin={() => app.wake()}><Wave /><Transport big />
      <div class="low"><button class="btn icon" {...c.mute()}><Icon name={c.muteIcon()} size={22} /></button><Slider {...c.volume()} />{#if app.current}<span class="save"><SaveButton item={app.current} size={22} /></span>{/if}</div></div>
  </div>
  <button class="btn leave" inert={quiet} title="Leave full screen (Esc)" onclick={() => app.setFullscreen(false)}><Icon name="shrink" size={20} />Close</button>
</section>

<style>
  section { position: absolute; z-index: 12; inset: 0; overflow: hidden; background: var(--sur); color: var(--on-sur); --bed: var(--inv); --wave: var(--on-inv); --tools: var(--on-sur); --tools-on: var(--on-sur); --tools-hover: var(--hover); } .film { background: #000; } .quiet { cursor: none; }
  .bands i { position: absolute; top: -2%; bottom: -2%; transform: skewX(-8deg); animation: paste 760ms var(--settle) backwards; } .bands i:nth-child(1) { left: 52%; width: 7%; background: var(--ter); } .bands i:nth-child(2) { left: 59%; width: 25%; background: color-mix(in srgb, var(--pri) 78%, #000); animation-delay: 60ms; } .bands i:nth-child(3) { left: 84%; width: 5%; background: var(--inv); animation-delay: 120ms; } .bands i:nth-child(4) { left: 89%; width: 30%; background: var(--ter-c); animation-delay: 180ms; } @keyframes paste { from { translate: 0 104%; } }
  .object { position: absolute; inset: 5vh 1vw 3vh 49vw; } .left { position: absolute; left: clamp(28px, 3.6vw, 80px); top: 84px; bottom: clamp(28px, 4vh, 60px); width: 40vw; display: flex; flex-direction: column; justify-content: flex-end; }
  .by { margin: 24px 0 0; font-size: clamp(22px, 1.9vw, 46px); font-weight: 680; font-stretch: 115%; letter-spacing: -0.025em; } .desk { display: grid; gap: 14px; margin-top: 30px; padding-top: 6px; transition: opacity 260ms, translate 420ms var(--settle); --wave: var(--pri); } .quiet .desk, .quiet .leave { opacity: 0; translate: 0 24px; } .quiet .leave { translate: 0 -24px; }
  .low { display: flex; align-items: center; gap: 16px; } .save :global(.save) { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 24px; background: var(--sec-c); color: var(--on-sec-c); } .leave { position: absolute; z-index: 2; top: 24px; left: clamp(28px, 3.6vw, 80px); transition: opacity 260ms, translate 420ms var(--settle), border-radius 320ms; }
  .film .left { top: auto; left: 50%; bottom: 20px; width: min(760px, 92vw); translate: -50% 0; } .film .desk { margin: 0; gap: 6px; } .film .low { display: none; }
  .high .object { inset: 31vh 3vw 27vh; } .high .left { width: auto; right: clamp(28px, 3.6vw, 80px); justify-content: space-between; } .high .by { margin-top: 12px; margin-bottom: auto; } .high .bands i:nth-child(1) { left: 6%; } .high .bands i:nth-child(2) { left: 13%; width: 60%; } .high .bands i:nth-child(3) { left: 73%; } .high .bands i:nth-child(4) { left: 78%; width: 50%; }
  .high .bands { position: absolute; inset: 30vh 0 26vh; overflow: hidden; } :global(.still) .bands i { animation: none; }
</style>
