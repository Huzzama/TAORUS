<script lang="ts">
  import { untrack } from 'svelte';
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import type { PageDesk } from '../../lib/pageview.svelte';
  import { sized } from '../../lib/format';
  import ArtistBackdrop from '../../kit/ArtistBackdrop.svelte';
  import ArtistName from '../../kit/ArtistName.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Concerts from '../../kit/Concerts.svelte';
  import Icon from '../../kit/Icon.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import { pair } from './colour';
  import { look } from './look.svelte';
  import Mix from './Mix.svelte';
  import Shelf from './Shelf.svelte';
  // An artist fills the whole window in two colours: the moving picture where there is one, else a photograph.
  // The name stands on it, in the artist's own lettering where there is one, and blades pass in front.
  let { item, page, desk, wide, tall }: { item: Item; page: Page | null; desk: PageDesk; wide: number; tall: number } = $props();
  const place = app.route, two = $derived(pair(item.title)), extras = $derived(desk.more.now);
  $effect(() => { if (app.route === place) look.page = two.poster; });
  // Ink stays black and light becomes one loud colour. All of it is one sum for each pixel, because a film asks for it on every picture.
  const ink = $props.id();
  const matrix = $derived([1, 3, 5].map((n) => { const t = parseInt(two.tone.slice(n, n + 2), 16) / 255; return [0.2126, 0.7152, 0.0722].map((v) => (v * 1.46 * t).toFixed(4)).join(' ') + ` 0 ${(-0.13 * t).toFixed(4)}`; }).join(' ') + ' 0 0 0 1 0');
  let hero = $state<HTMLElement>(), plain = $state(false);
  const still = $derived(extras?.photo ? null : (page?.banner ?? sized(item.artwork, 1280, false)));
  const narrow = $derived(wide < 940 || wide < tall);
  $effect(() => {
    const el = hero, small = narrow;
    if (app.route !== place || !el) return;
    const at = (x: (w: number) => number, y: number, k = 1) => () => { const r = el.getBoundingClientRect(), s = (r.height / 1080) * k; return r.bottom < -200 ? null : { x: r.left + x(r.width), y: r.top + y * s, scale: s }; };
    untrack(() => { look.metal = { right: { name: 'wingRight', at: () => { const p = at((w) => w, 0)(); return p && { ...p, x: p.x + (small ? 440 : 300) * p.scale }; } }, ...(small ? {} : { left: { name: 'wingLeft', at: () => { const p = at(() => 0, 150)(); return p && { ...p, x: p.x - 210 * p.scale }; } } }) }; });
  });
  const shelf = $derived(page?.sections.find((s) => s.layout !== 'list' && s.items.filter((i) => i.kind === 'album' && i.artwork).length > 2));
  const records = $derived(narrow ? [] : (shelf?.items.filter((i) => i.kind === 'album' && i.artwork).slice(0, 3) ?? []));
  const AT = [[81.5, 8, 9.8], [74, 31, 9.4], [75.5, 60, 8]];
  const here = $derived(!!page && desk.playsHere(page));
</script>

