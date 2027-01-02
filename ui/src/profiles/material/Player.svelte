<script lang="ts">
  import type { TransitionConfig } from 'svelte/transition';
  import { app, type Panel } from '../../lib/app.svelte';
  import { parts } from '../../lib/title';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Credits from '../../kit/Credits.svelte';
  import { controls } from '../../lib/controls';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Lyrics from '../../kit/Lyrics.svelte';
  import Queue from '../../kit/Queue.svelte';
  import Slider from '../../kit/Slider.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import VideoTools from '../../kit/VideoTools.svelte';
  import Block from './Block.svelte';
  import { look, still } from './look.svelte';
  import { wear } from './scheme';
  import Stage from './Stage.svelte';
  import Transport from './Transport.svelte';
  import Wave from './Wave.svelte';
  // The large player is the column at the right that grew: a container transform. The record stands on slanted bands in the
  // colours of its cover, and the words lie on a sheet beside it.
  const c = controls(app);
  const TABS: { id: Panel; label: string }[] = [{ id: 'queue', label: 'Queue' }, { id: 'lyrics', label: 'Lyrics' }, { id: 'credits', label: 'Credits' }];
  let arrived = $state(!look.stands), wide = $state(0), tall = $state(0), room = $state(0), el: HTMLElement;
  const high = $derived(wide < 860);
  // It opens out of the place where the small player stands, and goes back into it.
  const grow = (_: HTMLElement) => (): TransitionConfig => {
    if (still() || app.video || app.fullscreen) return { duration: app.fullscreen && !still() ? 430 : 0, css: () => '' };
    const from = Math.max(0, el.clientWidth - (document.querySelector('.bay')?.clientWidth ?? 380)), ease = (t: number) => 1 - (1 - t) ** 4;
    return { duration: 480, css: (t) => `clip-path: inset(0 0 0 ${from * (1 - ease(t))}px round 36px); opacity: ${Math.min(1, t * 5)}` };
  };
</script>

