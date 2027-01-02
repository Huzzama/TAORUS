<script lang="ts">
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { albumView, formOf } from '../../lib/album';
  import { once } from '../../lib/facts';
  import { sized } from '../../lib/format';
  import { lead, legal } from '../../lib/pages';
  import type { PageDesk } from '../../lib/pageview.svelte';
  import { parts } from '../../lib/title';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Moving from '../../kit/Moving.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Liquid from './Liquid.svelte';
  import { drops, knownTint, look, number, over, PEARL, tintOf, type Tint } from './look.svelte';
  import Songs from './Songs.svelte';
  import Tiles from './Tiles.svelte';
  import Words from './Words.svelte';
  // A record: a field of liquid in the colours of its cover, its name on it, and the cover as a slab of glass that
  // hangs over the edge. What is read and pressed stands on quiet paper at the right.
  let { item, page, desk, tall, wide, ride }: { item: Item; page: Page | null; desk: PageDesk; tall: number; wide: number; ride: () => number } = $props();
  const route = app.route;
  let tint = $state.raw<Tint>(PEARL);
  $effect.pre(() => { const u = item.artwork; let on = true; tint = knownTint(u) ?? tint; void tintOf(u).then((t) => { if (on) tint = t; }); return () => { on = false; }; });
  $effect(() => { if (app.route === route) look.room = tint.room; });
  const view = $derived(page && albumView(page)), rows = $derived(page ? lead(page) : null), listed = $derived(rows?.items ?? []);
  const by = $derived(item.artists.map((a) => a.name).join(', ') || null);
  const facts = $derived(!page ? [] : view ? once([[view.form, ...view.about].join(', '), view.size, view.released, item.quality ? (/\d|\s/.test(item.quality) ? item.quality : `Quality: ${item.quality}`) : '']) : once([formOf(page, item), ...page.facts.filter((f) => !legal(f))]));
  const high = $derived(wide < tall * 1.05 || wide < 860), here = $derived(!!page && desk.playsHere(page)), start = $derived(!!page && (!!item.play || listed.some((i) => i.play)));
  const others = $derived(page?.sections.filter((s) => s !== rows && s.items.length) ?? []), t = $derived(parts(item.title));
  let field = $state<HTMLElement>(), slab = $state<HTMLElement>(), room = $state({ w: 0, h: 0 });
  $effect(() => {
    const f = field, s = slab, tip = high;
    if (!f || app.route !== route) return;
    look.page = {
      slab: () => { const r = s?.getBoundingClientRect(); return r?.width ? [{ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2 - 20, h: r.height / 2 - 20, r: 34, deep: 26, pane: true, melt: 34, ride: tip ? ride() : 0 }] : null; },
      mol: () => drops(f, tip ? [[0.14, 0.94, 0.09], [0.3, 0.8, 0.05], [0.44, 0.9, 0.035]] : [[0.6, 0.5, 0.042], [0.44, 0.565, 0.085], [0.24, 0.5, 0.05], [0.13, 0.64, 0.105], [0.33, 0.7, 0.034]], 0.08, tip ? ride() : 0),
    };
  });
</script>

<div class={['record', { high }]} style:--ground={tint.room.ground} style:--spot={tint.spot} style:--on={tint.on} style:--high="{Math.max(600, tall)}px">
  <div class="field" bind:this={field} style:color={over(tint)}>
    <Liquid {tint} seed={number(item.title)} />
    <div class="title" bind:clientWidth={room.w} bind:clientHeight={room.h}>{#if room.w}<Words text={t.main} width={room.w} height={room.h} />{/if}</div>
    {#if item.artwork || app.collages(item)}<div class="slab" bind:this={slab} data-lens={item.artwork ? 'picture' : undefined} data-src={sized(item.artwork, 640)}><Artwork {item} size={1000} wide={!!page?.album?.video} />{#if item.motion && app.settings.movingCovers}{#key item.motion}<Moving list={item.motion} />{/key}{/if}</div>{/if}
  </div>
  <div class="side">
    <p class="by">{#if by || item.subtitle}<Links {item} />{/if}</p>{#if t.aside}<p>{t.aside}</p>{/if}
    <ul>{#each facts as f}<li>{f}</li>{/each}</ul>
    <div class="acts">
      {#if start}<button class="go" onclick={() => desk.press(page!)}><Icon name={here ? 'pause' : 'play'} size={22} />{here ? 'Pause' : 'Play'}</button>{/if}
      {#if start && app.shuffles(item)}<button aria-label="Shuffle {item.title}" title="Shuffle" onclick={() => desk.start(page!, true)}><Icon name="shuffle" size={22} /></button>{/if}
      {#if page}<SaveButton {item} size={22} /><button aria-label="More for {item.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item })}><Icon name="more" size={22} /></button>{/if}
    </div>
    {#if rows}<Songs items={listed} {by} playlist={app.editing} drag={app.editing ? desk.drag : null} />{/if}
    {#if page?.more}<button class="further" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
    {#if page?.description}<p class="text">{page.description}</p>{/if}
    {#if view?.rights.length}<p class="rights">{view.rights.join(' ')}</p>{/if}
    {#each others as s, n (n + s.title)}<Tiles section={s} />{/each}
  </div>
</div>

<style>
  .record { display: grid; grid-template-columns: 54cqw minmax(0, 1fr); background: var(--ground); min-height: 100%; transition: background-color 420ms; }
  .field { position: sticky; top: 0; height: var(--high); z-index: 1; } .title { position: absolute; left: var(--edge); right: 3cqw; top: 92px; height: calc(var(--high) * 0.36); }
  .slab { position: absolute; right: -5cqw; bottom: calc(var(--dock) + 44px); width: min(24cqw, var(--high) * 0.38); border-radius: 54px; --art-radius: 54px; overflow: hidden; }
  .side { padding: 96px var(--edge) calc(var(--dock) + 70px) 8.4cqw; min-width: 0; } .by { font-size: clamp(24px, 2cqw, 46px); font-weight: 700; letter-spacing: -0.04em; line-height: 1.1; }
  ul { display: flex; flex-wrap: wrap; gap: 2px 20px; margin: 10px 0 20px; color: var(--soft); } .acts { display: flex; align-items: center; gap: 4px; margin-bottom: 24px; } .acts button { padding: 12px; border-radius: 50%; } .acts button:hover { background: var(--hover); }
  .acts .go, .acts .go:hover { display: flex; align-items: center; gap: 9px; margin-right: 6px; padding: 13px 26px 13px 19px; border-radius: 99px; background: var(--spot); color: var(--on); font-size: 19px; font-weight: 700; } .go:active { scale: 0.96; }
  .text { margin: 40px 0 0; line-height: 1.55; max-width: 60ch; white-space: pre-line; user-select: text; } .rights { margin: 22px 0 40px; color: var(--soft); font-size: 14.5px; } .further { margin-top: 14px; font-weight: 640; text-decoration: underline; text-underline-offset: 4px; }
  .high { display: block; } .high .field { position: relative; height: calc(var(--high) * 0.56); } .high .title { height: calc(var(--high) * 0.2); right: var(--edge); } .high .slab { right: var(--edge); bottom: -5cqh; width: calc(var(--high) * 0.25); } .high .side { padding: 30px var(--edge) calc(var(--dock) + 60px); }
</style>
