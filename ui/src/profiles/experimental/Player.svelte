<script lang="ts">
  import type { TransitionConfig } from 'svelte/transition';
  import { app, type Panel } from '../../lib/app.svelte';
  import { parts } from '../../lib/title';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Credits from '../../kit/Credits.svelte';
  import Lyrics from '../../kit/Lyrics.svelte';
  import Links from '../../kit/Links.svelte';
  import Queue from '../../kit/Queue.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import VideoTools from '../../kit/VideoTools.svelte';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import { look, still } from './look.svelte';
  import { MEDIA } from './media';
  import { PALE } from './colour';
  import { dress } from './dress.svelte';
  import Sign from './Sign.svelte';
  // The large player: the sign of the song above the plate, its record in the middle, and what belongs to it at the right.
  // With the lyrics the record steps aside, and the line that is sung is a band across the window.
  const TABS: { id: Panel; label: string }[] = [{ id: 'queue', label: 'Queue' }, { id: 'lyrics', label: 'Lyrics' }, { id: 'credits', label: 'Credits' }];
  const c = $derived(dress(app.current) ?? PALE), sung = $derived(app.panel === 'lyrics' && !app.video);
  let wide = $state(0), tall = $state(0), side = $state(0), arrived = $state(!look.stands);
  function shut(_: HTMLElement): () => TransitionConfig {
    return () => {
      if (still() || (app.video && !app.nowPlaying)) return { duration: 0 };
      return { duration: app.nowPlaying ? 420 : 280, easing: (t) => 1 - (1 - t) ** 5, css: (_t, u) => `transform: translateY(${u * 100}%)` };
    };
  }
</script>

