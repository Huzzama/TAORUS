<script lang="ts">
  import type { TransitionConfig } from 'svelte/transition';
  import { app, type Panel } from '../../lib/app.svelte';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Held from './Held.svelte';
  import Credits from '../../kit/Credits.svelte';
  import Links from '../../kit/Links.svelte';
  import Lyrics from '../../kit/Lyrics.svelte';
  import Queue from '../../kit/Queue.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import VideoTools from '../../kit/VideoTools.svelte';
  import Mix from './Mix.svelte';
  // The large player: a crown of liquid metal surrounds the record. What is read stands beside it, on a calm ground.
  const tabs: { id: Panel; label: string }[] = [{ id: 'queue', label: 'Queue' }, { id: 'lyrics', label: 'Lyrics' }, { id: 'credits', label: 'Credits' }];
  let wide = $state(0), tall = $state(0), room = $state(0);
  const film = $derived(app.video);
  function away(el: HTMLElement): TransitionConfig { el.inert = true; return { duration: app.video ? 0 : 160, css: (t) => `opacity: ${t}` }; }
</script>

<section aria-label="Now playing" out:away bind:clientWidth={wide} bind:clientHeight={tall}>
  <div class="left">
    {#if film}<div class="film"><VideoStage /></div>{:else}<div class="object"><Held /></div>{/if}
    <div class="row"><VideoTools /></div>
  </div>
  <div class="right">
    {#if app.current}{#key app.current.id}<div class="title" bind:clientWidth={room}>{#if room}<Mix text={app.current.title} width={room} height={tall * (wide > 900 ? 0.19 : 0.07)} most={130} />{/if}</div>{/key}<p class="by"><Links item={app.current} /><AlbumLink sep=", " /></p>{/if}
    <div class="tabs" role="tablist">{#each tabs as t}<button role="tab" aria-selected={app.panel === t.id} onclick={() => (app.panel = t.id)}>{t.label}</button>{/each}</div>
    {#key app.panel}<div class="body scroll" role="tabpanel">{#if app.panel === 'queue'}<Queue />{:else if app.panel === 'lyrics'}<Lyrics />{:else}<Credits />{/if}</div>{/key}
  </div>
</section>

<style>
  section { position: absolute; inset: 0; background: radial-gradient(46vw 60vh at 33% 52%, color-mix(in srgb, var(--accent) 34%, transparent), transparent 72%), var(--ground); animation: show 260ms;
    --tools: var(--soft); --tools-on: currentColor; --tools-hover: color-mix(in srgb, currentColor 14%, transparent); --picked: color-mix(in srgb, currentColor 26%, transparent); --lyrics-size: 31px; --lyrics-weight: 760; } @keyframes show { from { opacity: 0; } }
  .left { position: absolute; inset: 0 34% 0 0; }
  .object { position: absolute; left: 0; right: 0; margin: auto; top: 12%; bottom: calc(232px * var(--dock)); width: min(80%, 84vh); }
  .film { position: absolute; left: var(--edge); right: 0; top: 84px; margin: auto; aspect-ratio: 16 / 9; width: min(100% - var(--edge), (100vh - 104px - 232px * var(--dock)) * 16 / 9); background: #000; } .row { position: absolute; right: 0; top: 22px; }
  /* Above the metal, so nothing ever lies over what is read. */
  .right { position: absolute; z-index: 3; inset: 0 0 0 auto; width: 34%; display: grid; grid-template-rows: auto auto auto minmax(0, 1fr); padding: 30px var(--edge) 0 46px; background: linear-gradient(90deg, color-mix(in srgb, var(--accent) 24%, var(--ground)), color-mix(in srgb, var(--accent) 7%, var(--ground)) 30%); clip-path: polygon(34px 0, 100% 0, 100% 100%, 0 100%); animation: slide 420ms cubic-bezier(0.22, 0.8, 0.2, 1); } @keyframes slide { from { transform: translateX(calc(var(--far) * 3)); } }
  .title { min-width: 0; margin-bottom: 10px; } .by { font-size: 17px; }
  .tabs { display: flex; gap: 4px; margin: 18px 0 8px -10px; } .tabs button { padding: 8px 20px; font-weight: 740; font-size: 18px; clip-path: polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%); } .tabs button:hover { background: var(--hover); } .tabs [aria-selected='true'], .tabs [aria-selected='true']:hover { background: var(--accent); color: var(--on-accent); }
  .body { min-height: 0; animation: show 260ms; }
  @media (max-aspect-ratio: 1/1), (max-width: 900px) { .left { inset: 0 0 50% 0; } .title { margin-bottom: 4px; } .object { top: 84px; bottom: 0; width: 60%; } .film { right: var(--edge); width: min(100% - 2 * var(--edge), (50vh - 96px) * 16 / 9); } .right { inset: 50% 0 calc(210px * var(--dock)) 0; width: auto; clip-path: none; padding: 12px var(--edge) 0; --lyrics-size: 23px; } .tabs { margin-top: 8px; } }
</style>
