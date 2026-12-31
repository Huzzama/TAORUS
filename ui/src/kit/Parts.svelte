<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { clock } from '../lib/format';
  import { partOf, VIRTUAL } from '../lib/virtual';
  import Bars from './Bars.svelte';
  // What is in the long video that plays, above the queue. A click jumps there.
  const v = $derived(app.virtual?.parts.length ? app.virtual : null);
  let list = $state<HTMLElement>();
  $effect(() => { void app.part?.id; const row = list?.querySelector<HTMLElement>('.now'); if (row && list) list.scrollTo({ top: row.offsetTop - list.clientHeight / 2 + row.clientHeight / 2 }); });
</script>

{#if v}
  <section aria-label="Tracklist">
    <div class="bar"><b>Tracklist</b><button onclick={() => app.go({ view: 'open', item: v.video })}>Open {VIRTUAL}</button></div>
    <ol bind:this={list}>
      {#each v.parts as i, n (i.id)}
        <li class={{ now: app.isNow(i) }}><button aria-label="Play {i.title}" aria-current={app.isNow(i) ? 'true' : undefined} onclick={() => app.play(i)}>
          <span class="n">{#if app.isNow(i) && app.playing}<Bars />{:else}{n + 1}{/if}</span><span class="names"><span class="clip title">{i.title}</span>{#if i.subtitle}<span class="clip sub">{i.subtitle}</span>{/if}</span><span class="sub">{clock(partOf(i)!.start)}</span>
        </button></li>
      {/each}
    </ol>
  </section>
{/if}

<style>
  section { margin-bottom: 14px; border-bottom: 1px solid var(--line, #ffffff1f); padding-bottom: 10px; }
  .bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 12px; font-size: 14px; }
  .bar button { color: var(--muted); font-weight: 600; padding: 6px 10px; margin-right: -10px; border-radius: 8px; } .bar button:hover { color: var(--text, #fff); background: var(--hover); }
  ol { position: relative; max-height: 44vh; overflow-y: auto; scrollbar-width: thin; }
  li button { display: grid; grid-template-columns: 26px minmax(0, 1fr) auto; align-items: center; gap: 12px; width: 100%; min-height: 44px; padding: 5px 12px; text-align: left; border-radius: var(--row-radius, 6px); }
  li button:hover { background: var(--hover); } .now button { background: var(--selected); } .now .title { color: var(--accent); }
  .names { display: grid; min-width: 0; } .title { font-weight: 600; } .sub, .n { color: var(--muted); font-size: 13px; font-variant-numeric: tabular-nums; }
</style>
