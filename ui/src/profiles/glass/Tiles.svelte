<script lang="ts">
  import type { Item, Section } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { detail, isTrack, isVideos, kindName, sized } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import { look } from './look.svelte';
  import Songs from './Songs.svelte';
  // A section of the service on ruled paper. The pane of glass stands on whatever the pointer or the keyboard is on.
  // Only what is near the window is drawn, so a library of hundreds stays light.
  let { section: s, whole = null }: { section: Section; whole?: (() => void) | null } = $props();
  const songs = $derived(s.layout === 'list' && s.items.every(isTrack)), films = $derived(isVideos(s.items));
  let seen = $state.raw<ReadonlySet<number>>(new Set()), eye: IntersectionObserver | undefined;
  const places = new WeakMap<Element, number>();
  const watch = (n: number) => (el: HTMLElement) => {
    eye ??= new IntersectionObserver((all) => { const more = all.filter((e) => e.isIntersecting).map((e) => { eye!.unobserve(e.target); return places.get(e.target)!; }); if (more.length) seen = new Set([...seen, ...more]); }, { root: el.closest('[data-page]'), rootMargin: '60% 0px' });
    places.set(el, n); eye.observe(el);
    return () => eye?.unobserve(el);
  };
  $effect(() => () => eye?.disconnect());
  const under = (i: Item) => (i.kind === 'artist' ? '' : i.subtitle || detail(i) || kindName(i));
  const on = (e: Event) => { look.focus = (e.currentTarget as HTMLElement).parentElement!.querySelector('.cover'); };
  const off = () => { look.focus = null; };
</script>

<section>
  {#if s.title || s.all || whole}<header><h2 dir="auto">{s.title}</h2>{#if s.all}<button onclick={() => app.go({ view: 'open', item: s.all! })}>Show all</button>{:else if whole}<button onclick={whole}>Show all</button>{/if}</header>{/if}
  {#if songs}<Songs items={s.items} />
  {:else}<ul class={{ films }}>{#each s.items as i, k (k + i.id)}<li data-row={k} class={{ now: app.isNow(i) }} oncontextmenu={(e) => app.openMenu(e, { item: i })} {@attach watch(k)}>
    <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)} onpointerenter={on} onpointerleave={off} onfocus={(e) => { if (e.currentTarget.matches(':focus-visible')) on(e); }} onblur={off}></button>
    <span class={['cover', { round: i.kind === 'artist' }]}>{#if seen.has(k)}<span class="seen" data-lens={i.artwork ? 'picture' : undefined} data-src={sized(i.artwork, 320, !films)}><Artwork item={i} size={480} wide={films} round={i.kind === 'artist'} /></span>{/if}</span>
    <span class="clip name" dir="auto">{i.title}</span>{#if under(i)}<span class="clip under">{under(i)}</span>{/if}
  </li>{/each}</ul>{/if}
</section>

<style>
  section { padding-bottom: clamp(44px, 7cqh, 96px); }
  header { display: flex; align-items: baseline; justify-content: space-between; gap: 24px; padding: 14px 0 20px; border-top: 1px solid var(--line); }
  h2 { font-size: clamp(25px, 2.1cqw, 50px); font-weight: 720; line-height: 1.05; letter-spacing: -0.045em; min-width: 0; overflow-wrap: anywhere; } header button { flex: none; font-weight: 560; } header button:hover { text-decoration: underline; text-underline-offset: 4px; }
  ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, max(156px, 13.4cqw)), 1fr)); gap: 30px clamp(16px, 1.7cqw, 40px); } .films { grid-template-columns: repeat(auto-fill, minmax(min(100%, max(230px, 19cqw)), 1fr)); }
  li { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; }
  .hit { position: absolute; inset: 0; z-index: 1; } .hit:focus-visible { outline-offset: 6px; border-radius: 18px; }
  .cover { display: block; aspect-ratio: 1; margin-bottom: 11px; border-radius: 16px; --art-radius: 16px; transition: transform 380ms cubic-bezier(0.16, 1, 0.3, 1); } .films .cover { aspect-ratio: 16 / 9; } .seen { display: block; } .round { border-radius: 50%; }
  .hit:active ~ .cover { transform: scale(0.97); } .name { font-weight: 640; letter-spacing: -0.015em; } .now .name::before { content: ''; display: inline-block; width: 9px; height: 9px; margin-right: 8px; border-radius: 50%; background: var(--spot); } .under { color: var(--soft); font-size: 0.92em; }
  :global(.still) .cover { transition: none; }
</style>
