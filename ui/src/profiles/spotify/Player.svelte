<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Credits from '../../kit/Credits.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Lyrics from '../../kit/Lyrics.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import VideoTools from '../../kit/VideoTools.svelte';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import { MEDIA } from './media';
  import { Tone } from '../../lib/tone.svelte';
  // Two views in the colour of the cover: the words over the page, and the large player over everything between the bars.
  let { words }: { words: boolean } = $props();
  const tone = new Tone(() => app.current?.artwork);
  const next = $derived(app.queue.index === null ? [] : app.queue.items.slice(app.queue.index + 1, app.queue.index + 4));
</script>

<section class={['player', 'scroll', 'onpicture', words ? 'words' : 'large']} style:--tone={tone.now} aria-label={words ? 'Lyrics' : 'Large player'}>
  {#if words}
    <Lyrics />
  {:else}
    <div class="view">
      <div class="head">
        <b class="clip">{#if app.current?.album || app.opens(app.current!)}<AlbumLink />{:else}Now playing{/if}</b>
        <span class="calls">
          {#if app.offers('lyrics')}<button aria-label="Lyrics" title="Lyrics" onclick={() => (app.panel = 'lyrics')}><Icon name="microphone" size={20} /></button>{/if}
          {#if !app.video}<button aria-label="Full screen" title="Full screen" onclick={() => app.setFullscreen(true)}><Icon name="expand" size={20} /></button>{/if}
          <button aria-label="Close the large player" title="Close" onclick={() => (app.nowPlaying = false)}><Icon name="down" size={22} /></button>
        </span>
      </div>
      {#if app.video && !app.fullscreen}<div class="film"><VideoStage /></div>
      {:else if app.settings.media.enabled && app.current && !app.fullscreen}<div class="object"><PhysicalMedia {...MEDIA} /></div>
      {:else}<div class="cover"><Artwork item={app.current} size={1000} stage /></div>{/if}
      <VideoTools />
      <div class="title"><span><h1>{app.current?.title ?? 'Nothing playing'}</h1>{#if app.current}<p><Links item={app.current} /></p>{/if}</span>
        {#if app.current}<span class="calls"><SaveButton item={app.current} size={26} /><button aria-label="More for {app.current.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item: app.current! })}><Icon name="more" size={24} /></button></span>{/if}</div>
    </div>
    {#if next.length || app.offers('credits')}
      <div class="cards">
        {#if app.offers('credits')}<section><h2>Credits</h2><Credits /></section>{/if}
        {#if next.length}<section><h2>Next in queue</h2>{#each next as i, n (n + i.id)}<button class="next" aria-label="Play {i.title}" onclick={() => app.jump(app.queue.index! + 1 + n)}><span class="pic"><Artwork item={i} size={120} /></span><span class="names"><span class="clip">{i.title}</span><span class="clip under">{i.subtitle}</span></span></button>{/each}</section>{/if}
      </div>
    {/if}
  {/if}
</section>

<style>
  .player { z-index: 5; border-radius: 8px; animation: rise 200ms cubic-bezier(0.2, 0.8, 0.3, 1); transition: background-color 400ms; }
  @keyframes rise { from { opacity: 0; translate: 0 16px; } }
  .words {
    --muted: #ffffffd9; --hover: #ffffff24; --focus: #fff; --lyrics-size: clamp(24px, 2.7vw, 38px); --lyrics-weight: 800; --lyrics-gap: 0.36em; --return-ground: #fff; --return-ink: #121212;
    grid-area: main; position: relative; padding: 44px clamp(24px, 7vw, 112px); background-color: var(--tone); color: #fff;
  }
  .words :global(.words) { max-width: 24em; letter-spacing: -0.022em; }
  .words :global(.words:not(.timed)) { font-size: 23px; font-weight: 700; letter-spacing: -0.01em; }
  .words :global(.timed button) { color: #fff; opacity: 0.68; } .words :global(.timed .past) { opacity: 0.45; } .words :global(.timed .now) { opacity: 1; }
  .words :global(.source) { letter-spacing: 0; }
  .large { grid-area: library / library / beside / beside; background: linear-gradient(var(--tone), color-mix(in srgb, var(--tone) 40%, var(--panel)) calc(100vh - 160px), var(--panel) calc(100vh + 160px)) var(--panel); }
  .view { display: grid; grid-template-rows: auto minmax(0, 1fr) auto auto; justify-items: center; height: calc(100% - 28px); min-height: 380px; padding: 12px 24px 18px; }
  .head, .title { display: flex; align-items: center; justify-content: space-between; gap: 16px; width: 100%; }
  .calls { display: flex; align-items: center; gap: 4px; flex: none; }
  .calls button { padding: 9px; border-radius: 50%; }
  .calls button:hover { background: var(--hover); }
  .cover { align-self: center; height: 100%; max-height: 520px; aspect-ratio: 1; max-width: 100%; padding: 14px 0; --art-radius: 8px; filter: drop-shadow(0 16px 40px #00000073); }
  .cover :global(.art) { width: auto; height: 100%; margin: auto; }
  .object { width: 100%; height: 100%; min-height: 0; }
  .film { height: 100%; aspect-ratio: 16 / 9; max-width: 100%; min-height: 0; border-radius: 8px; overflow: hidden; }
  .title > span:first-child { min-width: 0; }
  h1 { font-size: clamp(24px, 2.6vw, 36px); font-weight: 850; letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance; }
  .title p { color: #ffffffd9; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; padding: 0 24px 24px; }
  .cards section { padding: 18px 20px; border-radius: 8px; background: #00000047; min-width: 0; }
  h2 { font-size: 17px; font-weight: 800; margin-bottom: 10px; }
  .cards :global(.quiet) { padding: 0; }
  .next { display: flex; align-items: center; gap: 12px; width: calc(100% + 16px); margin: 0 -8px; padding: 7px 8px; border-radius: 6px; }
  .next:hover { background: var(--hover); }
  .pic { width: 46px; flex: none; }
  .names { display: grid; min-width: 0; }
  .under { color: var(--muted); font-size: 14px; }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) { .large { grid-area: library / main / main / main; } .words { padding: 24px 18px; } .view { padding: 8px 14px 14px; } }
  @media (prefers-reduced-motion: reduce) { .player { animation: none; transition: none; } }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) { .large { grid-area: main; } }
</style>
