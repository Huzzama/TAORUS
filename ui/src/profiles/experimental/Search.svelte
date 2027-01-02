<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { detail, kindName } from '../../lib/format';
  import { SearchBox, typed } from '../../lib/searchbox.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import { leave } from './look.svelte';
  // Search among the places: a word that opens into a line to write on.
  const box = new SearchBox(260);
  $effect(() => { app.searching = box.visible; return () => { app.searching = false; }; });
  $effect(() => box.follow(app.route.view === 'search' ? app.route.query : ''));
</script>

<form role="search" class={{ using: box.open || !!box.query }} data-stage="search" onfocusout={box.leave} onsubmit={(e) => { e.preventDefault(); box.submit(); }}>
  <input bind:this={box.field} type="search" value={box.shown} placeholder="Search" aria-label="Search {app.provider.info.name}" autocomplete="off" spellcheck="false"
    role="combobox" aria-expanded={box.visible} aria-controls="xp-suggestions" aria-autocomplete="list" aria-activedescendant={box.at >= 0 ? `xp-s${box.at}` : undefined}
    oninput={(e) => box.type(e.currentTarget.value)} onfocus={() => box.focus()} onclick={() => { if (!box.open) box.focus(); }} onkeydown={box.keys} />
  {#if box.query}<button type="button" aria-label="Clear search" onclick={() => box.clear()}><Icon name="close" size={18} /></button>{/if}
  {#if box.visible}
    <div class="menu scroll" id="xp-suggestions" role="listbox" aria-label="Suggestions" tabindex="-1" onpointerdown={(e) => e.preventDefault()}>
      {#each box.entries as e, n (n)}
        <div class={['row', { on: n === box.at }]} id="xp-s{n}" role="option" tabindex="-1" aria-selected={n === box.at} onclick={(m) => { if (e.kind === 'item') leave(e.item.id, m.currentTarget.querySelector('.thumb')); box.choose(e); }} onkeydown={() => {}} oncontextmenu={(m) => { if (e.kind === 'item') app.openMenu(m, { item: e.item }); }}>
          {#if e.kind === 'search'}{const w = $derived(typed(e.search.text, box.query))}<span class="clip">{w[0]}<b>{w[1]}</b></span>
          {:else}<span class="thumb"><Artwork item={e.item} size={120} round={e.item.kind === 'artist'} /></span><span class="names"><span class="clip">{e.item.title}</span><span class="clip under">{e.item.kind === 'artist' ? kindName(e.item) : detail(e.item)}</span></span>{/if}
        </div>
      {:else}<p role="status">{box.status === 'error' ? 'Unable to load suggestions. Press Enter to search.' : box.status === 'loading' ? 'Loading suggestions' : 'No suggestions. Press Enter to search.'}</p>{/each}
    </div>
  {/if}
</form>

<style>
  form { position: relative; display: flex; align-items: center; width: 74px; transition: width 220ms cubic-bezier(0.2, 0, 0, 1); }
  form.using { width: clamp(90px, calc(var(--side) - var(--edge) - 318px), 320px); } :global(.flat) form.using { width: min(300px, 36vw); }
  input { width: 100%; min-width: 0; padding: 8px 0; background: none; border: solid transparent; border-width: 2px 0; font-weight: inherit; appearance: none; outline: none; cursor: pointer; }
  input:focus { border-bottom-color: currentColor; cursor: text; } input::placeholder { color: inherit; opacity: 1; } input::-webkit-search-cancel-button { display: none; }
  form > button { padding: 8px; }
  .menu { position: absolute; top: calc(100% + 10px); left: -16px; width: min(440px, calc(100vw - 32px)); max-height: min(620px, calc(100vh - 180px)); padding: 10px 0; background: #151517; color: #d9d9d7; --soft: #d9d9d7; animation: unfold 140ms cubic-bezier(0.2, 0.9, 0.1, 1); }
  @keyframes unfold { from { opacity: 0; transform: translateY(-8px); } }
  .row { display: flex; align-items: center; gap: 14px; min-height: 42px; padding: 6px 16px; cursor: pointer; } .row:hover, .on { background: #ffffff1f; }
  .thumb { flex: none; width: 48px; } .names { display: grid; min-width: 0; } .under { font: 400 14.5px/1.4 'Geist Mono', monospace; color: var(--soft); }
  p { padding: 10px 16px; color: var(--soft); }
  @media (prefers-reduced-motion: reduce) { form { transition: none; } }
</style>
