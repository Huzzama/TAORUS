<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { VIRTUAL } from '../lib/virtual';
  // The album of what plays, leading to its page. Music on no album says so by saying nothing, and a long
  // video names the part that is on and leads to its virtual album. The same in every interface.
  let { sep = '' }: { sep?: string } = $props();
  const i = $derived(app.current);
</script>

<!-- A line that is too long ends in dots, which a real button would not allow. -->
{#snippet link(title: string, text: string, run: () => void)}<span class="link" role="link" tabindex="0" {title} onclick={run} onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); run(); } }}>{text}</span>{/snippet}

{#if i?.album}{sep}{#if i.album.id}{@render link('Go to album', i.album.name, () => app.openLink(i.album!, 'album'))}{:else}{i.album.name}{/if}
{:else if i && app.opens(i)}{sep}{@render link(`Go to ${VIRTUAL}`, app.part ? [app.part.subtitle, app.part.title].filter(Boolean).join(' \u2013 ') : VIRTUAL, () => app.go({ view: 'open', item: i }))}{/if}

<style>
  .link { cursor: pointer; pointer-events: auto; }
  .link:hover { text-decoration: underline; text-underline-offset: 2px; }
</style>
