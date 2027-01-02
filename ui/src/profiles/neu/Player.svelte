<script lang="ts">
  import type { TransitionConfig } from 'svelte/transition';
  import { app, type Panel } from '../../lib/app.svelte';
  import { parts } from '../../lib/title';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Credits from '../../kit/Credits.svelte';
  import Links from '../../kit/Links.svelte';
  import Lyrics from '../../kit/Lyrics.svelte';
  import Queue from '../../kit/Queue.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import VideoTools from '../../kit/VideoTools.svelte';
  import Deck from './Deck.svelte';
  import { look, still } from './look.svelte';
  import Sculpt from './Sculpt.svelte';
  // The large player is a machine: a raised deck with the record on it, and the name of the song, which is a second
  // progress line. What has been played stands up, and what is still to come is sunk.
  const TABS: { id: Panel; label: string }[] = [{ id: 'queue', label: 'Queue' }, { id: 'lyrics', label: 'Lyrics' }, { id: 'credits', label: 'Credits' }];
  let room = $state({ w: 0, h: 0 }), arrived = $state(!look.stands), wide = $state(0), tall = $state(0), tabs = $state<HTMLElement>(), puck = $state<{ x: number; w: number } | null>(null), named = $state(0);
  const high = $derived(wide < tall * 1.05 || wide < 820);
  // The full screen comes over it and leaves above it. Meanwhile it stays whole, or the page below would shine through.
  const shut = (_: HTMLElement) => (): TransitionConfig => (app.fullscreen || look.full ? { duration: still() || app.video || !app.fullscreen ? 0 : 430, css: () => '' } : { duration: still() || app.video ? 0 : 320, css: (t) => `opacity: ${t}; ${t < 1 ? `transform: translateY(${(1 - t) * 26}px)` : ''}` });
  const day = $derived(look.song.room);
  $effect(() => { void [app.panel, wide, named]; const el = tabs?.querySelector<HTMLElement>('[aria-selected="true"]'); puck = el ? { x: el.offsetLeft, w: el.offsetWidth } : null; });
  $effect(() => { void document.fonts.ready.then(() => named++); });
</script>

<section aria-label="Now playing" class={['material', { high }]} style:--ground={day.ground} style:--ink={day.ink} style:--soft={day.soft} style:--live={look.song.live[0]} style:color={day.ink} transition:shut onintroend={() => (arrived = true)} bind:clientWidth={wide} bind:clientHeight={tall}>
  {#if app.video && !app.fullscreen}<div class="plate film"><div>{#if arrived}<VideoStage />{/if}</div></div>{:else}<div class="plate"><div class="object"><Deck /></div></div>{/if}
  <div class="tools"><VideoTools /></div>
  <div class="side">
    {#if app.current}{#key app.current.id}<div class="title" bind:clientWidth={room.w} bind:clientHeight={room.h}>{#if room.w}<Sculpt text={parts(app.current.title).main} way="song" glow={look.song.lamp} lit={0.35} width={room.w} height={room.h} lines={3} most={112} least={30} />{/if}</div>{/key}<p class="by"><Links item={app.current} /><AlbumLink sep=", " /></p>{/if}
    <div class="channel" role="tablist" bind:this={tabs}>{#if puck}<i class="puck" style:width="{puck.w}px" style:translate="{puck.x}px 0"></i>{/if}{#each TABS as t}<button role="tab" aria-selected={app.panel === t.id} onclick={() => (app.panel = t.id)}>{t.label}</button>{/each}</div>
    <div class="well">{#key app.panel}<div class="body scroll" role="tabpanel">{#if app.panel === 'queue'}<Queue />{:else if app.panel === 'lyrics'}<Lyrics />{:else}<Credits />{/if}</div>{/key}</div>
  </div>
</section>

<style>
  section { position: absolute; z-index: 1; inset: 0; background: var(--ground); transition: background-color 420ms; --tools: var(--soft); --tools-on: var(--ink); --tools-hover: var(--hover); }
  .plate { position: absolute; inset: 90px calc(43% + 22px) calc(var(--dock) + 28px) var(--edge); border-radius: 48px; background: var(--face); box-shadow: var(--up-l); } .object { position: absolute; inset: 20px 20px 14px; } .film > div { position: absolute; inset: 22px; margin: auto 0; aspect-ratio: 16 / 9; max-height: calc(100% - 44px); border-radius: 30px; overflow: hidden; background: #000; box-shadow: 0 0 0 9px var(--floor); } .tools { position: absolute; left: calc(var(--edge) + 20px); bottom: calc(var(--dock) + 34px); }
  .side { position: absolute; inset: 0 0 0 57%; display: grid; grid-template: auto auto auto minmax(0, 1fr) / minmax(0, 1fr); padding: 96px var(--edge) calc(var(--dock) + 28px) 26px; --lyrics-size: clamp(25px, 1.95vw, 50px); --lyrics-weight: 720; --lyrics-gap: 0.5em; }
  .title { height: 15vh; display: grid; align-items: end; } .by { margin: 14px 0 0; font-size: clamp(17px, 1.15vw, 26px); font-weight: 560; color: var(--soft); } .channel { justify-self: start; margin: 18px 0; }
  .well { position: relative; min-height: 0; border-radius: 36px; background: var(--floor); box-shadow: var(--in-l); } .body { -webkit-mask: linear-gradient(#0000, #000 18px calc(100% - 18px), #0000); mask: linear-gradient(#0000, #000 18px calc(100% - 18px), #0000); } .body :global(ol .now) { border-radius: 18px; background: var(--face); box-shadow: var(--up-s); } .body { position: absolute; inset: 10px 8px; padding: 12px 14px; overflow-x: hidden; scrollbar-width: none; border-radius: 28px; }
  .body :global(.timed) { padding-inline: 0; max-width: none; letter-spacing: -0.035em; line-height: 1.14; } .body :global(.timed button) { position: relative; isolation: isolate; padding: 0.42em 0.72em; color: var(--soft); opacity: 1; } .body :global(.timed .now) { color: var(--ink); }
  /* The line that is sung comes up out of the well. */
  .body :global(.timed button)::before { content: ''; position: absolute; z-index: -1; inset: 0; border-radius: 0.72em; background: var(--face); box-shadow: var(--up); opacity: 0; transform: scale(0.97); transition: opacity 260ms, transform 340ms cubic-bezier(0.3, 1.3, 0.5, 1); } .body :global(.timed .now)::before { opacity: 1; transform: none; }
  .body :global(.words:not(.timed)) { font-size: 21px; font-weight: 540; } .body :global(.source) { padding-inline: 18px; font-size: 15px; letter-spacing: 0; }
  .high .plate { inset: 84px var(--edge) 52%; } .high .side { inset: 48% 0 0 0; padding: 20px var(--edge) calc(var(--dock) + 16px); --lyrics-size: clamp(23px, 3.6vw, 42px); } .high .title { height: 7vh; } .high .tools { bottom: 53%; }
</style>
