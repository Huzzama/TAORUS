<script lang="ts">
  import { untrack } from 'svelte';
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { albumView, formOf } from '../../lib/album';
  import { lead, legal } from '../../lib/pages';
  import type { PageDesk } from '../../lib/pageview.svelte';
  import { coverColours } from '../../media/shelf.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Moving from '../../kit/Moving.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import { issue, type Issue } from './colour';
  import { once } from '../../lib/facts';
  import { arrive, fly, still, type Place } from './flight';
  import Index from './Index.svelte';
  import { look, PLAIN } from './look.svelte';
  import Songs from './Songs.svelte';
  import Title from './Title.svelte';
  // A record as an issue: its name is the picture, its cover is whole, and its colour fills the page.
  // `page` is null until the service has answered. What was pressed is known before, so it already stands.
  let { item, page, desk, tall }: { item: Item; page: Page | null; desk: PageDesk; tall: number } = $props();

  const view = $derived(page && albumView(page)), rows = $derived(page ? lead(page) : null);
  const by = $derived(item.artists.map((a) => a.name).join(', ') || null);
  const listed = $derived(rows?.items ?? []);
  const wide = $derived(!!page?.album?.video);
  /** Each fact is something the service said. */
  const facts = $derived.by(() => {
    if (!page) return [];
    if (view) return once([[view.form, ...view.about].join(', '), view.size, view.released, item.quality ? (/\d|\s/.test(item.quality) ? item.quality : `Quality: ${item.quality}`) : '', ...view.rights]);
    return once([formOf(page, item), ...page.facts.filter((f) => !legal(f))]);
  });

  /** An empty square says nothing, so without a cover the title takes the whole width. */
  const pictured = $derived(!!item.artwork || app.collages(item));

  /** The page this record stands on. While the next one arrives it is still seen, but it must not colour the frame. */
  const place = app.route;
  let colours = $state.raw<Issue | null>(null), from: Place | null = null;
  let whole = $state<HTMLElement>(), cover = $state<HTMLElement>(), layer = $state<HTMLElement>(), left = $state(0), width = $state(0), column = $state(0);

  // The cover comes from where it was pressed.
  $effect(() => {
    const el = cover;
    if (!el) return;
    from = untrack(() => arrive(item.id));
    if (from) fly(el, from);
  });
  $effect(() => {
    const url = item.artwork;
    let stale = false;
    const wear = (c: Issue) => {
      if (stale || app.route !== place) return;
      const first = !untrack(() => colours);
      colours = c; look.now = c;
      if (first) untrack(spread);
    };
    if (!url) wear(PLAIN);
    else coverColours(url).then((c) => wear(issue(c)), () => wear(colours ?? PLAIN));
    return () => { stale = true; };
  });
  // The colour opens outward from the cover until it is the page.
  function spread() {
    if (!layer || !whole || !cover || still()) return;
    const w = whole.getBoundingClientRect(), c = cover.getBoundingClientRect();
    const inset = `inset(${Math.max(0, c.top - w.top)}px ${Math.max(0, w.right - c.right)}px ${Math.max(0, w.bottom - c.bottom)}px ${Math.max(0, c.left - w.left)}px)`;
    layer.animate([{ clipPath: inset }, { clipPath: 'inset(0)' }], { duration: 640, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  }
  $effect(() => { look.aside = stands || !pictured ? 0 : width; });

  /** In a tall or narrow window the cover stands under the title instead of beside it. */
  let room = $state(0);
  const stands = $derived(room > 0 && (room < 820 || room < tall * 1.05));
  const here = $derived(!!page && desk.playsHere(page));
  const start = $derived(!!page && (!!item.play || listed.some((i) => i.play)));
</script>

<div class={['whole', { stands, bare: !pictured, set: !!colours }]} bind:this={whole} bind:clientWidth={room} style:--field={colours?.field ?? PLAIN.field} style:--words={colours?.words ?? PLAIN.words} style:--soft={colours?.soft ?? PLAIN.soft}>
  <article data-field aria-busy={!page}>
    <div class="layer" bind:this={layer}></div>
    <div class="title" bind:clientWidth={left}>
      {#if left && tall}<Title text={item.title} width={left} height={stands ? Math.min(tall * 0.3, left * 0.62) : tall * 0.47} />{/if}
    </div>
    {#if pictured}<div class="cover" bind:this={cover} bind:clientWidth={width}>
      <Artwork {item} size={1280} {wide} />
      {#if item.motion && app.settings.movingCovers}{#key item.motion}<Moving list={item.motion} />{/key}{/if}
    </div>{/if}
    <div class="facts">
      {#if by || item.subtitle}<p class="by"><Links {item} /></p>{/if}
      <div class="acts">
        {#if start}<button class="go" onclick={() => desk.press(page!)}><Icon name={here ? 'pause' : 'play'} size={26} />{here ? 'Pause' : 'Play'}</button>{/if}
        {#if start && app.shuffles(item)}<button aria-label="Shuffle {item.title}" title="Shuffle" onclick={() => desk.start(page!, true)}><Icon name="shuffle" size={24} /></button>{/if}
        {#if page}<SaveButton {item} size={24} /><button aria-label="More for {item.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item })}><Icon name="more" size={24} /></button>{/if}
      </div>
      {#if facts.length}<ul>{#each facts as f}<li>{f}</li>{/each}</ul>{/if}
      {#if page?.description}<details><summary><span>{page.description}</span></summary></details>{/if}
    </div>
    <div class="songs" bind:clientWidth={column}>
      {#if rows}<Songs items={listed} {by} playlist={app.editing} drag={app.editing ? desk.drag : null} double={!app.editing && listed.length > 7 && listed.length <= 30 && column > 860} />{/if}
      {#if page?.more}<button class="more" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
    </div>
  </article>
  {#if page}
    {const others = $derived(page.sections.filter((s) => s !== rows && s.items.length))}
    {#if others.length}<div class="others">{#each others as s, n (n + s.title)}<Index section={s} {n} />{/each}</div>{/if}
  {/if}
</div>

<style>
  .whole { --accent: currentColor; --muted: var(--soft); --hover: color-mix(in srgb, currentColor 9%, transparent); min-height: 100%; background: var(--paper); }
  article { position: relative; display: grid; grid-template: auto auto 1fr / minmax(200px, 19cqw) minmax(0, 1fr) min(43cqw, 88cqh); grid-template-areas: 'title title cover' 'facts songs cover' 'facts songs cover'; column-gap: clamp(28px, 3cqw, 80px); min-height: 100cqh; padding: 0 0 72px var(--edge); color: var(--words); transition: color 420ms; }
  .layer { position: absolute; inset: 0; background: var(--field); }
  .title { grid-area: title; position: relative; padding-top: var(--head); margin-bottom: clamp(28px, 5cqh, 72px); min-width: 0; min-height: 22cqh; }
  /* It stays beside a long list. The cover is never cropped and nothing is written on it. */
  .cover { grid-area: cover; position: sticky; top: 0; align-self: start; z-index: 1; margin-left: calc(var(--edge) * -0.2); }
  .facts { grid-area: facts; position: relative; display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 22px; min-width: 0; }
  .by { font: 760 clamp(19px, 1.25cqw, 32px)/1.1 'Archivo Variable', sans-serif; font-stretch: var(--wide); letter-spacing: -0.02em; }
  .acts { display: flex; align-items: center; gap: 2px; margin-left: -8px; }
  .acts button, .acts :global(.save) { padding: 9px; border-radius: 0; } .acts button:hover { background: var(--hover); }
  .acts .go { display: flex; align-items: center; gap: 10px; padding: 9px 10px 9px 6px; font-weight: 700; font-size: clamp(18px, 1cqw, 25px); }
  .facts ul { font: 400 clamp(15px, 0.78cqw, 19px)/1.5 'Courier Prime', monospace; color: var(--soft); overflow-wrap: anywhere; }
  details { font: 400 clamp(15.5px, 0.8cqw, 20px)/1.5 'Source Serif 4 Variable', serif; user-select: text; overflow-wrap: anywhere; }
  summary { list-style: none; cursor: pointer; } summary::-webkit-details-marker { display: none; }
  summary span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 5; line-clamp: 5; overflow: hidden; white-space: pre-line; } [open] span { -webkit-line-clamp: none; line-clamp: none; }
  .songs { grid-area: songs; position: relative; min-width: 0; min-height: 30cqh; }
  .more { margin-top: 20px; font-weight: 700; padding: 10px 0; }
  .others { --words: var(--ink); --soft: #55524d; color: var(--ink); }
  .bare article, .bare.stands article { grid-template: auto 1fr / minmax(200px, 19cqw) minmax(0, 1fr); grid-template-areas: 'title title' 'facts songs'; padding-right: var(--edge); }
  .facts, .songs { animation: come 460ms 80ms cubic-bezier(0.16, 1, 0.3, 1) backwards; } @keyframes come { from { opacity: 0; transform: translateY(var(--far)); } }
  .facts ul, details { animation: come 320ms backwards; }
  .stands article { grid-template: auto auto auto / minmax(0, 1fr) auto; grid-template-areas: 'title title' 'facts cover' 'songs songs'; align-content: start; }
  .stands .title { margin: 0 var(--edge) 28px 0; min-height: 0; }
  /* In a tall window the cover leaves the page on the right, with the facts beside it. */
  .stands .cover { position: relative; width: min(60cqw, 40cqh); margin: 0; }
  .stands .songs { margin: 32px var(--edge) 0 0; }
  @container (max-width: 620px) { .stands article { grid-template: auto auto auto auto / minmax(0, 1fr); grid-template-areas: 'title' 'cover' 'facts' 'songs'; } .stands .cover { width: min(86cqw, 46cqh); justify-self: end; margin-bottom: 24px; } }
</style>
