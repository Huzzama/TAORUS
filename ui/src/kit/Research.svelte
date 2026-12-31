<script lang="ts">
  // Texts for booklets, written from sources, with keys of the listener's own. A key goes from
  // the field straight to the system's vault. It is never shown again, and never kept in the page.
  import { app } from '../lib/app.svelte';
  import { asError, type KeyFor } from '../lib/backend';
  import { shelf } from '../media/shelf.svelte';
  import Toggle from './Toggle.svelte';
  // The same keys also find photographs, so their fields are there when either is on.
  let { on, photos, set }: { on: boolean; photos: boolean; set: (on: boolean) => void } = $props();
  const open = $derived(on || photos);

  const KEYS: { id: KeyFor; name: string; detail: string; page: string }[] = [
    { id: 'writer', name: 'Gemini key', detail: 'Needed. Google’s Gemini writes the texts and picks photographs. On its free plan Google may use what is sent to improve its products.', page: 'https://aistudio.google.com/apikey' },
    { id: 'search', name: 'Tavily key', detail: 'Finds interviews, articles and photographs on the web. Booklet texts can do without it and then only read MusicBrainz and Wikipedia.', page: 'https://app.tavily.com/home' },
  ];
  let has = $state<Record<KeyFor, boolean> | null>(null), typed = $state<Record<KeyFor, string>>({ writer: '', search: '' }), problem = $state('');
  const read = () => app.keys.ready().then((r) => { has = r; }, (e) => { problem = asError(e).message; });
  $effect(() => { if (open) void read(); });
  async function keep(id: KeyFor, key: string | null) {
    problem = '';
    typed[id] = '';
    try { await app.keys.set(id, key); } catch (e) { problem = asError(e).message; }
    await read();
    shelf.again();
    if (photos) shelf.reprint();
  }
</script>

<div class="card">
  <Toggle label="Write booklet texts from research" detail="Two facts about the album and a short text about the song, each checked against its source and shown with it. The services learn which music you look up. Nothing from your music accounts is sent." {on} onchange={set} />
  {#if open}
    {#each KEYS as k (k.id)}
      <div class="row"><span class="words"><span class="name">{k.name}</span><span class="detail">{k.detail}</span></span>
        <span class="key">
          {#if has?.[k.id]}<span>Kept in this computer’s vault</span><button onclick={() => keep(k.id, null)}>Remove</button>
          {:else}
            <button onclick={() => app.openPage(k.page)}>Get a key</button>
            <form onsubmit={(e) => { e.preventDefault(); if (typed[k.id].trim()) void keep(k.id, typed[k.id].trim()); }}>
              <input type="password" autocomplete="off" spellcheck="false" bind:value={typed[k.id]} aria-label={k.name} placeholder="Paste the key" /><button disabled={!typed[k.id].trim()}>Keep</button>
            </form>
          {/if}
        </span></div>
    {/each}
    {#if on && has && !has.writer}<p>Without a Gemini key, booklets show passages of Wikipedia word for word.</p>{/if}
  {/if}
  {#if problem}<p role="alert">{problem}</p>{/if}
</div>

<style>
  .card { margin-top: 12px; }
  .key, form { display: flex; gap: 8px; align-items: center; justify-content: flex-end; flex-wrap: wrap; font-size: 14px; }
  button { padding: 8px 12px; border-radius: 8px; background: var(--control, var(--t4, #2a2928)); font-weight: 600; }
  button:hover:not(:disabled) { background: var(--control-hover, var(--t5, #383634)); }
  button:disabled { opacity: 0.45; }
  input { width: 150px; font: inherit; color: inherit; background: var(--control, var(--t4, #2a2928)); border: 0; border-radius: 8px; padding: 9px 12px; }
  p { font-size: 14px; line-height: 1.5; padding: 0 0 14px; margin: 0; color: var(--soft, var(--t-soft, #aeaba6)); }
</style>
