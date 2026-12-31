<script lang="ts">
  import { app } from '../lib/app.svelte';
  import type { ArtistExtras } from '../lib/artist.svelte';
  import { when } from '../media/artist';
  import Icon from './Icon.svelte';
  // Coming concerts of the artist that is open, with where they come from. Tickets
  // are on the page behind each date. TAORUS sells and links none itself.
  let { more }: { more: ArtistExtras } = $props();
  const FIRST = 6;
  let all = $state(false);
  const list = $derived(all ? more.concerts : more.concerts.slice(0, FIRST));
</script>

{#if more.dates !== 'off'}
  <section id="concerts" aria-label="Upcoming concerts" aria-busy={more.dates === 'looking'}>
    {#if more.dates === 'looking'}
      <h2>Upcoming concerts</h2>
      <p class="soft wait" role="status"><span class="dot" aria-hidden="true"></span>Loading concert dates</p>
    {:else if more.dates === 'failed'}
      <h2>Upcoming concerts</h2>
      <p class="soft" role="status">Unable to load the concert dates. <button class="link" onclick={() => more.retry()}>Try again</button></p>
    {:else if more.dates === 'unknown'}
      <h2>Upcoming concerts</h2>
      <p class="soft">This artist could not be matched for certain, so no dates are shown.</p>
    {:else if more.now}
      <h2>Upcoming concerts</h2>
      {#if list.length}
        <ul>
          {#each list as c, k (k + c.id)}
            {const w = $derived(when(c))}
            <li title="{c.place}, {w.line}"><button onclick={() => app.openPage(c.url)} aria-label="{c.city}, {c.place}, {w.line}. Opens in your browser">
              <span class="date"><b>{w.day}</b><span>{w.month}</span></span>
              <span class="words"><span class="clip city">{c.city}</span><span class="clip soft">{[w.brief, c.place].filter(Boolean).join(' \u00b7 ')}</span></span>
              <Icon name="outside" size={17} /></button></li>
          {/each}
        </ul>
        {#if more.concerts.length > FIRST}<button class="rest" onclick={() => (all = !all)}>{all ? 'Show fewer' : `Show all ${more.concerts.length} dates`}</button>{/if}
      {/if}
      <p class="soft">{[list.length ? 'Times are local to each concert.' : 'No upcoming dates listed.', more.now.photo || more.now.logo ? 'Artist pictures and dates from' : 'From'].join(' ')} <button class="link" onclick={() => app.openPage(more.now!.page)}>Apple Music</button></p>
    {/if}
  </section>
{/if}

<style>
  section { margin-top: 44px; }
  h2 { font-size: var(--section-size, 20px); font-weight: 750; letter-spacing: -0.02em; margin-bottom: 14px; }
  ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap: 8px 20px; }
  li button { display: flex; align-items: center; gap: 14px; width: 100%; padding: 8px 10px; margin-left: -10px; border-radius: var(--row-radius, 6px); }
  li button:hover { background: var(--hover); }
  li :global(svg) { flex: none; color: var(--muted); }
  .date { flex: none; display: grid; justify-items: center; align-content: center; width: 50px; height: 52px; border-radius: var(--art-radius, 6px); background: var(--selected); font-size: 12px; line-height: 1.2; } .date b { font-size: 19px; font-weight: 750; }
  .words { flex: 1; min-width: 0; display: grid; gap: 2px; } .city { font-weight: 650; }
  .soft { color: var(--muted); font-size: 13.5px; } p { margin-top: 14px; line-height: 1.5; }
  .link { text-decoration: underline; text-underline-offset: 3px; } .link:hover, .rest:hover { color: var(--text); }
  .rest { margin-top: 12px; font-weight: 650; font-size: 14px; color: var(--muted); }
  .wait { display: flex; align-items: center; gap: 10px; margin-top: 0; }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; animation: wait 1.4s ease-in-out infinite; }
  @keyframes wait { 50% { opacity: 0.25; } }
  @media (prefers-reduced-motion: reduce) { .dot { animation: none; } }
</style>
