<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { clock } from '../../lib/format';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Credits from '../../kit/Credits.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Lyrics from '../../kit/Lyrics.svelte';
  import Queue from '../../kit/Queue.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import VideoTools from '../../kit/VideoTools.svelte';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import { readable as legible, strength } from '../../media/palette';
  import { coverColours } from '../../media/shelf.svelte';
  import { MEDIA } from './media';
  // Two views in one frame: the queue on white, and the words on one flat colour from the cover.
  const words = $derived(app.panel === 'lyrics');
  const picture = $derived(app.current?.artwork ?? null);
  const PLAIN = '#7a3fb0';
  /** Keeps the hue but takes the edge off, since this colour fills the window. */
  const calm = (hex: string) => {
    const c = [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16)), grey = (c[0] + c[1] + c[2]) / 3;
    return '#' + c.map((v) => Math.round((v * 0.55 + grey * 0.45) * 0.62).toString(16).padStart(2, '0')).join('');
  };
  let ground = $state(PLAIN);
  $effect(() => {
    if (!words) return;
    if (!picture) { ground = PLAIN; return; }
    let stale = false;
    coverColours(picture).then((all) => {
      if (stale) return;
      // The strongest colour of the cover, dark enough for white words.
      const best = [...all].sort((a, b) => strength(b) - strength(a))[0];
      ground = legible(calm(best), '#ffffff', 5);
    }, () => { if (!stale) ground = PLAIN; });
    return () => { stale = true; };
  });
  const total = $derived(app.queue.items.reduce((s, i) => s + (i.duration ?? 0), 0));
</script>

<section class={['player', { onpicture: words, words }]} style:--ground={ground} aria-label={words ? 'Lyrics' : 'Player'}>
  <button class="close" aria-label="Close the player view" onclick={() => (app.nowPlaying = false)}><Icon name={words ? 'close' : 'down'} size={26} /></button>
  <div class="left">
    {#if app.video && !app.fullscreen}<div class="film"><VideoStage /></div>{:else if app.settings.media.enabled && app.current && !app.fullscreen}<div class="object"><PhysicalMedia {...MEDIA} /></div>
    {:else}<div class="cover"><Artwork item={app.current} size={1000} stage /></div>{/if}
    <VideoTools />
    {#if !words}
      {#if app.current}
        <div class="actions">
          <SaveButton item={app.current} size={22} />
          {#if !app.video}<button aria-label="Full screen" title="Full screen" onclick={() => app.setFullscreen(true)}><Icon name="expand" size={22} /></button>{/if}
          <button aria-label="More for {app.current.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: app.current! })}><Icon name="more" size={22} /></button>
        </div>
      {/if}
      <h1>{app.current?.title ?? 'Nothing playing'}</h1>
      {#if app.current}<p><Links item={app.current} /><AlbumLink sep={' \u2022 '} /></p>{/if}
    {/if}
  </div>
  {#if words}
    <div class="lines scroll"><Lyrics /></div>
  {:else}
    <div class="right">
      <div class="top">
        <button aria-pressed={app.panel === 'queue'} onclick={() => (app.panel = 'queue')}>Queue</button>
        {#if app.offers('credits')}<button aria-pressed={app.panel === 'credits'} onclick={() => (app.panel = 'credits')}>Credits</button>{/if}
        {#if app.panel === 'queue' && app.queue.items.length}<span>{app.queue.items.length} {app.queue.items.length === 1 ? 'song' : 'songs'}{total ? `, ${clock(total)}` : ''}</span>{/if}
      </div>
      <div class="list scroll">{#if app.panel === 'credits'}<Credits />{:else}<Queue wide />{/if}</div>
    </div>
  {/if}
</section>

<style>
  .player { position: absolute; inset: 0 0 80px; z-index: 5; display: grid; grid-template-columns: minmax(240px, 32%) minmax(0, 1fr); gap: 48px; padding: 76px 74px 0; background: var(--t0, #fff); animation: rise 220ms cubic-bezier(0.2, 0.8, 0.3, 1); }
  @keyframes rise { from { transform: translateY(28px); opacity: 0; } }
  .close { position: absolute; top: 14px; right: 34px; padding: 9px; border-radius: 50%; }
  .close:hover, .actions button:hover { background: var(--hover); }
  .left { min-width: 0; min-height: 0; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; padding-bottom: 20px; }
  .cover { width: min(100%, calc(100vh - 400px)); min-width: 180px; --art-radius: 16px; }
  .object { width: 100%; flex: 0 1 440px; min-height: 240px; }
  .film { width: 100%; aspect-ratio: 16 / 9; border-radius: 16px; overflow: hidden; }
  .actions { display: flex; gap: 6px; margin-top: 8px; }
  .actions button { padding: 9px; border-radius: 50%; }
  h1 { font-size: 19px; font-weight: 700; line-height: 1.3; text-wrap: balance; letter-spacing: -0.01em; }
  p { color: var(--muted); }
  .right { min-width: 0; min-height: 0; display: grid; grid-template-rows: auto minmax(0, 1fr); }
  .top { display: flex; align-items: center; gap: 18px; padding: 0 12px; border-bottom: 1px solid var(--line); }
  .top button { padding: 10px 0 12px; font-weight: 600; color: var(--muted); box-shadow: inset 0 -2px transparent; }
  .top button[aria-pressed='true'] { color: var(--text); box-shadow: inset 0 -2px var(--accent); }
  .top span { margin-left: auto; color: var(--muted); font-size: 14px; }

  .words {
    --text: #fff; --muted: #fffffff2; --focus: #fff; --hover: #ffffff24; --selected: #ffffff2e; --picked: #ffffff40; --line: #ffffff40; --tools: #fffffff2; --tools-on: #fff; --tools-hover: #ffffff2e;
    --lyrics-size: clamp(24px, 3vw, 40px); --lyrics-weight: 850; --lyrics-align: center; --lyrics-gap: 0.62em;
    background: var(--ground); color: #fff; padding-top: 72px; transition: background 400ms;
  }
  .words .close { right: auto; left: 30px; }
  .words .left { justify-content: center; }
  .words .cover { width: min(100%, calc(100vh - 260px)); filter: drop-shadow(0 18px 34px #00000059); }
  .words .object { flex-basis: 560px; }
  .lines { --return-up: 34%; --return-ground: #fff; --return-ink: #121015; min-height: 0; mask-image: linear-gradient(transparent, #000 8%, #000 70%, transparent); }
  .lines :global(.words) { max-width: none; letter-spacing: -0.02em; }
  .lines :global(.words:not(.timed)) { font-size: 22px; font-weight: 600; text-align: center; letter-spacing: 0; }
  .lines :global(.source), .lines :global(.quiet) { letter-spacing: 0; text-align: center; }

  @media (max-width: 1080px) { .player { gap: 28px; padding-inline: 32px; } }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) {
    .player { bottom: 130px; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); gap: 14px; padding: 56px 16px 0; }
    .left { padding: 0; gap: 6px; }
    .cover, .words .cover { width: min(56vw, 26vh); min-width: 0; }
    .object, .words .object { flex: none; height: 32vh; min-height: 0; }
    .actions { display: none; }
  }
  @media (prefers-reduced-motion: reduce) { .player { animation: none; } .words { transition: none; } }
</style>
