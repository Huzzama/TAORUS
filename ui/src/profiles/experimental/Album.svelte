<script lang="ts">
  import { untrack } from 'svelte';
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { albumView, formOf } from '../../lib/album';
  import { once } from '../../lib/facts';
  import { lead, legal } from '../../lib/pages';
  import type { PageDesk } from '../../lib/pageview.svelte';
  import { parts } from '../../lib/title';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Moving from '../../kit/Moving.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import { DARK, lot, type Pair } from './colour';
  import { dress, measure } from './dress.svelte';
  import { look, pending } from './look.svelte';
  import { number } from './sign';
  import Sign from './Sign.svelte';
  import Songs from './Songs.svelte';
  import Wall from './Wall.svelte';
  // A record in three bands: its sign turned on its side, its songs, its cover. What was pressed is known before
  // the service answers, so the bands stand at once. `landed`: they slide in over the wall it was pressed on.
  let { item, page, desk, tall, wide, landed, down }: { item: Item; page: Page | null; desk: PageDesk; tall: number; wide: number; landed: boolean; down: number } = $props();
  const route = app.route, from = untrack(() => pending(item.id));
  $effect(() => measure(item, true));
  let held: Pair | null = null;
  /** The page may bring another address for the same cover. The colours it arrived with stay until the new ones are known. */
  const c = $derived.by(() => (held = dress(item) ?? held ?? lot(number(item.title))));
  const view = $derived(page && albumView(page)), rows = $derived(page ? lead(page) : null), listed = $derived(rows?.items ?? []);
  const by = $derived(item.artists.map((a) => a.name).join(', ') || null);
  const facts = $derived(!page ? [] : view ? once([[view.form, ...view.about].join(', '), view.size, view.released, item.quality ? (/\d|\s/.test(item.quality) ? item.quality : `Quality: ${item.quality}`) : '', ...view.rights]) : once([formOf(page, item), ...page.facts.filter((f) => !legal(f))]));
  const pictured = $derived(!!item.artwork || app.collages(item)), high = $derived(wide < tall * 1.05 || wide < 700);
  const here = $derived(!!page && desk.playsHere(page)), start = $derived(!!page && (!!item.play || listed.some((i) => i.play)));
  const others = $derived(page?.sections.filter((s) => s !== rows && s.items.length) ?? []);
  const band = $derived(Math.min(wide * 0.245, 620)), cover = $derived(pictured ? Math.min(tall * 0.76, wide * 0.42) : 0), list = $derived(wide - band - cover);
  const name = $derived(parts(item.title).main);

  // The player and the places stand in the band of songs, until the page moves on.
  const below = $derived(down > tall * 0.4);
  $effect(() => {
    if (app.route !== route || !wide) return;
    look.page = below ? DARK : c;
    look.spot = high || below ? null : { x: band, w: list };
  });

  let turned = $state<HTMLElement>();
  // The sign comes from the wall, and turns on its side on the way.
  $effect(() => {
    const el = turned;
    if (!el || !from || !landed || high) return;
    const r = el.getBoundingClientRect(), long = r.height, x = from.left + from.width / 2 - (r.left + r.width / 2), y = from.top + from.height / 2 - (r.top + r.height / 2);
    el.animate([{ transform: `translate(${x}px, ${y}px) scale(${from.width / long}) rotate(0deg)` }, { transform: 'rotate(-90deg)' }], { duration: 460, easing: 'cubic-bezier(0.2, 0.9, 0.1, 1)' });
  });
</script>

