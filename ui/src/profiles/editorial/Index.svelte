<script lang="ts">
  import type { Item, Section } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { detail, isTrack, isVideos, kindName } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import { returns } from './flight';
  import Songs from './Songs.svelte';
  // A section of the service as a page of the issue. Three pages take turns, so that a long scroll has a rhythm:
  // three plates that get smaller, a dark page with one plate and an index, and the three plates the other way round.
  let { section: s, whole = null, n = 0, from = 0, first = false }: { section: Section; whole?: (() => void) | null; n?: number; from?: number; /** The first thing matters most, also in a list: what was searched for. */ first?: boolean } = $props();
  const films = $derived(isVideos(s.items)), plain = $derived(!first && (s.layout === 'list' || s.layout === 'links' || s.items.length < 3));
  const dark = $derived(!plain && !first && n % 3 === 1), plates = $derived(plain ? [] : s.items.slice(0, dark || first ? 1 : 3)), rest = $derived(s.items.slice(plates.length));
  /** Records and people keep their pictures, also where the service lists them. */
  const songs = $derived(!first && s.layout === 'list' && s.items.every(isTrack));
  const under = (i: Item) => (i.kind === 'artist' ? kindName(i) : i.subtitle || detail(i) || kindName(i));
</script>

<section class={{ dark, turned: n % 3 === 2 }}>
  {#if s.title || s.all || whole}<header><h2 dir="auto">{s.title}</h2>{#if s.all}<button onclick={() => app.go({ view: 'open', item: s.all! })}>Show all</button>{:else if whole}<button onclick={whole}>Show all</button>{/if}</header>{/if}
  {#if songs}<div class="songs"><Songs items={s.items} {from} double={s.items.length > 7 && s.items.length <= 30} /></div>
  {:else}
    <div class={['set', { split: dark || first }]}>
      {#if plates.length}<div class={['plates', { films }]}>
        {#each plates as i, k (k + i.id)}
          <div class={['plate', { now: app.isNow(i) }]} role="group" oncontextmenu={(e) => app.openMenu(e, { item: i })}>
            <button class="hit" data-from={i.id} aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button>
            <span class="face" data-cover {@attach returns(i.id)}><Artwork item={i} size={k ? 480 : 800} wide={films} round={i.kind === 'artist'} /></span>
            <span class="name two" dir="auto">{i.title}</span><span class="under clip">{under(i)}</span>
          </div>
        {/each}
      </div>{/if}
      {#if rest.length}<ul>
        {#each rest as i, k (k + i.id)}
          <li class={{ now: app.isNow(i) }} oncontextmenu={(e) => app.openMenu(e, { item: i })}>
            <button class="hit" data-from={i.id} aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button>
            {#if i.artwork || s.layout !== 'links'}<span class={['face', { film: films }]} data-cover {@attach returns(i.id)}><Artwork item={i} size={200} wide={films} round={i.kind === 'artist'} /></span>{/if}
            <span class="names"><span class="clip name" dir="auto">{i.title}</span><span class="clip under">{under(i)}</span></span>
          </li>
        {/each}
      </ul>{/if}
    </div>
  {/if}
</section>

<style>
  section { padding: clamp(44px, 8cqh, 120px) var(--edge); }
  .dark { background: var(--ink); color: var(--paper); --soft: #b9b5ad; --muted: var(--soft); --text: var(--paper); }
  header { display: flex; align-items: baseline; justify-content: space-between; gap: 24px; margin-bottom: clamp(22px, 3.6cqh, 52px); }
  h2 { font: 800 clamp(32px, 4.3cqw, 128px)/0.98 'Archivo Variable', sans-serif; font-stretch: var(--wide); letter-spacing: -0.05em; overflow-wrap: anywhere; min-width: 0; }
  header button { flex: none; font-weight: 600; font-size: clamp(16px, 1cqw, 22px); text-decoration: underline; text-underline-offset: 5px; text-decoration-thickness: 1px; } header button:hover { text-decoration-thickness: 3px; }
  .plates { display: grid; grid-template-columns: 6fr 4fr 3fr; align-items: end; gap: clamp(18px, 2cqw, 56px); } .turned .plates { grid-template-columns: 3fr 4fr 6fr; } .turned .plate:first-child { order: 3; } .turned .plate:nth-child(2) { order: 2; }
  .plates { max-width: 150cqh; } .films { max-width: none; } .turned .plates { margin-left: auto; }
  .split { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 8fr); gap: clamp(28px, 4cqw, 110px); } .split .plates { display: block; max-width: none; }
  .plate { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); } .hit { position: absolute; inset: 0; z-index: 1; } .hit:focus-visible { outline-offset: 4px; }
  .face { display: block; }
  .plate .name { font: 620 clamp(21px, 1.7cqw, 46px)/1.14 'Bodoni Moda Variable', 'Source Serif 4 Variable', serif; letter-spacing: -0.02em; margin-top: 14px; }
  .plate:first-child .name { font-size: clamp(26px, 2.9cqw, 78px); }
  /* In a rule of its own, because the build moves it before `font`, which undoes it. */
  .plate .name.two { font-variation-settings: 'opsz' 14; }
  .two { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; padding-bottom: 0.06em; }
  .plate:hover .name, li:hover .name { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; }
  .under { font: 400 clamp(14.5px, 0.8cqw, 19px)/1.45 'Courier Prime', monospace; color: var(--soft); }
  ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, max(290px, 25cqw)), 1fr)); column-gap: clamp(24px, 3cqw, 64px); align-content: start; } .plates + ul { margin-top: clamp(22px, 4cqh, 56px); } .split ul { margin: 0; border-top: 2px solid currentColor; }
  li { position: relative; display: flex; align-items: center; gap: 16px; padding: 10px 0; border-bottom: 1px solid color-mix(in srgb, currentColor 24%, transparent); }
  li .face { flex: none; width: clamp(56px, 4.2cqw, 96px); transition: translate 260ms cubic-bezier(0.16, 1, 0.3, 1); } li:hover .face { translate: 6px 0; } li .film { width: 104px; }
  .names { display: grid; min-width: 0; }
  li .name { font-size: clamp(17px, 1.12cqw, 28px); font-weight: 600; } .now .name { font-weight: 800; }
  /* What comes into view rises into its place, at the speed of the scroll itself. */
  @supports (animation-timeline: view()) { header, .plate { animation: rise linear both; animation-timeline: view(); animation-range: entry 0% entry 90%; } .plate:nth-child(2) { --more: 2; } .plate:nth-child(3) { --more: 3.4; } }
  @keyframes rise { from { transform: translateY(calc(var(--far) * 2 * var(--more, 1))); } }
  @container (max-width: 820px) { .split { grid-template-columns: minmax(0, 1fr); } .split .plates { max-width: 440px; } .plates, .turned .plates { grid-template-columns: 6fr 4fr; } .turned .plate:first-child { order: 0; } .split .plates { display: block; } .plate:nth-child(3) { display: none; } }
</style>
