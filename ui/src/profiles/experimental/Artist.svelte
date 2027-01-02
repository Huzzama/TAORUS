<script lang="ts">
  import type { Item, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { isTrack } from '../../lib/format';
  import type { PageDesk } from '../../lib/pageview.svelte';
  import ArtistBackdrop from '../../kit/ArtistBackdrop.svelte';
  import Concerts from '../../kit/Concerts.svelte';
  import Icon from '../../kit/Icon.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import { DARK, lot } from './colour';
  import { dress, measure } from './dress.svelte';
  import { look } from './look.svelte';
  import { number } from './sign';
  import Sign from './Sign.svelte';
  import Songs from './Songs.svelte';
  import Wall from './Wall.svelte';
  // An artist: the photograph in one colour, and the name that crosses its outer edge. Nothing here can find a face,
  // so the name takes no more than a tenth of the picture. A moving picture keeps its own colours.
  let { item, page, desk, tall, wide }: { item: Item; page: Page | null; desk: PageDesk; tall: number; wide: number } = $props();
  const route = app.route, extras = $derived(desk.more.now), high = $derived(wide < tall * 1.05);
  $effect(() => measure(item, true));
  const own = $derived(dress(item)), c = $derived(own && own.name !== 'black' && own.name !== 'bone' ? own : lot(number(item.title)));
  const photo = $derived(desk.more.still);
  let plain = $state(false);
  const moves = $derived(!!extras?.motion && !app.settings.reduceMotion);
  const songs = $derived(page?.sections.find((s) => s.layout === 'list' && s.items.length > 0 && s.items.every(isTrack)));
  const here = $derived(!!page && desk.playsHere(page));
  $effect(() => { if (app.route === route) { look.page = { ...DARK, field: '#151517', ink: '#d9d9d7' }; look.spot = null; } });
  const box = $derived({ width: (high ? wide * 0.8 : wide * 0.34 + wide * 0.066) - 40, height: tall * (high ? 0.2 : 0.3) });
  let named = $state(0);
  const fits = $derived(high ? 3 : Math.max(0, Math.min(5, Math.floor((tall - 84 - named - (app.route === route && wide < 1100 ? 20 : 220) - 44) / 56))));
  const rest = $derived(page?.sections.filter((s) => s.items.length && (s !== songs || s.items.length > fits)) ?? []);
</script>

<div class={['hero', { high }]} style:--field={c.field} style:--ink={c.ink} style:--disc={c.field} style:height="{Math.max(560, tall)}px">
  <div class={['picture', { one: !plain && !moves }]} aria-hidden="true"><ArtistBackdrop more={desk.more} always whole /></div>
  {#if songs && fits}<div class="songs"><Songs items={songs.items.slice(0, fits)} by={item.title} /></div>{/if}
  <h1 class="hidden">{item.title}</h1>
  {#if wide}<div class="name" bind:clientHeight={named} style:width="{box.width + 32}px"><Sign text={item.title} seed={item.id} width={box.width} height={box.height} least={15} disc={false} outline={16} arrive /></div>{/if}
  <div class="acts">
    {#if page && (item.play || page.header?.play || songs)}<button class="go" onclick={() => desk.press(page)}><Icon name={here ? 'pause' : 'play'} size={24} />{here ? 'Pause' : 'Play'}</button>{/if}
    <SaveButton {item} size={22} /><button aria-label="More for {item.title}" aria-haspopup="menu" onclick={(e) => app.openMenu(e, { item })}><Icon name="more" size={22} /></button>
    {#if photo && !moves}<button onclick={() => (plain = !plain)}>{plain ? 'One colour' : 'Original picture'}</button>{/if}
  </div>
</div>
{#if page}<div class="after">
  {#each rest as s, n (n + s.title)}<Wall section={s} />{/each}
  <Concerts more={desk.more} />
  {#if page.description}<p class="text">{page.description}</p>{/if}
  {#if page.more}<button class="further" disabled={app.loadingMore} onclick={() => app.more()}>{app.loadingMore ? 'Loading' : 'Show more'}</button>{/if}
</div>{/if}

<style>
  .hero { position: relative; overflow: hidden; background: #151517; color: #d9d9d7; --bar: var(--field); --on-bar: var(--ink); --accent: currentColor; --muted: currentColor; --soft: currentColor; --text: currentColor; --hover: color-mix(in srgb, currentColor 16%, transparent); }
  .picture { position: absolute; inset: 0 0 0 34%; background: var(--field); overflow: hidden; } .picture { --photo-top: 18%; color: var(--ink); } .one :global(img) { filter: grayscale(1) contrast(1.12); mix-blend-mode: multiply; }
  .picture { animation: shutter 420ms cubic-bezier(0.2, 0.9, 0.1, 1); } @keyframes shutter { from { clip-path: inset(0 0 0 100%); } } :global(.still) .picture { animation: none; }
  .songs { position: absolute; left: var(--edge); top: 84px; width: calc(34% - var(--edge) * 1.7); } .songs :global(.n) { color: var(--field); } .songs :global(.now .n) { color: var(--on-bar); }
  .name { position: absolute; z-index: 2; left: calc(var(--edge) - 16px); bottom: calc(var(--plate) + var(--edge) + 8px); --edge-colour: #151517; }
  .acts { position: absolute; z-index: 3; right: var(--edge); bottom: var(--edge); display: flex; gap: 2px; } .acts button, .acts :global(.save) { display: flex; align-items: center; padding: 14px; border-radius: 0; background: #151517; font-weight: 640; } .acts button:hover { background: #333337; } .acts .go, .acts .go:hover { gap: 10px; padding-right: 26px; background: var(--field); color: var(--ink); font-size: 20px; font-weight: 820; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .after { padding: 54px var(--edge) 0 calc(var(--side) + 20px); --accent: currentColor; --muted: currentColor; --soft: currentColor; } .text { padding: 20px 0 80px; max-width: 46ch; font: 420 clamp(19px, 1.35cqw, 32px)/1.46 'Source Serif 4 Variable', serif; white-space: pre-line; user-select: text; } .further { padding: 0 0 60px; font-weight: 720; text-decoration: underline; text-underline-offset: 5px; }
  :global(.flat) .name { bottom: var(--edge); }
  .high .picture { inset: 72px 0 42%; } .high .songs { width: auto; right: var(--edge); top: 76%; } .high .name { bottom: 26%; } .high .acts { bottom: auto; top: calc(72px + var(--edge)); } .high + .after { padding-left: var(--edge); }
</style>
