<script lang="ts">
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { isTrack } from '../../lib/format';
  import type { PageDesk } from '../../lib/pageview.svelte';
  import { coverColours } from '../../media/shelf.svelte';
  import ArtistBackdrop from '../../kit/ArtistBackdrop.svelte';
  import ArtistName from '../../kit/ArtistName.svelte';
  import Concerts from '../../kit/Concerts.svelte';
  import Icon from '../../kit/Icon.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import { issue, type Issue } from './colour';
  import Index from './Index.svelte';
  import { look } from './look.svelte';
  import Songs from './Songs.svelte';
  import Title from './Title.svelte';
  // The feature of the issue: a photograph over most of the page, the moving one where there is one, and the name
  // as large as the page, at the foot of it. The colour of the page comes out of the photograph.
  let { item, page, desk, wide, tall }: { item: Item; page: Page | null; desk: PageDesk; wide: number; tall: number } = $props();
  const place = app.route, extras = $derived(desk.more.now), narrow = $derived(wide < Math.max(820, tall * 1.05));
  const pictured = $derived(!!desk.more.still || !!extras?.motion);
  let c = $state.raw<Issue>({ field: '#26231f', words: '#f3f0ea', soft: '#c3beb4' });
  $effect(() => {
    const url = item.artwork;
    let stale = false;
    if (url) coverColours(url).then((all) => { if (!stale) c = issue(all); }, () => {});
    return () => { stale = true; };
  });
  $effect(() => { if (app.route === place) { look.now = c; look.aside = 0; } });
  const songs = $derived(page?.sections.find((s) => s.layout === 'list' && s.items.length > 0 && s.items.every(isTrack)));
  const here = $derived(!!page && desk.playsHere(page));
  /** The name is as high as it likes, and the songs above it take what is left. */
  let name = $state(0);
  const room = $derived(Math.min(5, Math.floor((Math.max(560, tall) - name - 120) / 51))), fits = $derived(narrow || room < 3 ? 0 : room);
  const rest = $derived(page?.sections.filter((s) => s.items.length && (s !== songs || s.items.length > fits)) ?? []);
</script>

<div class={['hero', { narrow, bare: !pictured }]} data-field style:--field={c.field} style:--words={c.words} style:--soft={c.soft}>
  {#if pictured}<div class="picture" aria-hidden="true"><ArtistBackdrop more={desk.more} always whole /><i></i></div>{/if}
  {#if songs && fits}<div class="songs"><Songs items={songs.items.slice(0, fits)} by={item.title} /></div>{/if}
  <div class="foot" bind:clientHeight={name}>
    <div class="acts">
      {#if page && (item.play || page.header?.play || songs)}<button class="go" onclick={() => desk.press(page)}><Icon name={here ? 'pause' : 'play'} size={28} />{here ? 'Pause' : 'Play'}</button>{/if}
      <SaveButton {item} size={24} /><button aria-label="More for {item.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item })}><Icon name="more" size={24} /></button>
      {#if page?.facts.length}<span class="facts">{page.facts.slice(0, 2).join(', ')}</span>{/if}
    </div>
    {#if wide && tall}<ArtistName {extras}><Title voice="artist" text={item.title} width={wide * 0.95} height={tall * (narrow ? 0.3 : 0.44)} max={640} /></ArtistName>{/if}
  </div>
</div>
{#if page}
  {#each rest as s, n (n + s.title)}<Index section={s === songs && fits ? { ...s, items: s.items.slice(fits) } : s} {n} from={s === songs ? fits : 0} />{/each}
  <div class="end"><Concerts more={desk.more} />
    {#if page.description}<p>{page.description}</p>{/if}
    {#if page.more}<button class="more" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
  </div>
{/if}

<style>
  .hero { position: relative; height: 100cqh; min-height: 560px; overflow: hidden; background: var(--field); color: var(--words); transition: background-color 520ms, color 420ms; --accent: currentColor; --muted: var(--soft); --text: currentColor; --hover: color-mix(in srgb, currentColor 12%, transparent); }
  .picture, .picture i { position: absolute; inset: 0 0 0 34%; } .picture i { left: 0; } .narrow .picture { left: 0; bottom: 22%; }
  .picture { animation: uncover 760ms cubic-bezier(0.16, 1, 0.3, 1); } @keyframes uncover { from { clip-path: inset(0 0 0 100%); } } :global(.still) .picture { animation: none; }
  .picture { --photo-top: 22%; }
  /* The photograph may be bright anywhere. The name stands where it has turned into the colour of the page. */
  .picture i { background: linear-gradient(0deg, var(--field) 2%, color-mix(in srgb, var(--field) 78%, transparent) 22%, transparent 52%); }
  /* In a smaller window the places stand on the photograph as well. */
  @container (max-width: 1180px) { .picture i { background: linear-gradient(180deg, color-mix(in srgb, var(--field) 88%, transparent) 0, transparent 17%), linear-gradient(0deg, var(--field) 2%, color-mix(in srgb, var(--field) 78%, transparent) 22%, transparent 52%); } }
  .songs { position: absolute; left: var(--edge); top: calc(var(--head) + 14px); width: calc(34% - var(--edge) * 1.8); }
  .foot { position: absolute; inset: auto var(--edge) 0; padding-bottom: clamp(14px, 2.6cqh, 40px); --logo-width: 60cqw; --logo-height: 36cqh; }
  .acts { display: flex; align-items: center; gap: 4px; margin-bottom: 14px; } .acts button { padding: 10px; } .acts button:hover { background: var(--hover); }
  .acts .go, .acts .go:hover { display: flex; align-items: center; gap: 12px; margin-right: 8px; padding: 13px 26px 13px 18px; font-weight: 760; font-size: clamp(18px, 1.15cqw, 28px); background: var(--words); color: var(--field); }
  /* They may stand on any part of the photograph, so they bring their own ground. */
  .picture ~ .foot .acts button:not(.go), .picture ~ .foot .acts :global(.save), .picture ~ .foot .facts { background: var(--field); } .picture ~ .foot .facts { padding: 4px 10px; }
  .facts { margin-left: 14px; font: 400 clamp(15px, 0.9cqw, 20px)/1.4 'Courier Prime', monospace; }
  .end { display: grid; gap: 56px; padding: clamp(48px, 8cqh, 110px) var(--edge); } .end:not(:has(> *)) { display: none; }
  .end p { font: 400 clamp(19px, 1.35cqw, 32px)/1.5 'Source Serif 4 Variable', serif; max-width: 46ch; white-space: pre-line; user-select: text; } .more { justify-self: start; font-weight: 700; padding: 10px 0; }
</style>
