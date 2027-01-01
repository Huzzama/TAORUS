<script lang="ts">
  import type { Item, Page } from '../../../../shared';
  import { albumView, formOf } from '../../lib/album';
  import { app } from '../../lib/app.svelte';
  import { once } from '../../lib/facts';
  import { lead, legal } from '../../lib/pages';
  import type { PageDesk } from '../../lib/pageview.svelte';
  import { coverColours } from '../../media/shelf.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Moving from '../../kit/Moving.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import Globe from './Globe.svelte';
  import { issue } from './colour';
  import { dock as scaled, look } from './look.svelte';
  import Mix from './Mix.svelte';
  import Shelf from './Shelf.svelte';
  import Songs from './Songs.svelte';
  import { PIECE } from './stage/objects';
  // A record is a spine. Each song is one piece of it, and its thorn is as long as the song. It goes past while
  // the songs are scrolled. The cover gives the page its colour.
  let { item, page, desk, wide, tall }: { item: Item; page: Page | null; desk: PageDesk; wide: number; tall: number } = $props();

  const view = $derived(page && albumView(page)), rows = $derived(page ? lead(page) : null), listed = $derived(rows?.items ?? []);
  const by = $derived(item.artists.map((a) => a.name).join(', ') || null);
  const facts = $derived.by(() => {
    if (!page) return [];
    if (view) return once([[view.form, ...view.about].join(', '), view.size, view.released, item.quality ? (/\d|\s/.test(item.quality) ? item.quality : `Quality: ${item.quality}`) : '', ...(tall < 860 ? [] : view.rights)]);
    return once([formOf(page, item), ...page.facts.filter((f) => !legal(f))]);
  });
  const place = app.route;
  $effect(() => {
    let stale = false;
    if (item.artwork) coverColours(item.artwork).then((c) => { if (!stale && app.route === place) look.page = issue(c); }, () => {});
    return () => { stale = true; };
  });

  /** In a tall, narrow or low window the songs stand under the title instead of beside it. */
  const under = $derived(wide < 1100 || wide < tall * 1.02 || tall < 690);
  const row = $derived(Math.round(Math.max(52, Math.min(74, under ? 58 : tall * 0.067)))), scale = $derived(row / (PIECE * 100));
  /** From the middle of the spine to where the words begin. */
  const gap = $derived(262 * scale);
  /** How large the player is, as in the shell. */
  const dock = $derived(scaled(wide));
  let songs = $state<HTMLElement>(), left = $state(0);
  const long = $derived.by(() => { const d = listed.map((i) => i.duration ?? 0), most = Math.max(...d, 1), least = Math.min(...d.filter(Boolean), most); return d.map((x) => (x && most > least ? (x - least) / (most - least) : 0.4)); });
  const now = $derived(listed.findIndex((i) => app.isNow(i)));
  $effect(() => {
    const el = songs;
    if (app.route !== place) return;
    look.metal = el && listed.length ? { spine: { name: 'spine', at: () => { const r = el.getBoundingClientRect(); return r.bottom < -900 || !r.width || (under && r.top > tall - 250 * dock) ? null : { x: r.left - gap, y: r.top + row / 2, scale, songs: long, now, begins: under, floor: under ? tall - 205 * dock : undefined }; } } } : {};
  });
  const here = $derived(!!page && desk.playsHere(page)), start = $derived(!!page && (!!item.play || listed.some((i) => i.play)));
</script>

