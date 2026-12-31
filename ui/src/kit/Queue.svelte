<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { clock } from '../lib/format';
  import { Reorder } from '../lib/reorder.svelte';
  import Artwork from './Artwork.svelte';
  import Icon from './Icon.svelte';
  import Parts from './Parts.svelte';

  /** Artist in a column of its own, and a cross on every row. For profiles with a wide queue. */
  let { wide = false }: { wide?: boolean } = $props();
  const queue = $derived(app.can('queue'));
  const edits = $derived(app.offers('queueEdit'));
  const at = $derived(app.queue.index ?? -1);
  const after = $derived(Math.max(0, app.queue.items.length - at - 1));
  const drag = new Reorder((from, to) => app.moveInQueue(from, to));

  // Opens where the music is, not at the top of a long history.
  let list = $state<HTMLElement>();
  $effect(() => { list?.querySelector('.now')?.scrollIntoView({ block: 'center' }); });
</script>

<Parts />
{#if queue.status === 'unavailable'}
  <p class="quiet">{queue.reason}</p>
{:else if !app.queue.items.length}
  <p class="quiet">Nothing queued. Play something and its list appears here.</p>
{:else}
  <div class="bar">
    <span>{after} {after === 1 ? 'song' : 'songs'} after this</span>
    {#if edits}<button disabled={!after} onclick={app.clearQueue}>Clear upcoming</button>{/if}
  </div>
  <ol data-rows class={{ wide }} bind:this={list}>
    {#each app.queue.items as item, i (i + item.id)}
      <li data-row={i} class={[drag.mark(i), { now: i === at, held: drag.from === i }]} oncontextmenu={(e) => app.openMenu(e, { item, index: i, inQueue: true })}>
        <button class="hit" aria-current={i === at ? 'true' : undefined} aria-label="Play {item.title}" onclick={() => app.jump(i)}></button>
        <span class="art"><Artwork {item} size={120} /></span>
        <span class="text"><span class="clip title">{item.title}</span><span class="clip sub">{item.subtitle}</span></span>
        <span class="time sub">{clock(item.duration)}</span>
        <span class="tools">
          <button aria-label="More for {item.title}" onclick={(e) => app.openMenu(e, { item, index: i, inQueue: true })}><Icon name="more" size={20} /></button>
          {#if wide && edits && i !== at}<button aria-label="Remove {item.title} from the queue" onclick={() => app.dequeue(i)}><Icon name="close" size={20} /></button>{/if}
          {#if edits}
            <button class="grip" tabindex="-1" aria-hidden="true" onpointerdown={(e) => drag.start(e, i)} onpointermove={drag.move} onpointerup={drag.end} onpointercancel={drag.cancel}><Icon name="grip" size={20} /></button>
          {/if}
        </span>
      </li>
    {/each}
  </ol>
{/if}

<style>
  .quiet { color: var(--muted); padding: 16px 12px; line-height: 1.5; }
  .bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 12px 10px; color: var(--muted); font-size: 14px; }
  .bar button { font-weight: 620; color: var(--text, #fff); padding: 6px 10px; margin-right: -10px; border-radius: 8px; }
  .bar button:not(:disabled):hover, .tools button:hover { background: var(--hover); }
  .bar button:disabled { opacity: 0.4; }
  ol { padding-bottom: 32px; }
  li { position: relative; display: grid; grid-template-columns: 40px minmax(0, 1fr) auto auto; gap: 12px; align-items: center; padding: 8px 6px 8px 12px; border-radius: var(--row-radius, 0); }
  li:hover { background: var(--hover); }
  .now { background: var(--selected); }
  .now .title { color: var(--accent); }
  .held { opacity: 0.45; }
  .before { box-shadow: 0 -2px var(--accent); }
  .after { box-shadow: 0 2px var(--accent); }
  .hit { position: absolute; inset: 0; border-radius: inherit; }
  .art, .text, .time { pointer-events: none; }
  .text { display: grid; gap: 2px; }
  .title { font-weight: 600; }
  .sub { color: var(--muted); font-size: 13px; }
  .tools { position: relative; display: flex; color: var(--muted); }
  .tools button { padding: 8px 6px; border-radius: 8px; }
  .tools button:hover { color: var(--text, #fff); }
  .grip { cursor: grab; touch-action: none; }
  .grip:active { cursor: grabbing; }
  .wide li { grid-template-columns: 40px minmax(0, 1.5fr) minmax(0, 1fr) 52px 104px; gap: 16px; }
  .wide .text { display: contents; }
  .wide .title { font-weight: 650; }
  .wide .sub { font-size: 14px; }
  .wide .tools { justify-content: flex-end; }
  @media (max-width: 900px) { .wide li { grid-template-columns: 40px minmax(0, 1fr) auto; } .wide .text { display: grid; } .wide .time { display: none; } }
</style>
