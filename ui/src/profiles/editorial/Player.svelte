<script lang="ts">
  import { app, type Panel } from '../../lib/app.svelte';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Credits from '../../kit/Credits.svelte';
  import Links from '../../kit/Links.svelte';
  import Lyrics from '../../kit/Lyrics.svelte';
  import Queue from '../../kit/Queue.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import VideoTools from '../../kit/VideoTools.svelte';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import { lightness } from '../../media/palette';
  import { look } from './look.svelte';
  import { MEDIA } from './media';
  import { cross, sheetUp } from './moves';
  import Title from './Title.svelte';
  // The large player is a spread: on the page of colour the song and its record, on the other what belongs to it.
  // With the lyrics the spread turns round: they take the larger page and become its poster.
  const tabs: { id: Panel; label: string }[] = [{ id: 'queue', label: 'Queue' }, { id: 'lyrics', label: 'Lyrics' }, { id: 'credits', label: 'Credits' }];
  const c = $derived(look.player), poster = $derived(app.panel === 'lyrics' && !app.video), night = $derived(lightness(c.field) > 0.72);
  let room = $state(0), tall = $state(0), wide = $state(0);
  /** A film lies above every page and would be there before the player is. It waits until the player stands. */
  let arrived = $state(!look.stands);
</script>

<section aria-label="Now playing" class={{ poster, night, filmed: app.video }} transition:sheetUp onintroend={() => (arrived = true)} bind:clientHeight={tall} bind:clientWidth={wide} style:--field={c.field} style:--words={c.words} style:--soft={c.soft}>
  <div class="left">
    {#key app.current?.id}<div class="song" bind:clientWidth={room}>
      {#if room && tall}<Title text={app.current?.title ?? 'Nothing playing'} width={room} height={tall * (wide < Math.max(820, tall) ? 0.13 : app.video ? 0.17 : poster ? 0.3 : 0.27)} />{/if}
      {#if app.current}<p><Links item={app.current} /><AlbumLink sep=", " /></p>{/if}
    </div>{/key}
    {#if app.video && !app.fullscreen}<div class="film">{#if arrived}<VideoStage />{/if}</div>
    {:else if app.settings.media.enabled && app.current && !app.fullscreen}<div class="object"><PhysicalMedia {...MEDIA} /></div>
    {:else}<div class="object flatly"><div class="cover"><Artwork item={app.current} size={1200} stage /></div></div>{/if}
    <VideoTools />
  </div>
  <div class="right">
    <div class="tabs" role="tablist">{#each tabs as t}<button role="tab" aria-selected={app.panel === t.id} onclick={() => (app.panel = t.id)}>{t.label}</button>{/each}</div>
    {#key app.panel}<div class="body scroll" role="tabpanel" out:cross>{#if app.panel === 'queue'}<Queue />{:else if app.panel === 'lyrics'}<Lyrics />{:else}<Credits />{/if}</div>{/key}
  </div>
</section>

<style>
  section { position: absolute; inset: 0; z-index: 5; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr) clamp(360px, 36%, 1100px); background: var(--field); color: var(--words); transition: background-color 520ms, color 420ms;
    --tools: var(--soft); --tools-on: currentColor; --tools-hover: color-mix(in srgb, currentColor 14%, transparent); }
  .left { display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); justify-items: center; min-width: 0; min-height: 0; padding: calc(var(--head) + 4px) 0 18px; --text: currentColor; --muted: var(--soft); --accent: currentColor; --action: currentColor; }
  .song { justify-self: stretch; margin: 0 var(--edge); min-width: 0; animation: come 420ms cubic-bezier(0.16, 1, 0.3, 1) backwards; } @keyframes come { from { opacity: 0; transform: translateY(var(--far)); } }
  .song p { margin-top: 10px; font-weight: 640; font-size: clamp(17px, 1.1vw, 27px); }
  .object { width: 100%; min-height: 0; margin-top: 8px; } .flatly { display: grid; place-items: center; container-type: size; } .cover { width: min(88cqw, 92cqh); }
  .film { align-self: center; width: calc(100% - var(--edge) * 2); max-width: calc((100vh - 290px) * 16 / 9); aspect-ratio: 16 / 9; background: #000; }
  .right { position: relative; display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); min-height: 0; min-width: 0; padding: 18px var(--edge) 0; background: var(--paper); color: var(--ink); animation: turn 560ms 60ms cubic-bezier(0.16, 1, 0.3, 1) backwards;
    --text: currentColor; --soft: #55524d; --muted: var(--soft); --accent: currentColor; --action: currentColor; --hover: color-mix(in srgb, currentColor 9%, transparent); --selected: color-mix(in srgb, currentColor 14%, transparent); --picked: color-mix(in srgb, currentColor 22%, transparent); }
  @keyframes turn { from { transform: translateX(calc(var(--far) * 6)); } }
  .night .right { background: var(--ink); color: var(--paper); --soft: #b9b5ad; }
  .body { grid-area: 2 / 1; animation: panel 380ms 70ms cubic-bezier(0.16, 1, 0.3, 1) backwards; } @keyframes panel { from { opacity: 0; transform: translateX(calc(var(--far) * 1.6)); } }
  .tabs { display: flex; gap: clamp(18px, 1.7vw, 44px); margin-bottom: 14px; } .tabs button { padding: 4px 0; font: 800 clamp(20px, 1.5vw, 38px)/1.2 'Archivo Variable', sans-serif; font-stretch: var(--wide); letter-spacing: -0.03em; color: var(--soft); border-bottom: 4px solid transparent; transition: color 200ms, border-color 200ms; } .tabs button:hover { color: inherit; } .tabs [aria-selected='true'] { color: inherit; border-color: currentColor; }
  /* The line that is sung speaks like a poster, in the narrow heavy cut. */
  .poster { grid-template-columns: minmax(300px, 34%) minmax(0, 1fr); } .poster .right { --lyrics-size: clamp(40px, 5.2vw, 150px); --lyrics-weight: 900; --lyrics-gap: 0.16em; }
  .poster .body :global(.timed) { font-family: 'Archivo Variable', 'Noto Sans CJK JP', sans-serif; font-stretch: var(--thin); line-height: 0.96; letter-spacing: -0.012em; max-width: none; }
  .poster .body :global(.words:not(.timed)) { font: 420 clamp(20px, 1.7vw, 40px)/1.5 'Source Serif 4 Variable', serif; } .poster .body :global(.timed .source) { font-stretch: var(--plain); letter-spacing: 0; }
  @media (max-aspect-ratio: 1/1), (max-width: 860px) { section, .poster { grid-template: 52% minmax(0, 1fr) / minmax(0, 1fr); } .left { padding-bottom: 4px; } .film { max-width: 62vh; } .right { padding-top: 10px; } .tabs { margin-bottom: 8px; } .poster .right { --lyrics-size: 40px; } }
</style>
