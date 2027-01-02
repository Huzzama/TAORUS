<script lang="ts">
  import type { Item, Section } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { isTrack, isVideos } from '../../lib/format';
  import Songs from './Songs.svelte';
  import Tile from './Tile.svelte';
  // A section of the service. Playlists and mixes are names first, so they stand as signs. Records and people keep their pictures.
  // `show`: what the listener chose for a library. Only what is near the window is drawn, so a wall of hundreds stays light.
  let { section: s, whole = null, show = null }: { section: Section; whole?: (() => void) | null; show?: 'signs' | 'covers' | 'list' | null } = $props();
  const songs = $derived(s.layout === 'list' && s.items.every(isTrack)), films = $derived(isVideos(s.items)), list = $derived(show === 'list');
  const signs = $derived(show === 'signs' || (!show && s.items.every((i) => ['playlist', 'mix', 'other'].includes(i.kind))));
  let seen = $state.raw<ReadonlySet<number>>(new Set());
  let eye: IntersectionObserver | undefined;
  const places = new WeakMap<Element, number>();
  const watch = (n: number) => (el: HTMLElement) => {
    eye ??= new IntersectionObserver((all) => {
      const more = all.filter((e) => e.isIntersecting).map((e) => { eye!.unobserve(e.target); return places.get(e.target)!; });
      if (more.length) seen = new Set([...seen, ...more]);
    }, { root: el.closest('[data-page]'), rootMargin: '60% 0px' });
    places.set(el, n); eye.observe(el);
    return () => eye?.unobserve(el);
  };
  $effect(() => () => eye?.disconnect());
  const key = (i: Item, k: number) => k + i.id;
</script>

<section>
  {#if s.title || s.all || whole}<header><h2 dir="auto">{s.title}</h2>{#if s.all}<button onclick={() => app.go({ view: 'open', item: s.all! })}>Show all</button>{:else if whole}<button onclick={whole}>Show all</button>{/if}</header>{/if}
  {#if songs}<Songs items={s.items} />
  {:else if list}<ul class="list">{#each s.items as i, k (key(i, k))}<li data-row={k} oncontextmenu={(e) => app.openMenu(e, { item: i })}><button onclick={() => app.activate(i)}><span class="clip" dir="auto">{i.title}</span><span class="clip under">{i.kind === 'artist' ? '' : i.subtitle}</span></button></li>{/each}</ul>
  {:else}<ul class={['wall', { signs, films }]}>{#each s.items as i, k (key(i, k))}<li data-row={k} class={{ now: app.isNow(i) }} oncontextmenu={(e) => app.openMenu(e, { item: i })} {@attach watch(k)}><Tile item={i} {signs} seen={seen.has(k)} wide={films} /></li>{/each}</ul>{/if}
</section>

<style>
  section { padding-bottom: clamp(48px, 8cqh, 110px); }
  header { display: flex; align-items: baseline; justify-content: space-between; gap: 24px; margin-bottom: 22px; }
  h2 { font-size: clamp(24px, 2.1cqw, 54px); font-weight: 900; font-stretch: var(--wide); line-height: 1; letter-spacing: -0.03em; text-transform: uppercase; min-width: 0; overflow-wrap: anywhere; } header button { flex: none; font-weight: 680; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; } header button:hover { text-decoration-thickness: 4px; }
  .wall { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, max(150px, 13cqw)), 1fr)); gap: 34px clamp(18px, 1.9cqw, 44px); } .signs { grid-template-columns: repeat(auto-fill, minmax(min(100%, max(230px, 18cqw)), 1fr)); gap: 34px clamp(24px, 2.3cqw, 56px); } .films { grid-template-columns: repeat(auto-fill, minmax(min(100%, max(230px, 18cqw)), 1fr)); }
  li { position: relative; min-width: 0; } .now::before { content: ''; position: absolute; left: -12px; top: 0; bottom: 0; width: 5px; background: currentColor; }
  .list li { border-top: 2px solid currentColor; } .list button { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); align-items: center; gap: 24px; width: 100%; min-height: 62px; text-align: start; font-size: clamp(22px, 1.7cqw, 40px); font-weight: 780; letter-spacing: -0.02em; } .list button:hover { background: currentColor; } .list button:hover span { color: #09090a; translate: 12px 0; }
  .under { font: 400 16px/1.3 'Geist Mono', monospace; letter-spacing: -0.03em; }
</style>