<section aria-label="Now playing" class={['tone', { high }]} style={wear(look.deck)} bind:this={el} transition:grow onintroend={() => (arrived = true)} bind:clientWidth={wide} bind:clientHeight={tall}>
  <div class="bands" aria-hidden="true"><i></i><i></i><i></i></div>
  <button class="btn icon close" aria-label="Close the large player" title="Close" onclick={() => (app.nowPlaying = false)}><Icon name="fold" size={24} /></button>
  <button class="btn icon full" aria-label="Full screen" title="Full screen" onclick={() => app.setFullscreen(true)}><Icon name="expand" size={20} /></button>
  <div class="object">{#if app.video && !app.fullscreen}<div class="film">{#if arrived}<VideoStage />{/if}</div>{:else}<Stage />{/if}</div>
  <div class="tools"><VideoTools /></div>
  <div class="desk"><Wave /><div class="row"><Transport big /><div class="loud"><button class="btn icon" {...c.mute()}><Icon name={c.muteIcon()} size={22} /></button><Slider {...c.volume()} /></div></div></div>
  <div class="sheet">
    {#if app.current}<div class="title" bind:clientWidth={room}>{#key app.current.id}{#if room}<Block text={parts(app.current.title).main} width={room} height={Math.max(64, tall * (high ? 0.08 : 0.15))} lines={3} most={190} />{/if}{/key}<p class="by"><Links item={app.current} /><AlbumLink sep=", " /></p></div>{/if}
    <div class="group" role="tablist">{#each TABS as t}<button class="btn" role="tab" aria-selected={app.panel === t.id} onclick={() => (app.panel = t.id)}>{t.label}</button>{/each}</div>
    {#key app.panel}<div class="body scroll" role="tabpanel">{#if app.panel === 'queue'}<Queue />{:else if app.panel === 'lyrics'}<Lyrics />{:else}<Credits />{/if}</div>{/key}
  </div>
</section>

<style>
  section { position: absolute; z-index: 9; inset: 12px 12px 12px var(--rail); margin-left: 12px; border-radius: 36px; overflow: hidden; background: var(--pri-c); color: var(--on-pri-c); --tools: var(--on-sur); --tools-on: var(--on-sur); --tools-hover: var(--hover); transition: background-color 500ms; }
  .bands { position: absolute; inset: 0 47% 0 0; overflow: hidden; } .bands i { position: absolute; top: 0; bottom: 0; transform: skewX(-8deg); transition: background-color 500ms; } .bands i:nth-child(1) { left: 16%; width: 46%; background: var(--pri); } .bands i:nth-child(2) { left: 62%; width: 9%; background: color-mix(in srgb, var(--pri) 45%, var(--pri-c)); } .bands i:nth-child(3) { left: 71%; width: 4%; background: var(--on-pri-c); }
  .close, .full { position: absolute; z-index: 3; top: 20px; left: 20px; width: 56px; height: 56px; border-radius: 28px; } .full { left: 82px; }
  .object { position: absolute; inset: 64px 50% 226px 24px; } .object { --wave: var(--on-ter); } .film { position: absolute; inset: 0; margin: auto 0; aspect-ratio: 16 / 9; max-height: 100%; border-radius: 30px; overflow: hidden; background: #000; } .tools { position: absolute; z-index: 2; left: 34px; bottom: 212px; } .tools:empty { display: none; }
  .object :global(.tools > .round[title^='Full screen']) { display: none; }
  .desk { position: absolute; left: 24px; bottom: 24px; width: calc(50% - 48px); padding: 16px 20px 18px; display: grid; gap: 12px; border-radius: 34px; background: var(--c3); color: var(--on-sur); --ground: var(--c3); }
  .row { display: flex; align-items: center; gap: 18px; } .loud { display: flex; align-items: center; gap: 12px; flex: 0 0 clamp(130px, 27%, 210px); } .loud .btn { background: none; margin-right: -6px; }
  .sheet { position: absolute; inset: 12px 12px 12px 51%; display: flex; flex-direction: column; padding: 30px 30px 0; border-radius: 28px; background: var(--sur); color: var(--on-sur); --lyrics-size: clamp(25px, 2.1vw, 52px); --lyrics-weight: 780; --lyrics-gap: 0.34em; }
  .title { flex: none; } .by { margin: 14px 0 22px; font-size: clamp(17px, 1.15vw, 26px); font-weight: 600; color: var(--on-var); } .group { flex: none; } .group .btn { flex: 1; }
  .body { flex: 1; min-height: 0; position: relative; margin: 14px -14px 0; padding: 10px 14px 20px; overflow-x: hidden; scrollbar-width: none; animation: through 300ms var(--settle); } @keyframes through { from { opacity: 0; transform: scale(0.97); } }
  .body :global(ol) { display: grid; gap: 3px; } .body :global(ol > li) { border-radius: 8px; background: var(--c2); transition: border-radius 300ms var(--spatial-fast); } .body :global(ol > li:hover) { background: var(--c4); } .body :global(ol > li.now) { border-radius: 28px; background: var(--pri); color: var(--on-pri); --muted: var(--on-pri); --accent: var(--on-pri); --text: var(--on-pri); }
  /* The line that is sung lies on a tape. */
  .body :global(.timed) { padding-inline: 0; max-width: none; letter-spacing: -0.03em; line-height: 1.12; } .body :global(.timed button) { position: relative; isolation: isolate; padding: 0.36em 0.7em 0.4em; color: var(--on-var); opacity: 1; font-stretch: 92%; } .body :global(.timed button)::before { content: ''; position: absolute; z-index: -1; inset: 0; border-radius: 0.6em; background: var(--pri); opacity: 0; transform: scaleX(0.6); transform-origin: 0 50%; transition: opacity 160ms, transform 420ms var(--spatial-fast); } .body :global(.timed .now) { color: var(--on-pri); } .body :global(.timed .now)::before { opacity: 1; transform: none; }
  .body :global(.words:not(.timed)) { font-size: 21px; font-weight: 560; } .body :global(.source) { padding-inline: 18px; font-size: 15px; letter-spacing: 0; }
  .high .bands { inset: 0 0 50%; } .high .object { inset: 50px 8px calc(50% + 176px); } .high .desk { width: auto; right: 12px; left: 12px; bottom: calc(50% + 6px); } .high .tools { display: none; } .high .sheet { inset: calc(50% + 6px) 6px 6px; padding: 20px 18px 0; --lyrics-size: clamp(23px, 3.4vw, 40px); } .high .by { margin: 8px 0 12px; } :global(.still) .body { animation: none; }
  @media (max-height: 720px) { section:not(.high) .desk { padding: 8px 18px 12px; } section:not(.high) .object { bottom: 196px; } } @media (max-height: 640px) { section:not(.high) .object { top: 16px; bottom: 164px; left: 84px; } .desk :global(.keys) { height: 56px; } .full { left: 20px; top: 84px; } .desk { gap: 4px; } }
</style>
