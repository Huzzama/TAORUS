<script lang="ts">
  import type { Item, Section } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { detail, isTrack, kindName } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import { returns } from './flight';
  import Songs from './Songs.svelte';
  // The library as the register at the end of a book: names to run down, and the cover of the one that is pointed at.
  let { section: s, wide }: { section: Section; wide: number } = $props();
  const songs = $derived(s.items.every(isTrack)), shown = $derived(wide > 900);
  let at = $state(0), rest = 0;
  const item = $derived(s.items[at] ?? s.items[0]);
  /** The cover waits until the pointer rests, so running down a long list asks for few pictures. */
  function point(e: Event) {
    const row = (e.target as HTMLElement).closest<HTMLElement>('[data-row]');
    if (!row) return;
    clearTimeout(rest);
    rest = window.setTimeout(() => { at = Number(row.dataset.row); }, 90);
  }
  $effect(() => () => clearTimeout(rest));
  const under = (i: Item) => (i.kind === 'artist' ? kindName(i) : i.subtitle || detail(i) || kindName(i));
</script>

<div class={['register', { shown }]}>
  <div class="list" role="presentation" onpointerover={point} onfocusin={point}>
    {#if s.title}<h2 dir="auto">{s.title}</h2>{/if}
    {#if songs}<Songs items={s.items} />
    {:else}<ul>{#each s.items as i, k (k + i.id)}
      <li data-row={k} class={{ now: app.isNow(i), at: shown && i === item }} oncontextmenu={(e) => app.openMenu(e, { item: i })}>
        <button class="hit" data-from={i.id} aria-label="Open {i.title}" onclick={() => app.activate(i)}></button>
        <span class="face" data-cover {@attach returns(i.id)}><Artwork item={i} size={200} round={i.kind === 'artist'} /></span>
        <span class="name clip" dir="auto">{i.title}</span><span class="under clip">{under(i)}</span>
      </li>
    {/each}</ul>{/if}
  </div>
  {#if shown && item}<div class="plate" aria-hidden="true">{#key item.id}<div class="turn"><Artwork {item} size={960} round={item.kind === 'artist'} /><span class="big two" dir="auto">{item.title}</span><span class="under">{under(item)}</span></div>{/key}</div>{/if}
</div>

<style>
  .shown { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: clamp(28px, 4.4cqw, 120px); }
  h2 { font: 800 clamp(22px, 1.9cqw, 50px)/1.1 'Archivo Variable', sans-serif; font-stretch: var(--wide); letter-spacing: -0.03em; margin-bottom: 18px; }
  ul { border-top: 2px solid currentColor; }
  li { position: relative; display: grid; grid-template-columns: clamp(52px, 3.8cqw, 88px) minmax(0, 3fr) minmax(0, 2fr); align-items: center; gap: 18px; padding: 9px 0; border-bottom: 1px solid color-mix(in srgb, currentColor 24%, transparent); }
  .hit { position: absolute; inset: 0; z-index: 1; } .face { display: block; }
  li .name { font: 620 clamp(23px, 2.1cqw, 54px)/1.25 'Bodoni Moda Variable', 'Source Serif 4 Variable', serif; letter-spacing: -0.02em; transition: translate 260ms cubic-bezier(0.16, 1, 0.3, 1); }
  li .name.clip { font-variation-settings: 'opsz' 14; } .at .name { translate: 10px 0; } .now .name { font-weight: 800; }
  .under { font: 400 clamp(14.5px, 0.85cqw, 20px)/1.45 'Courier Prime', monospace; color: var(--soft); } li .under { text-align: right; }
  .plate { position: sticky; top: calc(var(--head) + 12px); align-self: start; max-width: calc(100cqh - var(--head) - 150px); width: 100%; justify-self: end; }
  .turn { display: grid; animation: turn 420ms cubic-bezier(0.16, 1, 0.3, 1); } @keyframes turn { from { opacity: 0; transform: translateY(var(--far)); } }
  .big { font: 620 clamp(26px, 2.5cqw, 64px)/1.12 'Bodoni Moda Variable', 'Source Serif 4 Variable', serif; letter-spacing: -0.02em; margin-top: 14px; }
  .big.two { font-variation-settings: 'opsz' 14; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
</style>
