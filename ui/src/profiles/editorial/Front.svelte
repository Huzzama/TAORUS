<script lang="ts">
  import type { Section } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { isTrack, kindName } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import { coverColours } from '../../media/shelf.svelte';
  import { issue, type Issue } from './colour';
  import { returns } from './flight';
  import { look, PLAIN } from './look.svelte';
  import Title from './Title.svelte';
  // The cover of the issue: the first three things the service puts on its page, each on its own colour.
  let { section, tall }: { section: Section; tall: number } = $props();
  const place = app.route, three = $derived(section.items.slice(0, 3)), lead = $derived(three[0]);
  let worn = $state.raw<Record<string, Issue>>({}), room = $state(0), side = $state(0), width = $state(0);
  const narrow = $derived(room > 0 && room < Math.max(760, tall * 1.05));
  $effect(() => {
    let stale = false;
    for (const i of three) if (i.artwork) coverColours(i.artwork).then((all) => { if (!stale) worn = { ...worn, [i.id]: issue(all) }; }, () => {});
    return () => { stale = true; };
  });
  $effect(() => { if (app.route === place) { look.now = worn[lead.id] ?? PLAIN; look.aside = narrow ? 0 : side; } });
  const paint = (id: string) => { const c = worn[id] ?? PLAIN; return `--field: ${c.field}; --words: ${c.words}; --soft: ${c.soft}`; };
</script>

<div class={['front', { narrow }]} data-field bind:clientWidth={room}>
  <div class="lead" role="group" style={paint(lead.id)} oncontextmenu={(e) => app.openMenu(e, { item: lead })}>
    <button class="hit" data-from={lead.id} aria-label="{isTrack(lead) ? 'Play' : 'Open'} {lead.title}" onclick={() => app.activate(lead)}></button>
    <div class="title" bind:clientWidth={width}>{#if width && tall}<Title text={lead.title} {width} height={tall * (narrow ? 0.24 : 0.31)} />{/if}</div>
    <div class="about">
      {#if section.title}<h2 dir="auto">{section.title}</h2>{/if}
      <p>{lead.subtitle || kindName(lead)}</p>
      {#if lead.play && !isTrack(lead)}<button class="go" aria-label="Play {lead.title}" onclick={() => app.play(lead)}><Icon name="play" size={28} />Play</button>{/if}
    </div>
    <div class="cover" data-cover {@attach returns(lead.id)}><Artwork item={lead} size={960} round={lead.kind === 'artist'} /></div>
  </div>
  <div class="stories" bind:clientWidth={side}>
    {#each three.slice(1) as i, n (i.id)}
      <div class="story" role="group" style="{paint(i.id)}; --n: {n}" oncontextmenu={(e) => app.openMenu(e, { item: i })}>
        <button class="hit" data-from={i.id} aria-label="{isTrack(i) ? 'Play' : 'Open'} {i.title}" onclick={() => app.activate(i)}></button>
        <span class="face" data-cover {@attach returns(i.id)}><Artwork item={i} size={480} round={i.kind === 'artist'} /></span>
        <span class="says"><span class="name two" dir="auto">{i.title}</span><span class="under clip">{i.subtitle || kindName(i)}</span></span>
      </div>
    {/each}
  </div>
</div>

<style>
  .front { display: grid; grid-template-columns: minmax(0, 1fr) clamp(280px, 27cqw, 720px); height: 100cqh; min-height: 560px; }
  .lead, .story { position: relative; background: var(--field); color: var(--words); transition: background-color 520ms, color 420ms; overflow: hidden; }
  .lead { display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) auto; column-gap: var(--edge); padding-left: var(--edge); }
  .hit { position: absolute; inset: 0; z-index: 1; } .hit:focus-visible { outline-offset: -6px; }
  .title { grid-column: 1 / 3; padding-top: calc(var(--head) + 1.5cqh); margin-right: var(--edge); min-width: 0; }
  .about { align-self: end; padding-bottom: clamp(22px, 4cqh, 56px); display: grid; gap: 8px; justify-items: start; min-width: 0; }
  h2 { font: 800 clamp(20px, 1.5cqw, 40px)/1.1 'Archivo Variable', sans-serif; font-stretch: var(--wide); letter-spacing: -0.03em; }
  .about p { font: 400 clamp(15px, 0.95cqw, 22px)/1.45 'Courier Prime', monospace; color: var(--soft); max-width: 34ch; }
  .go { position: relative; z-index: 2; display: flex; align-items: center; gap: 12px; margin-top: 10px; padding: 13px 26px 13px 18px; font-weight: 760; font-size: clamp(18px, 1.15cqw, 28px); background: var(--words); color: var(--field); transition: translate 260ms cubic-bezier(0.16, 1, 0.3, 1); } .go:hover { translate: 4px 0; }
  /* The cover stands on the foot of the page and touches the next colour. It is never cropped and nothing is written on it. */
  .cover { align-self: end; width: min(57cqh, 67cqh - 110px, 40cqw); }
  .stories { display: grid; grid-template-rows: 1fr 1fr; min-width: 0; }
  .story { display: grid; grid-template-rows: auto minmax(0, 1fr); animation: open 620ms calc(90ms + var(--n) * 90ms) cubic-bezier(0.16, 1, 0.3, 1) backwards; } @keyframes open { from { opacity: 0; transform: translateX(calc(var(--far) * 3)); } }
  .story .face { justify-self: end; width: min(29cqh, 19cqw); }
  .story:nth-child(2) { grid-template-rows: minmax(0, 1fr) auto; } .story:nth-child(2) .face { grid-row: 2; } .story:nth-child(2) .says { grid-row: 1; align-self: start; }
  .says { display: grid; align-self: end; padding: 16px 20px; min-width: 0; }
  .name { font: 620 clamp(24px, 2.15cqw, 58px)/1.1 'Bodoni Moda Variable', 'Source Serif 4 Variable', serif; letter-spacing: -0.02em; }
  .name.two { font-variation-settings: 'opsz' 14; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; padding-bottom: 0.1em; }
  .under { font: 400 clamp(14.5px, 0.8cqw, 19px)/1.5 'Courier Prime', monospace; color: var(--soft); }
  .face :global(img), .cover :global(img) { transition: scale 700ms cubic-bezier(0.16, 1, 0.3, 1); }
  .narrow { grid-template: minmax(0, 1fr) 30cqh / minmax(0, 1fr); } .narrow .stories { grid-template: 1fr / 1fr 1fr; } .narrow .story, .narrow .story:nth-child(2) { grid-template-rows: auto minmax(0, 1fr); } .narrow .story .face, .narrow .story:nth-child(2) .face { grid-row: 1; width: min(17cqh, 30cqw); } .narrow .story .says { grid-row: 2; align-self: end; padding: 8px 14px; } .narrow .cover { width: min(40cqh, 45cqh - 100px, 62cqw); } .narrow .lead { column-gap: 14px; }
</style>