<div class="hero" bind:this={hero}>
  <svg class="ink" aria-hidden="true"><filter id={ink} color-interpolation-filters="sRGB"><feColorMatrix values={matrix} /></filter></svg>
  <div class="picture" aria-hidden="true">
    <div class="film" style:filter={plain ? null : `url(#${ink})`}>{#if extras?.photo}<ArtistBackdrop {extras} always />{:else if still}<img src={still} alt="" referrerpolicy="no-referrer" decoding="async" />{/if}</div>
    <i class="foot"></i>
  </div>
  <div class="name"><ArtistName {extras}><Mix text={item.title} width={wide * (narrow ? 0.9 : 0.54)} height={tall * 0.34} most={330} /></ArtistName></div>
  <div class="acts">
    {#if page && (item.play || page.header?.play || page.sections[0]?.layout === 'list')}<button class="go" onclick={() => desk.press(page)}><Icon name={here ? 'pause' : 'play'} size={24} />{here ? 'Pause' : 'Play'}</button>{/if}
    <SaveButton {item} size={24} /><button aria-label="More for {item.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item })}><Icon name="more" size={24} /></button>
    {#if extras?.photo || still}<button class="colour" aria-pressed={plain} onclick={() => (plain = !plain)}>{plain ? 'Poster colours' : 'Original picture'}</button>{/if}
    {#if page?.facts.length}<span class="facts">{#each page.facts.slice(0, 2) as f}<span>( {f} )</span>{/each}</span>{/if}
  </div>
  {#each records as r, n (r.id)}
    <div class="record" style="left: {AT[n][0]}cqw; top: {AT[n][1]}cqh; width: {AT[n][2]}cqw; --n: {n}">
      <button class="hit" aria-label="Open {r.title}" onclick={() => app.activate(r)} oncontextmenu={(e) => app.openMenu(e, { item: r })}></button>
      <Artwork item={r} size={480} /><span class="tag clip" dir="auto">{r.title}</span>
    </div>
  {/each}
</div>
{#if page}
  <div class="rest">
    {#each page.sections as s, n (n + s.title)}{#if s.items.length}<Shelf section={s} />{/if}{/each}
    <Concerts more={desk.more} />
    {#if page.description}<p>{page.description}</p>{/if}
    {#if page.more}<button class="more" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
  </div>
{/if}

<style>
  .hero { position: relative; height: 100cqh; min-height: 560px; overflow: hidden; }
  .picture, .film, .picture i { position: absolute; inset: 0; } .picture { animation: show 600ms; } .ink { position: absolute; width: 0; height: 0; } @keyframes show { from { opacity: 0; } }
  .film img { width: 100%; height: 100%; object-fit: cover; object-position: center 24%; }
  /* The picture may be bright anywhere, so what is read on it stands in shade. */
  .foot { background: linear-gradient(0deg, var(--ground) 0, transparent 26%), linear-gradient(200deg, #ffffff1a 0, transparent 42%, #0000004d 100%), linear-gradient(180deg, color-mix(in srgb, var(--ground) 72%, transparent) 0, transparent 15%), radial-gradient(74% 78% at 0 100%, color-mix(in srgb, var(--ground) 84%, transparent) 20%, transparent); }
  .name { position: absolute; left: var(--edge); bottom: calc(246px * var(--dock) + 62px); width: 58cqw; --logo-width: 52cqw; --logo-height: 34cqh; }
  .acts { position: absolute; left: var(--edge); bottom: calc(240px * var(--dock)); display: flex; align-items: center; gap: 4px; } .acts button { padding: 10px; } .acts button:hover { background: var(--hover); }
  .acts .go, .acts .go:hover { display: flex; align-items: center; gap: 10px; padding: 10px 28px 10px 20px; font-weight: 820; font-size: 20px; background: var(--accent); color: var(--on-accent); clip-path: polygon(0 0, 100% 0, calc(100% - 13px) 100%, 0 100%); }
  .facts { display: grid; margin-left: 16px; font: 500 13.5px/1.5 'Martian Mono Variable', monospace; letter-spacing: -0.05em; }
  .record { position: absolute; animation: rise 560ms calc(200ms + var(--n) * 70ms) cubic-bezier(0.22, 0.8, 0.2, 1) backwards; } @keyframes rise { from { opacity: 0; transform: translateY(calc(var(--far) * 2)); } }
  .record:hover { z-index: 1; } .hit { position: absolute; inset: 0; z-index: 1; }
  .tag { display: block; width: calc(100% + 14px); padding: 6px 22px 7px 10px; font-weight: 800; font-size: 17px; background: var(--accent); color: var(--on-accent); clip-path: polygon(0 0, 100% 0, calc(100% - 13px) 100%, 0 100%); }
  .acts .colour { font-weight: 700; margin-left: 6px; }
  .rest { display: grid; grid-template-columns: minmax(0, 1fr); gap: 60px; padding: 50px var(--edge) calc(300px * var(--dock)); } .rest p { max-width: 64ch; font-size: 18px; line-height: 1.5; white-space: pre-line; user-select: text; }
  .more { justify-self: start; padding: 10px 24px; font-weight: 800; background: var(--accent); color: var(--on-accent); }
  @container (max-width: 940px) { .name { width: auto; right: var(--edge); } .facts { display: none; } }
</style>
