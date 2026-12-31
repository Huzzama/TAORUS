<script lang="ts">
  import { app, type Panel } from '../../lib/app.svelte';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Credits from '../../kit/Credits.svelte';
  import Links from '../../kit/Links.svelte';
  import Lyrics from '../../kit/Lyrics.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import VideoTools from '../../kit/VideoTools.svelte';
  import { MEDIA } from './media';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import Queue from '../../kit/Queue.svelte';

  const tabs: { id: Panel; label: string }[] = [{ id: 'queue', label: 'Up next' }, { id: 'lyrics', label: 'Lyrics' }, { id: 'credits', label: 'Credits' }];
</script>

<section class="player" aria-label="Player page">
  <div class="left">
    <VideoTools />
    {#if app.video && !app.fullscreen}<div class="film"><VideoStage /></div>{:else if app.settings.media.enabled && app.current && !app.fullscreen}<div class="object"><PhysicalMedia {...MEDIA} /></div>
    {:else}<div class="cover"><Artwork item={app.current} size={1200} stage /></div>{/if}
  </div>
  <div class="song"><h1>{app.current?.title ?? 'Nothing playing'}</h1>{#if app.current}<p><Links item={app.current} /><AlbumLink sep={' \u2022 '} /></p>{/if}</div>
  <div class="side">
    <div class="tabs" role="tablist">
      {#each tabs as t}<button role="tab" aria-selected={app.panel === t.id} onclick={() => (app.panel = t.id)}>{t.label}</button>{/each}
    </div>
    <div class="body scroll" role="tabpanel">
      {#if app.panel === 'queue'}<Queue />{:else if app.panel === 'lyrics'}<Lyrics />{:else}<Credits />{/if}
    </div>
  </div>
</section>

<style>
  .player { position: absolute; inset: 0; z-index: 4; background: var(--t0, #0a0909); display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(320px, 1fr); gap: 48px; padding: 28px 40px 0; }
  .left { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; padding-bottom: 28px; min-height: 0; min-width: 0; }
  .cover { width: min(100%, calc(100vh - 270px)); }
  .object { width: 100%; height: calc(100vh - 220px); }
  .film { width: 100%; aspect-ratio: 16 / 9; max-height: calc(100vh - 250px); border-radius: 6px; overflow: hidden; }
  .song { display: none; }
  .side { display: grid; grid-template-rows: auto minmax(0, 1fr); min-height: 0; }
  .tabs { display: grid; grid-template-columns: repeat(3, 1fr); border-bottom: 1px solid color-mix(in srgb, var(--t-ink, #fff) 12%, transparent); margin-bottom: 8px; }
  .tabs button { text-align: center; padding: 14px 0; color: var(--muted); font-weight: 650; box-shadow: inset 0 -2px transparent; }
  .tabs [aria-selected='true'] { color: var(--t-ink, #fff); box-shadow: inset 0 -2px var(--t-ink, #fff); }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) {
    .player { grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr); gap: 16px; padding: 16px 18px 0; }
    .left { padding: 0; gap: 12px; }
    .cover { width: min(100%, 42vh); }
    .object { height: 42vh; }
    .song { display: block; text-align: center; }
    h1 { font-size: 23px; font-weight: 720; letter-spacing: -0.015em; }
    p { color: var(--muted); margin-top: 2px; }
  }
</style>
