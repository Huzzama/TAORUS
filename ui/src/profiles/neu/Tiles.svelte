<script lang="ts">
  import type { Item, Section } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { detail, isTrack, isVideos, kindName } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Songs from './Songs.svelte';
  // A section of the service. What it holds decides its shape: records stand in a long tray or lie each in a bed of its
  // own, artists are six-sided keys, and names without a picture are the keys of a keyboard.
  let { section: s, tray = false, whole = null }: { section: Section; tray?: boolean; whole?: (() => void) | null } = $props();
  const films = $derived(isVideos(s.items)), kind = $derived(s.layout === 'list' && s.items.every(isTrack) ? 'songs' : s.items.every((i) => i.kind === 'artist') ? 'comb' : s.items.every((i) => !i.artwork && !app.collages(i) && !['album', 'playlist', 'mix'].includes(i.kind)) ? 'keys' : tray ? 'tray' : 'beds');
  let seen = $state.raw<ReadonlySet<number>>(new Set()), eye: IntersectionObserver | undefined, strip = $state<HTMLElement>(), ends = $state({ left: true, right: false });
  const places = new WeakMap<Element, number>();
  const watch = (n: number) => (el: HTMLElement) => {
    eye ??= new IntersectionObserver((all) => { const more = all.filter((e) => e.isIntersecting).map((e) => { eye!.unobserve(e.target); return places.get(e.target)!; }); if (more.length) seen = new Set([...seen, ...more]); }, { root: el.closest('[data-page]'), rootMargin: '60% 30%' });
    places.set(el, n); eye.observe(el);
    return () => eye?.unobserve(el);
  };
  $effect(() => () => eye?.disconnect());
  const look = () => { if (strip) ends = { left: strip.scrollLeft < 8, right: strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 8 }; };
  $effect(() => { void s.items; look(); });
  const slide = (by: number) => strip?.scrollBy({ left: by * strip.clientWidth * 0.8, behavior: app.settings.reduceMotion ? 'auto' : 'smooth' });
  const under = (i: Item) => (i.kind === 'artist' ? '' : i.subtitle || detail(i) || kindName(i));
  // Rows of six-sided keys lie in the gaps of the row before, so their number in a row has to be known.
  let broad = $state(0); const cell = $derived(Math.max(138, Math.min(210, broad / 7.5))), row = $derived(Math.max(1, Math.floor((broad - cell / 2) / cell)));
  const at = (k: number) => { const pair = row * 2, n = k % pair, odd = n >= row; return { r: Math.floor(k / pair) * 2 + (odd ? 1 : 0), x: (odd ? n - row + 0.5 : n) * cell }; };
</script>