<div class={['record', { landed, high, bare: !pictured }]} style:--field={c.field} style:--ink={c.ink} style:--spot={c.spot} style:--on={c.on} style:--disc={c.spot} style:--band="{band}px" style:--cover="{cover}px" style:--high="{tall}px">
  <article aria-busy={!page}>
    {#if wide && tall}
      {#if high}<div class="top"><Sign text={name} seed={item.id} width={wide - 48} height={tall * 0.2} least={20} arrive /></div>
      {:else}<div class="band"></div><div class="turned" bind:this={turned} style:width="{tall - 56}px"><Sign text={name} seed={item.id} width={tall - 56} height={band - 56} least={22} arrive={!landed} /></div>{/if}
    {/if}
    <div class="middle">
      <div class="head">
        <h1 dir="auto">{item.title}</h1>{#if by || item.subtitle}<p class="by"><Links {item} /></p>{/if}
        <div class="acts">
          {#if start}<button class="go" onclick={() => desk.press(page!)}><Icon name={here ? 'pause' : 'play'} size={24} />{here ? 'Pause' : 'Play'}</button>{/if}
          {#if start && app.shuffles(item)}<button aria-label="Shuffle {item.title}" title="Shuffle" onclick={() => desk.start(page!, true)}><Icon name="shuffle" size={22} /></button>{/if}
          {#if page}<SaveButton {item} size={22} /><button aria-label="More for {item.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item })}><Icon name="more" size={22} /></button>{/if}
        </div>
      </div>
      <div class="songs scroll">
        {#if rows}<Songs items={listed} {by} playlist={app.editing} drag={app.editing ? desk.drag : null} />{/if}
        {#if page?.more}<button class="further" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
      </div>
    </div>
    {#if pictured}<div class="cover"><Artwork {item} size={1280} wide={!!page?.album?.video} />{#if item.motion && app.settings.movingCovers}{#key item.motion}<Moving list={item.motion} />{/key}{/if}</div>{/if}
    <div class="facts">{#if facts.length}<ul>{#each facts as f}<li>{f}</li>{/each}</ul>{/if}{#if page?.description}<p>{page.description}</p>{/if}<i></i></div>
  </article>
  {#if others.length}<div class="others">{#each others as s, n (n + s.title)}<Wall section={s} />{/each}</div>{/if}
</div>

<style>
  article { position: relative; display: grid; grid-template: var(--cover) minmax(0, 1fr) / var(--band) minmax(0, 1fr) var(--cover); grid-template-areas: 'band middle cover' 'band middle facts'; height: max(560px, var(--high)); overflow: hidden; color: var(--ink);
    --bar: var(--ink); --on-bar: var(--field); --accent: currentColor; --muted: currentColor; --soft: currentColor; --text: currentColor; --hover: color-mix(in srgb, currentColor 14%, transparent); --art-empty: color-mix(in srgb, currentColor 20%, transparent); }
  .band { grid-area: band; background: var(--ink); } .turned { position: absolute; left: calc(var(--band) / 2); top: 50%; margin-left: calc((var(--high) - 56px) / -2); transform: rotate(-90deg); color: var(--field); z-index: 2; translate: 0 -50%; }
  .middle { grid-area: middle; display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); min-height: 0; padding: 82px var(--edge) calc(var(--plate) + var(--edge) + 14px); background: var(--field); transition: background-color 200ms; }
  h1 { font-size: clamp(26px, 2.1cqw, 50px); font-weight: 850; line-height: 1.04; letter-spacing: -0.03em; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; padding-bottom: 0.08em; } .by { font-size: clamp(18px, 1.2cqw, 28px); }
  .acts { display: flex; align-items: center; gap: 2px; margin: 14px 0 20px; } .acts button, .acts :global(.save) { padding: 13px; border-radius: 0; } .acts button:hover { background: var(--hover); }
  .acts .go, .acts .go:hover { display: flex; align-items: center; gap: 10px; margin-right: 6px; padding: 13px 28px 13px 16px; font-size: 21px; font-weight: 820; line-height: 1.2; background: var(--spot); color: var(--on); clip-path: polygon(0 0, calc(100% - 15px) 0, 100% 15px, 100% 100%, 0 100%); } .go:hover :global(svg) { translate: 3px 0; }
  .songs { overflow: hidden auto; scrollbar-width: thin; scrollbar-color: currentColor transparent; margin-right: -14px; padding-right: 14px; } .further { padding: 14px 0; font-weight: 740; text-decoration: underline; text-underline-offset: 5px; }
  .cover { grid-area: cover; position: relative; background: #151517; overflow: hidden; align-self: start; width: 100%; aspect-ratio: 1; display: grid; align-items: center; } .cover > :global(.art) { grid-area: 1 / 1; }
  .facts { grid-area: facts; position: relative; min-height: 0; overflow: hidden; padding: 18px var(--edge) 52px 20px; background: var(--field); transition: background-color 200ms; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; font: 400 clamp(14.5px, 0.92cqw, 19px)/1.45 'Geist Mono', monospace; letter-spacing: -0.03em; }
  .facts ul { max-height: 100%; overflow: hidden; }
  .facts p { font: 440 clamp(15.5px, 0.98cqw, 21px)/1.42 'Source Serif 4 Variable', serif; letter-spacing: 0; max-height: 100%; overflow: auto; scrollbar-width: none; user-select: text; white-space: pre-line; } .facts i { position: absolute; inset: auto 0 0; height: 34px; background: repeating-linear-gradient(-55deg, currentColor 0 13px, transparent 13px 30px); }
  :global(.flat) .middle { padding: 70px 20px 12px; }
  .bare article { grid-template: minmax(0, 1fr) auto / var(--band) minmax(0, 1fr); grid-template-areas: 'band middle' 'band middle'; } .bare .facts { display: none; }
  .others { padding: 48px var(--edge) 0 calc(var(--side) + 20px); background: #09090a; position: relative; }
  /* The bands arrive from three sides and lock. */
  .landed .band, .landed .middle, .landed .cover, .landed .facts { animation: slide 420ms cubic-bezier(0.2, 0.9, 0.1, 1) backwards; } .landed .band { --fx: -100%; } .landed .middle { --fy: 100%; } .landed .cover { --fx: 100%; } .landed .facts { --fy: 130%; } @keyframes slide { from { transform: translate(var(--fx, 0), var(--fy, 0)); } }
  .high article { height: auto; min-height: var(--high); overflow: visible; background: var(--field); } .high .top { padding: 76px 24px 20px; min-height: 20cqh; } .high .middle { display: block; padding: 20px var(--edge) 40px; } .high .cover { width: min(72cqw, 42cqh); margin-left: auto; } .high .songs { overflow: visible; }
  .high article { display: grid; grid-template: auto auto auto auto / minmax(0, 1fr); grid-template-areas: 'top' 'cover' 'middle' 'facts'; } .high .others { padding-left: var(--edge); } .high .cover { justify-self: end; }
  :global(.still) .landed * { animation: none; }
</style>
