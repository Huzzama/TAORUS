<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { shelf } from './shelf.svelte';
  // Where words and pictures come from, what may be looked up, and what went wrong. The sources and
  // authors are owed to those who made them: a profile may show them its own way, but not leave them out.
  let { quiet = false }: { quiet?: boolean } = $props();
  const pose = $derived(shelf.pose);
</script>

<div class={['under', { quiet }]}>
{#if shelf.entry?.bare && !pose.extra}<p class="note">The cover did not load, so the sleeve carries the name.</p>{/if}
{#if shelf.reading || (pose.open && shelf.format === 'vinyl')}
  <div class="note">
    {#if app.settings.media.facts === null && !app.settings.media.research}
      <span>Look for the story of this music on MusicBrainz and Wikipedia? They learn which releases and songs you look up.</span>
      <button onclick={async () => { await app.save({ media: { facts: true } }); void shelf.tell(); }}>Look it up</button>
      <button onclick={() => app.save({ media: { facts: false } })}>No thanks</button>
    {:else}
      {#each shelf.sources.flatMap((s) => s.links ?? [{ title: s.url.includes('wikipedia') ? 'Read the whole article' : 'Open in MusicBrainz', url: s.url }]).filter((s, n, all) => all.findIndex((o) => o.url === s.url) === n).slice(0, 4) as s (s.url)}<button class="source" title={s.title} onclick={() => app.openPage(s.url)}>{s.title}</button>{/each}
      {#if shelf.story === 'looking'}<span role="status">Looking for the story of this music</span>
      {:else if shelf.story === 'none' && !shelf.sources.length}<span>Nothing certain was found about this music. {shelf.checked.facts} {shelf.checked.writer}</span>
      {:else if shelf.story === 'failed'}<span>{shelf.sources.length ? 'One source' : 'A source'} did not answer. {shelf.checked.facts} {shelf.checked.writer}</span><button onclick={() => shelf.tell()}>Try again</button>{/if}
    {/if}
  </div>
{/if}
{#if pose.extra && pose.paper === 'photos'}
  <div class="note">
    {#if app.settings.media.photos === null && !app.settings.media.scans && !app.settings.media.webPhotos}
      <span>Add photographs of the artist from Wikimedia Commons? They are free to reuse and name their author. Wikimedia learns which artist you look up.</span>
      <button onclick={async () => { await app.save({ media: { photos: true } }); void shelf.look(); }}>Add photographs</button>
      <button onclick={() => app.save({ media: { photos: false } })}>No thanks</button>
    {:else}
      {#each shelf.plates as p, k (k + p.url)}<button title={p.web?.title || undefined} onclick={() => app.openPage(p.page)}>{p.scan ? 'Source: Cover Art Archive' : p.web ? `Source: ${p.web.host}` : `Photograph by ${p.author}`}</button>{/each}
      {#if shelf.photos === 'looking'}<span role="status">Looking for photographs</span>
      {:else if shelf.photos === 'none'}<span>{shelf.checked.photos} These pages show the album's own artwork.</span>
      {:else if shelf.photos === 'failed'}<span>{shelf.checked.photos || 'A source did not answer.'}</span><button onclick={() => void shelf.look()}>Try again</button>
      {:else if shelf.checked.photos}<span>{shelf.checked.photos}</span>{/if}
      {#if app.settings.media.webPhotos === null && app.settings.media.research && shelf.photos !== 'looking'}
        <span>Also search the web for official and concert photographs, with your Gemini and Tavily keys?</span>
        <button onclick={async () => { await app.save({ media: { webPhotos: true } }); shelf.reprint(); }}>Search the web</button>
        <button onclick={() => app.save({ media: { webPhotos: false } })}>No thanks</button>
      {/if}
    {/if}
  </div>
{/if}
</div>

<style>
  /* Always there, so that the buttons do not jump when a line appears. */
  .under { min-height: 44px; }
  .note { transition: opacity 160ms ease-out; } .quiet .note { opacity: 0; pointer-events: none; }
  .note { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; max-width: 62ch; margin-top: 6px; font-size: 13px; line-height: 1.45; color: var(--tools, #c9c6c0); text-align: center; min-height: 20px; }
  .note button { padding: 9px; border-radius: 8px; font: inherit; font-weight: 600; border: 0; background: var(--tools-hover, #ffffff1f); color: var(--tools-on, #fff); }
  .source { max-width: 26ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
