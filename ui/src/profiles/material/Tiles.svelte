<script lang="ts">
  import type { Item, Section } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { detail, isTrack, isVideos, kindName } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import { pick, PORTRAITS, shape } from './shapes';
  import Songs from './Songs.svelte';
  // A section of the service. What it holds decides its form: people are shapes, names without a picture are blocks of
  // colour, records stand in a reel or on a wall, and songs are connected rows.
  let { section: s, reel = false, whole = null }: { section: Section; reel?: boolean; whole?: (() => void) | null } = $props();
  const films = $derived(isVideos(s.items)), kind = $derived(s.layout === 'list' && s.items.every(isTrack) ? 'songs' : s.items.every((i) => i.kind === 'artist') ? 'people' : s.items.every((i) => !i.artwork && !app.collages(i) && !['album', 'playlist', 'mix'].includes(i.kind)) ? 'blocks' : reel ? 'reel' : 'wall');
  let seen = $state.raw<ReadonlySet<number>>(new Set()), eye: IntersectionObserver | undefined, strip = $state<HTMLElement>(), ends = $state({ left: true, right: false });
  const places = new WeakMap<Element, number>();
  const watch = (k: number) => (el: HTMLElement) => {
    eye ??= new IntersectionObserver((all) => { const more = all.filter((e) => e.isIntersecting).map((e) => { eye!.unobserve(e.target); return places.get(e.target)!; }); if (more.length) seen = new Set([...seen, ...more]); }, { root: el.closest('[data-page]'), rootMargin: '60% 30%' });
    places.set(el, k); eye.observe(el);
    return () => eye?.unobserve(el);
  };
  $effect(() => () => eye?.disconnect());
  const check = () => { if (strip) ends = { left: strip.scrollLeft < 8, right: strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 8 }; };
  $effect(() => { void s.items; check(); });
  const slide = (by: number) => strip?.scrollBy({ left: by * strip.clientWidth * 0.8, behavior: app.settings.reduceMotion ? 'auto' : 'smooth' });
  const under = (i: Item) => (i.kind === 'artist' ? '' : i.subtitle || detail(i) || kindName(i));
  const TONES = ['a', 'b', 'c', 'd', 'e'], stretch = (t: string) => Math.round(Math.max(46, Math.min(151, 151 - (t.length - 4) * 8)));
</script>

