<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { detail } from '../../lib/format';
  import { SearchBox, typed } from '../../lib/searchbox.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  // A wide soft field. A violet outline while in use, and a floating white card below.
  const box = new SearchBox(140, 6);
  const menu = $derived(box.visible && (box.entries.length > 0 || (box.status !== 'error' && box.status !== 'loading')));
  $effect(() => { app.searching = menu; return () => { app.searching = false; }; });
  $effect(() => box.follow(app.route.view === 'search' ? app.route.query : ''));
  $effect(() => { if (box.at >= 0) document.getElementById(`dz-s${box.at}`)?.scrollIntoView({ block: 'nearest' }); });
</script>

<form role="search" data-stage="search" onfocusout={box.leave} onsubmit={(e) => { e.preventDefault(); box.submit(); }}>
  <div class="field">
    <Icon name="search" size={22} />
    <input bind:this={box.field} type="search" value={box.shown} placeholder="Artists, songs, albums" aria-label="Search {app.provider.info.name}" autocomplete="off" spellcheck="false"
      role="combobox" aria-expanded={menu} aria-controls="dz-suggestions" aria-autocomplete="list" aria-activedescendant={box.at >= 0 ? `dz-s${box.at}` : undefined}
      oninput={(e) => box.type(e.currentTarget.value)} onfocus={() => box.focus()} onclick={() => { if (!box.open) box.focus(); }} onkeydown={box.keys} />
    {#if box.query}<button type="button" class="clear" aria-label="Clear search" onclick={() => box.clear()}><Icon name="close" size={20} /></button>{/if}
  </div>
  {#if menu}
    <div class="menu scroll" id="dz-suggestions" role="listbox" aria-label="Suggestions" tabindex="-1" onpointerdown={(e) => e.preventDefault()}>
      {#each box.entries as e, n (n)}
        <div class={['row', e.kind, { on: n === box.at }]} id="dz-s{n}" role="option" tabindex="-1" aria-selected={n === box.at} onclick={() => box.choose(e)} onkeydown={() => {}} oncontextmenu={(m) => { if (e.kind === 'item') app.openMenu(m, { item: e.item }); }}>
          {#if e.kind === 'search'}
            {const parts = $derived(typed(e.search.text, box.query))}
            <Icon name={e.search.past ? 'history' : 'search'} size={20} />
            <span class="clip words">{parts[0]}<b>{parts[1]}</b></span>
            {#if e.search.forget}<button type="button" class="forget" tabindex="-1" onclick={(m) => { m.stopPropagation(); void box.forget(e.search); }}>Remove</button>{/if}
          {:else}
            <span class="thumb"><Artwork item={e.item} size={120} round={e.item.kind === 'artist'} /></span>
            <span class="names"><span class="clip name">{e.item.title}</span><span class="clip under">{detail(e.item)}</span></span>
          {/if}
        </div>
      {:else}
        <p role="status">No suggestions. Press Enter to search.</p>
      {/each}
    </div>
  {/if}
</form>

<style>
  form { position: relative; flex: 0 1 376px; min-width: 0; height: 48px; }
  .field { display: flex; align-items: center; gap: 10px; height: 100%; padding: 0 12px 0 16px; border-radius: 14px; background: var(--field); }
  form:focus-within .field { box-shadow: inset 0 0 0 2px var(--accent); }
  input { flex: 1; min-width: 0; border: 0; background: none; outline: none; appearance: none; font-size: 16px; }
  input::-webkit-search-cancel-button { display: none; }
  input::placeholder { color: var(--t-soft, #6c6675); opacity: 1; }
  .clear { padding: 6px; border-radius: 50%; }
  .clear:hover { background: var(--hover); }
  .menu { position: absolute; top: calc(100% + 8px); left: 0; width: max(100%, 440px); max-height: min(600px, calc(100vh - 190px)); padding: 8px; border-radius: 16px; background: var(--raised); box-shadow: var(--shadow); }
  .row { display: flex; align-items: center; gap: 12px; padding: 0 10px; border-radius: 10px; cursor: pointer; }
  .row:hover, .on { background: var(--hover); }
  .search { height: 42px; }
  .search > :global(svg) { color: var(--muted); }
  .words { flex: 1; white-space: pre; }
  b { font-weight: 700; }
  .item { height: 58px; }
  .thumb { width: 44px; flex: none; }
  .names { display: grid; min-width: 0; }
  .name { font-weight: 620; }
  .under { color: var(--muted); font-size: 13px; }
  .forget { padding: 6px 10px; border-radius: 8px; font-size: 13px; font-weight: 600; opacity: 0; }
  .row:hover .forget, .on .forget { opacity: 1; }
  .forget:hover { background: var(--hover); }
  p { padding: 12px; color: var(--muted); }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) { form { flex: 1; } .menu { position: fixed; inset: 64px 8px auto; width: auto; max-height: calc(100vh - 210px); } }
</style>
