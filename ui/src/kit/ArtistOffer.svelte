<script lang="ts">
  import { app } from '../lib/app.svelte';
  // Artist pictures come from a source that the listener has to allow first. An
  // interface that is made around them says so where they would be, until answered.
  const KEY = 'taorus.artists.offer';
  let gone = $state(localStorage.getItem(KEY) === 'no');
  function no() { gone = true; try { localStorage.setItem(KEY, 'no'); } catch { /* Asked again next time. */ } }
</script>

{#if !app.settings.artistPages && !gone}
  <aside aria-label="Artist pictures">
    <p><b>Artist pictures, videos and concerts from Apple Music are off.</b> TAORUS can read an artist's public page when you open it, without an account. Apple does not offer this to other programs, so it may stop working. Apple, and MusicBrainz or Wikidata, learn which artist it is.</p>
    <div><button class="yes" onclick={() => app.save({ artistPages: true })}>Turn on</button><button onclick={no}>Not now</button></div>
  </aside>
{/if}

<style>
  aside { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; margin: 20px var(--gutter) 0; padding: 14px 18px; border-radius: 12px; background: var(--selected); font-size: 13.5px; line-height: 1.5; }
  p { flex: 1 1 340px; color: var(--muted); } b { color: var(--text); }
  div { display: flex; gap: 8px; } button { padding: 7px 14px; border-radius: 99px; font-weight: 620; } button:hover { background: var(--hover); }
  .yes, .yes:hover { background: var(--action); color: var(--on-action); }
</style>