<Globe />
<article class={{ under }} aria-busy={!page} style:--row="{row}px" style:--gap="{gap}px">
  <div class="left" bind:clientWidth={left}>
    {#if left && tall}<Mix text={item.title} width={left} height={under ? tall * 0.26 : Math.max(120, tall - 360 - 240 * dock)} />{/if}
    <div class="about">
      {#if item.artwork || app.collages(item)}<div class="cover"><Artwork {item} size={900} wide={!!page?.album?.video} />{#if item.motion && app.settings.movingCovers}{#key item.motion}<Moving list={item.motion} />{/key}{/if}</div>{/if}
      <div class="words">
        {#if by || item.subtitle}<p class="by"><Links {item} /></p>{/if}
        {#if facts.length}<ul>{#each facts as f}<li>( {f} )</li>{/each}</ul>{/if}
        <div class="acts">
          {#if start}<button class="go" onclick={() => desk.press(page!)}><Icon name={here ? 'pause' : 'play'} size={24} />{here ? 'Pause' : 'Play'}</button>{/if}
          {#if start && app.shuffles(item)}<button aria-label="Shuffle {item.title}" title="Shuffle" onclick={() => desk.start(page!, true)}><Icon name="shuffle" size={23} /></button>{/if}
          {#if page}<SaveButton {item} size={23} /><button aria-label="More for {item.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item })}><Icon name="more" size={23} /></button>{/if}
        </div>
      </div>
    </div>
  </div>
  <div class="songs">
    <div bind:this={songs}>{#if rows}<Songs items={listed} {by} playlist={app.editing} drag={app.editing ? desk.drag : null} tall={row} />{/if}</div>
    {#if page?.more}<button class="more" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
  </div>
</article>
{#if page}
  {const others = $derived(page.sections.filter((s) => s !== rows && s.items.length))}
  <div class="others">
    {#if page.description}<p>{page.description}</p>{/if}
    {#each others as s, n (n + s.title)}<Shelf section={s} />{/each}
  </div>
{/if}

<style>
  article { display: grid; grid-template-columns: minmax(0, 42cqw) minmax(0, 1fr); min-height: 100cqh; padding: 0 var(--edge); }
  .left { position: sticky; top: 0; align-self: start; height: 100cqh; display: grid; grid-template-rows: auto auto 1fr; gap: 26px; align-content: start; padding-top: var(--head); }
  .songs { padding: max(64px, 7cqh) 0 calc(var(--row) * 3); margin-left: calc(var(--gap) * 1.95); min-height: 60cqh; }
  .about { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 22px; align-items: start; }
  .cover { position: relative; width: clamp(130px, min(24cqh, 17cqw), 300px); animation: arrive 480ms cubic-bezier(0.22, 0.8, 0.2, 1); } @keyframes arrive { from { opacity: 0; transform: translateY(var(--far)) scale(calc(1 - var(--far-n) * 0.06)); } }
  .words { display: grid; gap: 12px; justify-items: start; min-width: 0; }
  .by { font: 400 clamp(16px, 1.15cqw, 24px)/1.3 Michroma, sans-serif; letter-spacing: -0.05em; padding: 9px 24px 10px 18px; background: var(--accent); color: var(--on-accent); clip-path: polygon(0 0, 100% 0, calc(100% - 13px) 100%, 0 100%); }
  ul { font: 500 clamp(13px, 0.74cqw, 15.5px)/1.6 'Martian Mono Variable', monospace; letter-spacing: -0.05em; overflow-wrap: anywhere; max-width: 100%; }
  .acts { display: flex; align-items: center; gap: 4px; } .acts button { padding: 9px; } .acts button:hover { background: var(--hover); }
  .acts .go, .acts .go:hover { display: flex; align-items: center; gap: 9px; padding: 10px 26px 10px 18px; font-weight: 820; font-size: 20px; background: var(--words); color: var(--ground); clip-path: polygon(0 0, 100% 0, calc(100% - 13px) 100%, 0 100%); }
  .more { margin: 18px 0 0 14px; padding: 10px 24px; font-weight: 800; background: var(--accent); color: var(--on-accent); }
  .others { display: grid; grid-template-columns: minmax(0, 1fr); gap: 56px; padding: 40px var(--edge) calc(300px * var(--dock)); } .others p { max-width: 64ch; font-size: 18px; line-height: 1.5; white-space: pre-line; user-select: text; }
  .under { grid-template-columns: minmax(0, 1fr); } .under .left { position: relative; height: auto; } .under .songs { margin-left: calc(var(--gap) * 1.45); padding-top: 90px; }
</style>
