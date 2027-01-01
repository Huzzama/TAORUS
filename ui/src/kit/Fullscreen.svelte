<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { clock, sized } from '../lib/format';
  import type { MediaStyle } from '../media/objects/common';
  import PhysicalMedia from '../media/PhysicalMedia.svelte';
  import Artwork from './Artwork.svelte';
  import Icon from './Icon.svelte';
  import Links from './Links.svelte';
  import Slider from './Slider.svelte';
  import VideoStage from './VideoStage.svelte';
  import Wash from './Wash.svelte';
  let { media, soft = false }: { media: MediaStyle; soft?: boolean } = $props();
  /** For a profile that asks for it. A film lies above everything and cannot fade, so then it stands at once. */
  const veil = (_: HTMLElement) => () => {
    if (!soft || app.video) return { duration: 0 };
    const still = app.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
    return { duration: still ? 150 : app.fullscreen ? 460 : 300, css: (t: number, u: number) => `opacity: ${1 - u ** 2}; transform: scale(${still ? 1 : 1 + 0.035 * u ** 3})` };
  };
  // The picture alone. The controls slide over its lower edge and leave again.
  const p = $derived(app.playback);
  let bar = $state(0), inside = $state(false);
  const shown = $derived(app.awake || inside || !app.playing || !!p.error);
  $effect(() => { app.wake(); });
</script>

<section class={['screen', { quiet: !shown }]} aria-label="Full screen" onmousemove={() => app.wake()} role="presentation" transition:veil>
  <div class="picture">{#if app.video}<VideoStage hide={shown ? bar : 0} />{:else}
    {#if app.current?.artwork && app.settings.backdrop === 'blur'}<Wash src={sized(app.current.artwork, 320)} blur={70} tone="brightness(0.34)" />{/if}
    {#if app.settings.media.enabled && app.current}<div class="object"><PhysicalMedia look={{ ...media.look, rest: 'front' }} print={media.print} quiet={!shown} large /></div>{:else}<div class="cover"><Artwork item={app.current} size={1280} /></div>{/if}{/if}</div>
  <div class="bar" bind:clientHeight={bar} inert={!shown} onpointerenter={() => (inside = true)} onpointerleave={() => (inside = false)} onfocusin={() => app.wake()} role="group" aria-label="Controls">
    <div class="line"><span>{clock(app.position) || '0:00'}</span><Slider label="Position" value={app.position} max={p.duration || 1} text="{clock(app.position)} of {clock(p.duration)}" disabled={p.advert} onchange={(v) => app.seek(v)} /><span>{clock(p.duration) || '0:00'}</span></div>
    <div class="row">
      <div class="names"><span class="clip name">{p.advert ? 'Ad' : (app.current?.title ?? 'Nothing playing')}</span><span class="clip by">{#if app.current && !p.advert}<Links item={app.current} />{/if}</span></div>
      <div class="keys">
        <button aria-label="Previous" onclick={app.previous}><Icon name="previous" size={26} /></button>
        <button aria-label={app.playing ? 'Pause' : 'Play'} onclick={() => app.toggle()}><Icon name={app.playing ? 'pause' : 'play'} size={34} /></button>
        <button aria-label="Next" onclick={app.next}><Icon name="next" size={26} /></button>
      </div>
      <div class="side">
        {#if p.quality}<span class="by clip">{p.quality}</span>{/if}
        <button aria-label={p.volume > 0 ? 'Mute' : 'Unmute'} onclick={app.mute}><Icon name={p.volume > 0 ? 'volume' : 'mute'} size={24} /></button>
        <span class="volume"><Slider label="Volume" value={p.volume} max={1} live text="{Math.round(p.volume * 100)}%" onchange={(v) => app.setVolume(v)} /></span>
        <button aria-label="Leave full screen" title="Leave full screen (Esc)" onclick={() => app.setFullscreen(false)}><Icon name="shrink" size={24} /></button>
      </div>
    </div>
  </div>
</section>

<style>
  .screen { --muted: #b9b7b4; --slider-fill: #fff; position: fixed; inset: 0; z-index: 40; background: #000; color: #fff; font: 500 15px/1.35 'Figtree Variable', sans-serif; }
  .quiet { cursor: none; }
  .picture { position: absolute; inset: 0; overflow: clip; }
  .cover { position: absolute; inset: 0 0 100px; margin: auto; width: min(70vw, 70vh); height: min(70vw, 70vh); }
  .object { position: absolute; inset: 24px 24px 116px; }
  .picture :global(.wash) { position: absolute; inset: -80px; width: calc(100% + 160px); height: calc(100% + 160px); object-fit: cover; }
  .bar { position: absolute; inset: auto 0 0; padding: 14px 28px 16px; background: #0b0b0b; transition: opacity 160ms; }
  .quiet .bar { opacity: 0; }
  .line { display: flex; align-items: center; gap: 14px; font-size: 13px; color: var(--muted); }
  .row { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 20px; margin-top: 4px; }
  .names { display: grid; min-width: 0; }
  .name { font-weight: 680; font-size: 17px; }
  .by { color: var(--muted); font-size: 14px; }
  .keys, .side { display: flex; align-items: center; gap: 8px; }
  .side { justify-content: flex-end; min-width: 0; }
  button { padding: 9px; border-radius: 50%; }
  .keys button:hover, .side button:hover { background: #ffffff1f; }
  .volume { width: 110px; flex: none; }
  @media (max-width: 760px) { .side .volume, .side .by { display: none; } .bar { padding-inline: 16px; } }
</style>