<section>
  {#if s.title || s.all || whole}<header><h2 dir="auto">{s.title}</h2>
    {#if s.all}<button class="all" onclick={() => app.go({ view: 'open', item: s.all! })}>Show all</button>{:else if whole}<button class="all" onclick={whole}>Show all</button>{/if}
    {#if kind === 'tray' && !(ends.left && ends.right)}<span class="arrows"><button class="key round" aria-label="Back in {s.title}" disabled={ends.left} onclick={() => slide(-1)}><Icon name="back" size={18} /></button><button class="key round" aria-label="More of {s.title}" disabled={ends.right} onclick={() => slide(1)}><Icon name="forward" size={18} /></button></span>{/if}</header>{/if}
  {#if kind === 'songs'}<Songs items={s.items} />
  {:else if kind === 'keys'}<ul class="keys">{#each s.items as i (i.id + i.title)}<li><button class="key" onclick={() => app.activate(i)} oncontextmenu={(e) => app.openMenu(e, { item: i })}>{i.title}</button></li>{/each}</ul>
  {:else if kind === 'comb'}<ul class="comb" bind:clientWidth={broad} style:height="{broad ? (at(s.items.length - 1).r * 0.866 + 1.16) * cell + 8 : 300}px" style:--cell="{cell}px">{#if broad}{#each s.items as i, k (k + i.id)}{const p = $derived(at(k))}<li class={{ now: app.isNow(i) }} style:left="{p.x}px" style:top="{p.r * 0.866 * cell}px" oncontextmenu={(e) => app.openMenu(e, { item: i })} {@attach watch(k)}>
    <button class="hex" aria-label="Open {i.title}" onclick={() => app.activate(i)}><span class="lid"><span class="face"><span class="inner">{#if seen.has(k)}<Artwork item={i} size={480} />{/if}<span class="label" dir="auto">{i.title}</span></span></span></span></button></li>{/each}{/if}</ul>
  {:else}<ul class={[kind, { films }]} bind:this={strip} onscroll={look}>{#each s.items as i, k (k + i.id)}<li data-row={k} class={{ now: app.isNow(i) }} oncontextmenu={(e) => app.openMenu(e, { item: i })} {@attach watch(k)}>
    <button class="hit" aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button>
    <span class={['bed', { round: i.kind === 'artist' }]}><span class="lift">{#if seen.has(k)}<Artwork item={i} size={480} wide={films} round={i.kind === 'artist'} />{/if}</span></span>
    <span class="clip name" dir="auto">{i.title}</span>{#if under(i)}<span class="clip under">{under(i)}</span>{/if}
  </li>{/each}</ul>{/if}
</section>

<style>
  section { padding-bottom: clamp(48px, 7cqh, 92px); } header { display: flex; align-items: center; gap: 20px; min-height: 46px; margin-bottom: 22px; } h2 { flex: 1; min-width: 0; font: 700 clamp(20px, 1.55cqw, 36px)/1.12 'Unbounded Variable', 'Noto Sans CJK JP', sans-serif; letter-spacing: -0.045em; overflow-wrap: anywhere; } .all { flex: none; font-weight: 620; color: var(--soft); } .all:hover { color: var(--ink); text-decoration: underline; text-underline-offset: 5px; } .arrows { display: flex; gap: 12px; }
  .beds { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, max(160px, 13.2cqw)), 1fr)); gap: 34px clamp(20px, 2cqw, 44px); } .beds.films { grid-template-columns: repeat(auto-fill, minmax(min(100%, max(240px, 19cqw)), 1fr)); }
  .beds li, .tray li { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; } .hit { position: absolute; inset: 0; z-index: 2; border-radius: 26px; } .hit:focus-visible { outline: 2px solid var(--ink); outline-offset: 5px; }
  .bed { display: block; margin-bottom: 13px; border-radius: 26px; background: var(--floor); box-shadow: var(--in); padding: 11px; --art-radius: 17px; } .bed.round { border-radius: 50%; } .lift { position: relative; display: block; aspect-ratio: 1; border-radius: 17px; } .round .lift { border-radius: 50%; } .films .lift { aspect-ratio: 16 / 9; }
  /* A record lies in its bed, and its shadow is there before it comes up, so only its strength changes. */
  .lift { transition: transform 260ms cubic-bezier(0.3, 1.3, 0.5, 1); } .lift::before { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: 7px 10px 20px var(--deep), 2px 3px 5px var(--deep); opacity: 0.45; transition: opacity 220ms; } .hit:hover ~ .bed .lift, .hit:focus-visible ~ .bed .lift { transform: translate(-3px, -4px) scale(1.035); } .hit:hover ~ .bed .lift::before { opacity: 1; } .hit:active ~ .bed .lift { transform: scale(0.975); } .hit:active ~ .bed .lift::before { opacity: 0.15; }
  .name { font-weight: 660; padding-inline: 4px; } .under { color: var(--soft); font-size: 0.92em; padding-inline: 4px; } .now .name { color: var(--live); } .now .bed { background: color-mix(in srgb, var(--lamp) 55%, var(--floor)); }
  .tray { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(max(150px, 12.2cqw), 15cqw); gap: 24px; padding: 24px 26px 20px; border-radius: 34px; background: var(--floor); box-shadow: var(--in-l); overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; scroll-padding: 26px; } .tray.films { grid-auto-columns: max(230px, 19cqw); } .tray li { scroll-snap-align: start; } .tray .bed { background: none; box-shadow: none; padding: 0; margin-bottom: 15px; } .tray .lift::before { opacity: 0.8; } .tray .now .lift { outline: 4px solid var(--lamp); }
  .keys { display: flex; flex-wrap: wrap; gap: 16px; } .keys .key { padding: 0 28px; min-height: 66px; border-radius: 20px; font-size: clamp(16px, 1.1cqw, 24px); font-weight: 660; } .keys li { flex: 1 1 auto; max-width: 420px; display: grid; }
  .comb { position: relative; } .comb li { position: absolute; width: var(--cell); height: calc(var(--cell) * 1.1547); } .hex { position: absolute; inset: 0; clip-path: none; pointer-events: none; outline: none; }
  .lid { position: absolute; inset: 5px; filter: drop-shadow(-3px -4px 5px var(--hi)) drop-shadow(6px 9px 8px var(--lo)); transition: transform 260ms cubic-bezier(0.3, 1.3, 0.5, 1); } .face { position: absolute; inset: 0; clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%); background: linear-gradient(145deg, #fff, color-mix(in srgb, var(--ground) 78%, #7d8cab)); pointer-events: auto; --art-radius: 0; } .inner { position: absolute; inset: 7px; clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%); } .inner > :global(.art) { position: absolute; inset: 0 -7.8%; width: auto; }
  .label { position: absolute; inset: auto 0 0; padding: 26% 12% 20%; text-align: center; font-size: 14px; font-weight: 700; line-height: 1.15; color: #fff; background: linear-gradient(#0000, #0009 46%); overflow-wrap: anywhere; } .hex:hover .lid, .hex:focus-visible .lid { transform: translate(-3px, -6px) scale(1.05); } .hex:focus-visible .label { text-decoration: underline; text-decoration-thickness: 3px; } .hex:active .lid { transform: scale(0.95); } .comb li:hover, .comb li:focus-within { z-index: 1; }
</style>
