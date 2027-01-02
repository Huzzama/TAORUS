<script lang="ts">
  import { untrack } from 'svelte';
  import type { TransitionConfig } from 'svelte/transition';
  import { app, type Panel } from '../../lib/app.svelte';
  import { parts } from '../../lib/title';
  import AlbumLink from '../../kit/AlbumLink.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Credits from '../../kit/Credits.svelte';
  import Links from '../../kit/Links.svelte';
  import Lyrics from '../../kit/Lyrics.svelte';
  import Queue from '../../kit/Queue.svelte';
  import VideoStage from '../../kit/VideoStage.svelte';
  import VideoTools from '../../kit/VideoTools.svelte';
  import PhysicalMedia from '../../media/PhysicalMedia.svelte';
  import Liquid from './Liquid.svelte';
  import type { Cast } from './glass';
  import { drops, look, number, over, still } from './look.svelte';
  import { MEDIA } from './media';
  import Words from './Words.svelte';
  // The drops keep beside the record: the glass cannot see it, so it would hide it instead of bending it.
  // The large player. The record hangs before the liquid of its cover. At the right, in the dark, stands what belongs to
  // the song, and the line that is sung lies under a pane of glass that flows to the next one.
  const TABS: { id: Panel; label: string }[] = [{ id: 'queue', label: 'Queue' }, { id: 'lyrics', label: 'Lyrics' }, { id: 'credits', label: 'Credits' }];
  let field = $state<HTMLElement>(), side = $state<HTMLElement>(), room = $state({ w: 0, h: 0 }), arrived = $state(!look.stands), wide = $state(0), tall = $state(0);
  const high = $derived(wide < tall * 1.05 || wide < 820);
  const shut = (_: HTMLElement): TransitionConfig => ({ duration: still() || app.video ? 0 : 340, css: (t) => `opacity: ${t}` });
  $effect(() => {
    const f = field, s = side, tip = high;
    const cast: Cast = f ? {
      mol: () => (app.video ? null : drops(f, tip ? [[0.93, 0.12, 0.07], [0.84, 0.1, 0.035]] : [[0.9, 0.095, 0.062], [0.795, 0.07, 0.034], [0.96, 0.2, 0.026], [0.075, 0.775, 0.042], [0.035, 0.69, 0.022]], 0.08)),
      sung: () => {
        const el = s?.querySelector<HTMLElement>('.timed .now'), box = s?.querySelector('.body')?.getBoundingClientRect(), r = el?.getBoundingClientRect();
        if (!r || !box || r.top < box.top - 10 || r.bottom > box.bottom) return null;
        return [{ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2 - 20, h: Math.max(0, r.height / 2 - 24), r: 30, deep: 22, pane: true }];
      },
    } : {};
    untrack(() => look.hold('player', cast));
    return () => look.hold('player', undefined);
  });
  $effect(() => { void app.panel; void app.current?.id; look.soil(900); });
  // The words move while the song goes on, and the pane with them.
  $effect(() => { void app.position; if (app.panel === 'lyrics') look.wake(260); });
</script>