<section aria-label="Now playing" class={{ sung, filmed: app.video }} transition:shut onintroend={() => (arrived = true)} bind:clientWidth={wide} bind:clientHeight={tall} style:--field={c.field} style:--ink={c.ink} style:--spot={c.spot} style:--on={c.on} style:--disc={c.spot}>
  <div class="side" bind:clientWidth={side}>{#key app.current?.id}{#if side && app.current}
    <h1 class="hidden">{app.current.title}</h1><Sign text={parts(app.current.title).main} seed={app.current.id} width={side} height={wide < 1100 || wide < tall ? tall * 0.125 : Math.min(tall * 0.34, side * 0.8)} least={15} arrive />
    <p class="by"><Links item={app.current} /></p><p class="mono"><AlbumLink sep="" /></p>
  {/if}{/key}</div>
  <div class="centre">
    {#if app.video && !app.fullscreen}<div class="film">{#if arrived}<VideoStage />{/if}</div>
    {:else if sung}{:else if app.settings.media.enabled && app.current && !app.fullscreen}<PhysicalMedia {...MEDIA} />
    {:else}<div class="cover"><Artwork item={app.current} size={1200} stage /></div>{/if}
    <VideoTools />
  </div>
  <div class="right">
    <div class="tabs" role="tablist">{#each TABS as t}<button role="tab" aria-selected={app.panel === t.id} onclick={() => (app.panel = t.id)}>{t.label}</button>{/each}</div>
    {#key app.panel}<div class="body scroll" role="tabpanel">{#if app.panel === 'queue'}<Queue />{:else if app.panel === 'lyrics'}<Lyrics />{:else}<Credits />{/if}</div>{/key}
  </div>
</section>

<style>
  section { position: absolute; z-index: 5; inset: 0; display: grid; grid-template: minmax(0, 1fr) / var(--side) minmax(0, 1fr) clamp(340px, 29%, 760px); background: var(--field); color: var(--ink); transition: background-color 200ms, color 200ms; --tools: currentColor; --tools-on: currentColor; --tools-hover: color-mix(in srgb, currentColor 14%, transparent); --text: currentColor; --muted: currentColor; --soft: currentColor; --accent: currentColor; --action: currentColor; }
  .side { margin: 84px var(--edge) 0; min-width: 0; align-self: start; position: relative; z-index: 2; } .by { margin-top: 16px; font-size: clamp(19px, 1.35vw, 32px); font-weight: 740; } .mono { margin-top: 3px; font: 400 16px/1.4 'Geist Mono', monospace; letter-spacing: -0.03em; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .centre { display: grid; grid-template-rows: minmax(0, 1fr) auto; align-items: center; justify-items: center; min-width: 0; min-height: 0; padding: 70px 0 18px; } .cover { width: min(86%, 78vh); } .film { width: 100%; aspect-ratio: 16 / 9; background: #000; }
  .right { display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); min-height: 0; min-width: 0; padding: 22px var(--edge) 0 22px; background: #151517; color: #d9d9d7; --hover: #ffffff1c; --selected: #ffffff2e; --picked: #ffffff3a; --raised: #2a2a2d; }
  .tabs { display: flex; gap: 22px; margin-bottom: 12px; position: relative; z-index: 2; } .tabs button { padding: 5px 0; font-size: clamp(18px, 1.3vw, 32px); font-weight: 800; letter-spacing: -0.02em; } .tabs [aria-selected='true'] { text-decoration: underline; text-decoration-thickness: 4px; text-underline-offset: 7px; } .tabs button:hover { opacity: 0.8; }
  /* The line that is sung: a band in the second colour, and the words as large as the window allows. */
  .sung { grid-template-columns: var(--side) 0 minmax(0, 1fr); } .sung .centre { display: none; } .sung .right { grid-column: 3; background: none; color: inherit; padding-right: 0; --lyrics-size: clamp(40px, 5.3vw, 170px); --lyrics-weight: 900; --lyrics-gap: 0.04em; --hover: color-mix(in srgb, currentColor 14%, transparent); --return-ground: var(--ink); --return-ink: var(--field); }
  .sung .body { overflow-x: hidden; } .sung .tabs { justify-content: flex-end; padding-right: var(--edge); }
  .sung .body :global(.timed) { padding-inline: 0; max-width: none; font-family: 'Big Shoulders Variable', 'Noto Sans CJK JP', 'Yu Gothic UI', 'Hiragino Sans', sans-serif; line-height: 0.92; letter-spacing: -0.005em; } .sung .body :global(.timed button) { text-transform: uppercase; padding-inline: 14px var(--edge); opacity: 1; text-wrap: wrap; transition: none; } .sung .body :global(.timed .past) { color: transparent; -webkit-text-stroke: 1.6px var(--ink); } .sung .body :global(.timed .now) { background: var(--spot); color: var(--on); padding-block: 0.09em 0.05em; } .sung .body :global(.timed button:not(:disabled):hover) { opacity: 0.75; }
  .sung .body :global(.source) { padding: 0 14px; font: 400 15px/1.4 'Geist Mono', monospace; text-transform: none; letter-spacing: -0.03em; } .sung .body :global(.words:not(.timed)) { font: 440 clamp(21px, 1.7vw, 40px)/1.46 'Source Serif 4 Variable', serif; }
  @media (max-width: 1099px) and (min-aspect-ratio: 1/1) { section { bottom: var(--plate); grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) 38%; } .side { margin-top: 76px; } .mono { display: none; } .centre { grid-area: 2 / 1; padding: 6px 0 8px; } .right { grid-area: 1 / 2 / 3 / 3; } .sung { grid-template-columns: minmax(0, 1fr); } .sung .right { grid-area: 2 / 1; } }
  @media (max-aspect-ratio: 1/1) { .sung .right { --lyrics-size: clamp(38px, 8.2vw, 170px); } section, .sung { grid-template: auto 42% minmax(0, 1fr) / minmax(0, 1fr); } .sung { grid-template-rows: auto 0 minmax(0, 1fr); } .side { margin-top: 76px; max-height: 20vh; overflow: hidden; } .centre { padding-top: 8px; } .right, .sung .right { grid-area: 3 / 1; } .centre { grid-area: 2 / 1; } section { bottom: var(--plate); } .by { margin-top: 8px; } .mono { display: none; } }
</style>
