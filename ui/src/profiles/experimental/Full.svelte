<script lang="ts">
  import type { TransitionConfig } from 'svelte/transition';
  import { app } from '../../lib/app.svelte';
  import { controls } from '../../lib/controls';
  import { clock } from '../../lib/format';
  import { lightness } from '../../media/palette';
  import { parts } from '../../lib/title';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import { PALE } from './colour';
  import { dress } from './dress.svelte';
  import { still } from './look.svelte';
  import { MEDIA } from './media';
  import Sign from './Sign.svelte';
  import Timebar from './Timebar.svelte';
  // The full screen: the name of the song fills the window, its record stands in front of it, and one band at the foot
  // holds the bars. When nothing happens the band sinks until only the bars are left.
  let { quiet }: { quiet: boolean } = $props();
  const c = controls(app), p = $derived(app.playback), pair = $derived(dress(app.current) ?? PALE);
  /** Letters behind the record are quieter than words, but still a colour of their own. */
  const back = $derived(pair.name === 'bone' ? '#bfff33' : pair.name === 'black' ? '#3a3a3e' : lightness(pair.field) > 0.8 ? '#e9e9e7' : `color-mix(in srgb, ${pair.field} 72%, #fff)`);
  let wide = $state(0), tall = $state(0);
  const LOW = 104, high = $derived(wide < tall * 1.05);
  const opens = (_: HTMLElement): TransitionConfig => (still() || app.video ? { duration: 0 } : { duration: 480, easing: (t) => 1 - (1 - t) ** 5, css: (_t, u) => `clip-path: inset(${u * 100}% 0 0 0)` });
</script>

<section aria-label="Full screen" class={{ quiet, high, film: app.video }} role="presentation" onmousemove={() => app.wake()} transition:opens bind:clientWidth={wide} bind:clientHeight={tall} style:--field={pair.field} style:--ink={pair.ink} style:--spot={pair.spot} style:--back={back}>
  {#if app.video}<VideoStage hide={quiet ? 0 : LOW} />
  {:else}
    {#key app.current?.id}{#if wide && app.current}<div class="name"><Sign text={parts(app.current.title).main} seed={app.current.id} width={wide * 0.96} height={(tall - LOW) * 0.9} least={30} disc={false} arrive /></div>{/if}{/key}
    <div class="object">{#if app.settings.media.enabled && app.current}<PhysicalMedia {...MEDIA} large {quiet} />{:else}<div class="cover"><Artwork item={app.current} size={1200} stage /></div>{/if}</div>
  {/if}
  <footer aria-label="Player" style:height="{LOW}px" onfocusin={() => app.wake()}>
    <div class="keys" inert={quiet}><button {...c.previous()}><Icon name="previous" size={26} /></button><button {...c.play()}><Icon name={c.playIcon()} size={42} /></button><button {...c.next()}><Icon name="next" size={26} /></button></div>
    <div class="song" inert={quiet}><span class="title clip" dir="auto">{p.advert ? 'Ad' : app.current?.title}</span><span class="clip">{#if p.error}{p.error}{:else if app.current}<Links item={app.current} />{/if}</span></div>
    <div class="strip"><Timebar /></div>
    <span class="clock">{clock(app.shown) || '0:00'} / {clock(p.duration) || '0:00'}</span>
    <div class="keys" inert={quiet}><button {...c.mute()}><Icon name={c.muteIcon()} size={22} /></button><button aria-label="Leave full screen" title="Leave full screen (Esc)" onclick={() => app.setFullscreen(false)}><Icon name="shrink" size={22} /></button></div>
  </footer>
</section>

<style>
  section { position: absolute; z-index: 8; inset: 0; overflow: hidden; background: var(--field); color: var(--ink); transition: background-color 200ms; --tools: var(--ink); --tools-on: currentColor; --tools-hover: color-mix(in srgb, currentColor 14%, transparent); --text: currentColor; --muted: currentColor; --accent: currentColor; } .film { background: #000; } .quiet { cursor: none; }
  .name { position: absolute; left: 2%; width: 96%; top: 0; bottom: 104px; display: grid; align-items: center; justify-items: center; color: var(--back); --disc: var(--field); } .name > :global(svg) { max-height: 90%; }
  .object { position: absolute; inset: 1.5vh 0 112px; } .cover { position: absolute; inset: 0; margin: auto; width: min(78vh, 90%); height: min-content; } .high .object { inset: 6vh 0 130px; }
  footer { position: absolute; inset: auto 0 0; display: flex; align-items: center; gap: clamp(14px, 1.8vw, 40px); padding: 0 var(--edge); background: #151517; color: #f4f2ec; --done: var(--field); --bar-high: 44px; transition: translate 320ms cubic-bezier(0.2, 0.9, 0.1, 1); } section:global(.quiet) footer { translate: 0 76px; } .film.quiet footer { translate: 0 100%; }
  .keys { display: flex; flex: none; } .keys button { display: grid; place-items: center; padding: 12px; } .keys button:hover { background: #ffffff24; } .song { display: grid; flex: none; width: clamp(130px, 17vw, 380px); } .title { font-size: clamp(20px, 1.5vw, 30px); font-weight: 820; letter-spacing: -0.02em; line-height: 1.2; }
  .strip { flex: 1; min-width: 60px; transition: translate 320ms cubic-bezier(0.2, 0.9, 0.1, 1); } .quiet .strip { translate: 0 -26px; } .clock { flex: none; font: 400 16px/1 'Geist Mono', monospace; letter-spacing: -0.03em; }
  @media (max-width: 900px) { .clock, .keys:last-child button:first-child { display: none; } .song { width: 28vw; } } :global(.still) footer, :global(.still) .strip { transition: none; }
</style>
