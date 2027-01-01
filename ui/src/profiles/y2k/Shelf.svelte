<script lang="ts">
  import type { Section } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { detail, isTrack, isVideos, kindName } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Songs from './Songs.svelte';
  // A section of the service: covers of different sizes that stand at different heights, each with its tag.
  let { section: s, whole = null }: { section: Section; whole?: (() => void) | null } = $props();
  const songs = $derived(s.layout === 'list' && s.items.every(isTrack)), film = $derived(isVideos(s.items));
  const SIZE = [1.25, 0.9, 1.05, 0.82, 1.15, 0.95], DROP = [0, 74, 18, 96, 8, 52];
  let strip = $state<HTMLElement>();
  const slide = (by: number) => strip?.scrollBy({ left: by * strip.clientWidth * 0.8, behavior: app.settings.reduceMotion ? 'auto' : 'smooth' });
</script>

<section>
  {#if s.title || s.all || whole}<header><h2 dir="auto">{s.title}</h2>{#if s.all}<button class="all" onclick={() => app.go({ view: 'open', item: s.all! })}>Show all</button>{:else if whole}<button class="all" onclick={whole}>Show all</button>{/if}
    {#if !songs && s.items.length > 4}<span class="steps"><button aria-label="Back in {s.title || 'this row'}" onclick={() => slide(-1)}><Icon name="back" size={22} /></button><button class="fore" aria-label="Forward in {s.title || 'this row'}" onclick={() => slide(1)}><Icon name="back" size={22} /></button></span>{/if}</header>{/if}
  {#if songs}<div class="songs"><Songs items={s.items} /></div>
  {:else}
    <ul bind:this={strip}>
      {#each s.items as i, k (k + i.id)}
        <li class={{ now: app.isNow(i) }} style:--size={SIZE[k % 6]} style:--drop="{DROP[k % 6]}px" style:--n={Math.min(k, 10)} oncontextmenu={(e) => app.openMenu(e, { item: i })}>
          <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button>
          <span class="face"><Artwork item={i} size={480} wide={film} round={i.kind === 'artist'} /></span>
          <span class="tag"><span class="clip name" dir="auto">{i.title}</span><span class="clip under">{i.kind === 'artist' ? kindName(i) : i.subtitle || detail(i)}</span></span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  section { min-width: 0; }
  header { display: flex; align-items: center; gap: 22px; margin-bottom: 20px; } h2 { font: 400 clamp(22px, 1.9cqw, 42px)/1.1 Michroma, sans-serif; letter-spacing: -0.05em; }
  .all { font-weight: 720; padding: 7px 18px; background: var(--accent); color: var(--on-accent); clip-path: polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%); } .steps { display: flex; } .steps button { padding: 8px; } .steps button:hover { background: var(--hover); } .fore { rotate: 180deg; }
  .songs { max-width: max(700px, 60cqw); }
  ul { display: flex; align-items: flex-start; gap: clamp(18px, 1.8cqw, 40px); overflow-x: auto; scrollbar-width: none; padding: 4px 0 20px; scroll-snap-type: x proximity; }
  li { position: relative; flex: none; width: calc(var(--size) * clamp(150px, 12.5cqw, 280px)); margin-top: var(--drop); scroll-snap-align: start; animation: rise 520ms calc(var(--n) * 36ms) cubic-bezier(0.22, 0.8, 0.2, 1) backwards; } @keyframes rise { from { opacity: 0; transform: translateY(calc(var(--far) * 2)); } }
  .hit { position: absolute; inset: 0; z-index: 1; } .hit:focus-visible { outline-offset: 3px; } .face { display: block; }
  /* The tag leaves the cover on the right, so nothing is written on a cover. */
  .tag { display: grid; width: calc(100% + 12px); padding: 6px 22px 7px 10px; background: var(--words); color: var(--ground); clip-path: polygon(0 0, 100% 0, calc(100% - 14px) 100%, 0 100%); } li:hover .tag, .now .tag { background: var(--accent); color: var(--on-accent); }
  .name { font-weight: 800; font-size: 18px; line-height: 1.2; } .under { font-size: 15px; font-weight: 540; }
</style>