<section>
  {#if s.title || s.all || whole}<header><h2 dir="auto">{s.title}</h2>
    {#if s.all}<button class="btn" onclick={() => app.go({ view: 'open', item: s.all! })}>Show all</button>{:else if whole}<button class="btn" onclick={whole}>Show all</button>{/if}
    {#if kind === 'reel' && !(ends.left && ends.right)}<span class="group"><button class="btn icon" aria-label="Back in {s.title}" disabled={ends.left} onclick={() => slide(-1)}><Icon name="back" size={20} /></button><button class="btn icon" aria-label="More of {s.title}" disabled={ends.right} onclick={() => slide(1)}><Icon name="forward" size={20} /></button></span>{/if}</header>{/if}
  {#if kind === 'songs'}<Songs items={s.items} />
  {:else if kind === 'blocks'}<ul class="blocks">{#each s.items as i, k (i.id + i.title)}<li class={TONES[(k * 2 + Math.floor(k / 5)) % 5]}><button onclick={() => app.activate(i)} oncontextmenu={(e) => app.openMenu(e, { item: i })}><span style:font-stretch="{stretch(i.title)}%">{i.title}</span></button></li>{/each}</ul>
  {:else}<ul class={[kind, { films }]} bind:this={strip} onscroll={check}>{#each s.items as i, k (k + i.id)}{const person = $derived(i.kind === 'artist')}<li data-row={k} class={{ now: app.isNow(i), person }} oncontextmenu={(e) => app.openMenu(e, { item: i })} {@attach watch(k)}>
    <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button>
    <span class="pic"><span class="cut" style:clip-path={person ? shape(pick(i.title, PORTRAITS)) : null}>{#if seen.has(k)}<Artwork item={i} size={480} wide={films} />{/if}</span><i class="mark" style:clip-path={shape(app.isNow(i) ? 'sunny' : 'cookie9')}><Icon name={app.isNow(i) ? 'volume' : isTrack(i) ? 'play' : 'forward'} size={22} /></i></span>
    <span class="name" dir="auto">{i.title}</span>{#if under(i)}<span class="clip under">{under(i)}</span>{/if}
  </li>{/each}</ul>{/if}
</section>

<style>
  section { padding-bottom: clamp(40px, 6cqh, 72px); } header { display: flex; align-items: center; gap: 10px; min-height: 48px; margin-bottom: 18px; } h2 { flex: 1; min-width: 0; font-size: clamp(26px, 2.5cqw, 46px); font-weight: 860; font-stretch: 130%; letter-spacing: -0.035em; line-height: 1.02; overflow-wrap: anywhere; }
  .wall { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, max(158px, 15cqw)), 1fr)); gap: 30px 16px; } .wall.films { grid-template-columns: repeat(auto-fill, minmax(min(100%, max(240px, 23cqw)), 1fr)); }
  .reel { display: grid; grid-auto-flow: column; grid-auto-columns: max(170px, 18.4cqw); gap: 12px; margin: 0 -38px; padding: 0 38px; scroll-padding: 38px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; } .reel.films { grid-auto-columns: max(250px, 27cqw); } .reel li { scroll-snap-align: start; }
  .people { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, max(150px, 14cqw)), 1fr)); gap: 30px 20px; } .people .name, .person .name { text-align: center; }
  li { position: relative; min-width: 0; } .hit { position: absolute; inset: 0; z-index: 2; border-radius: 28px; } .hit:focus-visible { outline: 3px solid var(--focus); outline-offset: 4px; }
  /* A cover that is pointed at draws its corners in, and a seal comes out of its corner. */
  .pic { position: relative; display: block; margin-bottom: 11px; } .cut { display: block; aspect-ratio: 1; overflow: hidden; border-radius: 28px; background: var(--c3); --art-radius: 0; transition: border-radius 420ms var(--spatial-fast), scale 420ms var(--spatial-fast); } .films .cut { aspect-ratio: 16 / 9; } .person .cut { border-radius: 0; } .hit:hover ~ .pic .cut, .hit:focus-visible ~ .pic .cut { border-radius: 52px 14px; } .person .hit:hover ~ .pic .cut, .person .hit:focus-visible ~ .pic .cut { border-radius: 0; scale: 1.05; } .hit:active ~ .pic .cut { scale: 0.96; }
  .mark { position: absolute; right: -4px; bottom: -4px; display: grid; place-items: center; width: 58px; height: 58px; background: var(--pri); color: var(--on-pri); scale: 0; rotate: -70deg; transition: scale 360ms var(--spatial-fast), rotate 460ms var(--spatial); } :is(.hit:hover, .hit:focus-visible) ~ .pic .mark, .now .mark { scale: 1; rotate: 0deg; } .now .mark { background: var(--ter); color: var(--on-ter); }
  .name { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; font-weight: 680; font-size: 1.04em; line-height: 1.22; } .under { color: var(--on-var); font-size: 0.92em; margin-top: 2px; } .now .name { color: var(--pri); }
  .blocks { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, max(190px, 21cqw)), 1fr)); gap: 8px; } .blocks button { position: relative; isolation: isolate; width: 100%; height: clamp(84px, 11cqh, 130px); padding: 0 20px 12px; text-align: start; display: flex; align-items: flex-end; border-radius: 24px; overflow: hidden; font-size: clamp(26px, 2.3cqw, 44px); font-weight: 860; letter-spacing: -0.03em; line-height: 0.92; transition: border-radius 360ms var(--spatial-fast); } .blocks button::after { content: ''; position: absolute; z-index: -1; inset: 0; background: currentColor; opacity: 0; transition: opacity 150ms; } .blocks button:hover::after { opacity: 0.1; } .blocks button:hover, .blocks button:focus-visible { border-radius: 60px 24px; } .blocks button:active { border-radius: 12px; } .blocks button:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; } .blocks span { overflow-wrap: anywhere; }
  .a button { background: var(--pri); color: var(--on-pri); } .b button { background: var(--ter-c); color: var(--on-ter-c); } .c button { background: var(--pri-c); color: var(--on-pri-c); } .d button { background: var(--ter); color: var(--on-ter); } .e button { background: var(--c4); color: var(--on-sur); }
  @container (max-width: 640px) { .reel { margin: 0 -18px; padding: 0 18px; scroll-padding: 18px; } }
</style>
