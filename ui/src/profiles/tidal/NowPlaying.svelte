<script lang="ts">
  import { app, type Panel } from '../../lib/app.svelte';
  import { sized } from '../../lib/format';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Credits from '../../kit/Credits.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Lyrics from '../../kit/Lyrics.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import VideoTools from '../../kit/VideoTools.svelte';
  import { MEDIA } from './media';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import Queue from '../../kit/Queue.svelte';
  import Wash from '../../kit/Wash.svelte';

  const tabs: { id: Panel; label: string }[] = [{ id: 'queue', label: 'Play queue' }, { id: 'lyrics', label: 'Lyrics' }, { id: 'credits', label: 'Credits' }];
</script>

<section class="stage onpicture" aria-label="Now playing">
  {#if app.current?.artwork && app.settings.backdrop === 'blur'}<Wash src={sized(app.current.artwork, 640)} blur={70} tone="brightness(0.42)" />{/if}
  <button class="close" aria-label="Close now playing" onclick={() => (app.nowPlaying = false)}><Icon name="down" /></button>
  <div class="left">
    {#if app.video && !app.fullscreen}<div class="film"><VideoStage /></div>{:else if app.settings.media.enabled && app.current && !app.fullscreen}<div class="object"><PhysicalMedia {...MEDIA} /></div>
    {:else}<div class="cover"><Artwork item={app.current} size={1280} stage /></div>{/if}
    <h1>{app.current?.title ?? 'Nothing playing'}</h1>
    {#if app.current}<p><Links item={app.current} /><span class="album"><AlbumLink /></span></p>{/if}
    <div class="tools"><VideoTools /></div>
  </div>
  <div class="right">
    <div class="tabs" role="tablist">
      {#each tabs as t}<button role="tab" aria-selected={app.panel === t.id} onclick={() => (app.panel = t.id)}>{t.label}</button>{/each}
    </div>
    <div class="body scroll" role="tabpanel">
      {#if app.panel === 'queue'}<Queue />{:else if app.panel === 'lyrics'}<Lyrics />{:else}<Credits />{/if}
    </div>
  </div>
</section>

<style>
  .stage { grid-row: 1; grid-column: 1 / -1; z-index: 5; position: relative; overflow: clip; background: #0c0c0b; display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(320px, 1fr); gap: 56px; padding: 56px 64px 0; isolation: isolate; }
  .stage :global(.wash) { position: absolute; inset: -80px; z-index: -1; width: calc(100% + 160px); height: calc(100% + 160px); object-fit: cover; }
  .close { position: absolute; top: 14px; left: 18px; padding: 8px; border-radius: 10px; }
  .close:hover { background: #ffffff1f; }
  .left { display: flex; flex-direction: column; justify-content: center; padding-bottom: 40px; min-height: 0; }
  .left > :global(*) { flex: none; }
  .cover { width: min(100%, 62vh); }
  .left .object { flex: 0 1 min(64vh, 60vw); min-height: 160px; width: 100%; }
  .film { width: 100%; aspect-ratio: 16 / 9; max-height: 62vh; border-radius: 4px; overflow: hidden; }
  .tools { align-self: flex-start; margin: 18px 0 0 -4px; }
  h1 { font-size: 34px; font-weight: 700; letter-spacing: -0.025em; margin-top: 24px; line-height: 1.12; text-wrap: balance; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; padding-bottom: 0.08em; }
  p { font-size: 17px; margin-top: 6px; color: #dcdad6; }
  .album { display: block; font-size: 15px; color: #b9b7b2; margin-top: 2px; }
  .right { display: grid; grid-template-rows: auto minmax(0, 1fr); min-height: 0; --muted: #c1beb8; }
  .tabs { display: flex; gap: 24px; padding: 0 12px 12px; }
  .tabs button { padding: 6px 0; color: var(--muted); font-weight: 650; border-bottom: 2px solid transparent; }
  .tabs [aria-selected='true'] { color: #fff; border-color: #fff; }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) {
    .stage { grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); gap: 20px; padding: 56px 20px 0; }
    .left { padding: 0; justify-content: flex-start; min-height: auto; }
    .cover { width: min(100%, 40vh); }
    .left .object { flex-basis: 42vh; }
    .tools { margin-top: 10px; }
    h1 { font-size: 26px; margin-top: 16px; }
    .right { margin: 0 -12px; }
  }
</style>