<section aria-label="Now playing" class={{ high }} transition:shut onintroend={() => { arrived = true; look.soil(); }} bind:clientWidth={wide} bind:clientHeight={tall}>
  <div class="field" bind:this={field} style:color={over(look.song)}>
    <Liquid tint={look.song} seed={number(app.current?.title ?? '')} />
    {#if app.video && !app.fullscreen}<div class="film">{#if arrived}<VideoStage />{/if}</div>
    {:else if app.settings.media.enabled && app.current && !app.fullscreen}<div class="object"><PhysicalMedia {...MEDIA} /></div>
    {:else}<div class="object"><div class="cover"><Artwork item={app.current} size={1200} stage /></div></div>{/if}
    <div class="row"><VideoTools /></div>
  </div>
  <div class="side" bind:this={side}>
    {#if app.current}{#key app.current.id}<div class="title" bind:clientWidth={room.w} bind:clientHeight={room.h}>{#if room.w}<Words text={parts(app.current.title).main} width={room.w} height={room.h} lines={3} most={120} />{/if}</div>{/key}<p class="by"><Links item={app.current} /><AlbumLink sep=", " /></p>{/if}
    <div class="tabs" role="tablist">{#each TABS as t}<button role="tab" aria-selected={app.panel === t.id} onclick={() => (app.panel = t.id)}>{t.label}</button>{/each}</div>
    {#key app.panel}<div class="body scroll" role="tabpanel" onscroll={() => look.wake()}>{#if app.panel === 'queue'}<Queue />{:else if app.panel === 'lyrics'}<Lyrics />{:else}<Credits />{/if}</div>{/key}
  </div>
</section>

<style>
  section { position: absolute; inset: 0; --line: #ffffff33; }
  .field { position: absolute; z-index: 1; inset: 0 41% 0 0; --tools: currentColor; --tools-on: currentColor; --tools-hover: color-mix(in srgb, currentColor 14%, transparent); }
  .object { position: absolute; inset: 84px 5% calc(var(--dock) + 30px); display: grid; align-items: center; justify-items: center; } .cover { width: min(80%, 62vh); --art-radius: 40px; } .film { position: absolute; inset: 84px 0 calc(var(--dock) + 30px); margin: auto 0; aspect-ratio: 16 / 9; max-height: 100%; background: #000; } .row { position: absolute; left: var(--edge); bottom: calc(var(--dock) + 2px); }
  /* The ground lies under the glass, the words above it. */
  section::after { content: ''; position: absolute; z-index: 1; inset: 0 0 0 59%; background: #08080a; }
  .side { position: absolute; z-index: 5; inset: 0 0 0 59%; display: grid; grid-template: auto auto auto minmax(0, 1fr) / minmax(0, 1fr); padding: 84px 0 calc(var(--dock) + 2px) 34px; color: #f6f5f3; --text: #fff; --muted: #c6c7cd; --soft: #c6c7cd; --accent: #fff; --hover: #ffffff1c; --selected: #ffffff2b; --picked: #ffffff3a; --raised: #24252b; --lyrics-size: clamp(27px, 2.3vw, 58px); --lyrics-weight: 720; --lyrics-gap: 0.36em; }
  .title { height: 15vh; margin-right: var(--edge); } .by { margin: 12px var(--edge) 0 0; font-size: clamp(17px, 1.15vw, 26px); color: #c6c7cd; }
  .tabs { display: flex; gap: 4px; margin: 18px 0 8px -16px; } .tabs button { padding: 9px 16px; border-radius: 99px; font-size: 17px; font-weight: 640; } .tabs button:hover { background: var(--hover); } .tabs [aria-selected='true'], .tabs [aria-selected='true']:hover { background: #f6f5f3; color: #08080a; }
  .body { min-height: 0; padding-right: calc(var(--edge) - 10px); margin-left: -20px; overflow-x: hidden; scrollbar-width: none; -webkit-mask: linear-gradient(#0000, #000 22px calc(100% - 44px), #0000); mask: linear-gradient(#0000, #000 22px calc(100% - 44px), #0000); }
  .body :global(.timed) { padding-inline: 0; max-width: none; letter-spacing: -0.035em; line-height: 1.12; } .body :global(.timed button) { padding-inline: 24px; opacity: 0.62; } .body :global(.timed .now) { opacity: 1; } .body :global(.words:not(.timed)) { font-size: 21px; font-weight: 500; }
  .body :global(.source) { padding-inline: 24px; font-size: 15px; letter-spacing: 0; }
  .high .field { inset: 0 0 55% 0; } .high .object { inset: 76px 12% 12px; } .high .cover { width: min(80%, 30vh); } .high::after { inset: 45% 0 0 0; } .high .side { inset: 45% 0 0 0; padding: 18px 0 calc(var(--dock) + 2px) var(--edge); --lyrics-size: clamp(25px, 4vw, 46px); } .high .title { height: 7vh; } .high .film { inset: 76px 0 0; } .high .row { bottom: 4px; }
</style>
