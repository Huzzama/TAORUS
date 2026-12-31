<script lang="ts">
  import { untrack } from 'svelte';
  import { app } from '../../lib/app.svelte';
  import { detail } from '../../lib/format';
  import { SearchBox, typed } from '../../lib/searchbox.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  // A pill over the page, and a sheet of glass with proposals below it.
  const box = new SearchBox(200, 13);
  const menu = $derived(box.visible && (box.entries.length > 0 || (box.status !== 'error' && box.status !== 'loading')));
  $effect(() => { app.searching = menu; return () => { app.searching = false; }; });
  $effect(() => box.follow(app.route.view === 'search' ? app.route.query : ''));
  $effect(() => { if (box.at >= 0) document.getElementById(`am-s${box.at}`)?.scrollIntoView({ block: 'nearest' }); });
  // Coming here is asking to search, so the field is ready.
  $effect(() => { if (app.route.view === 'search' && !app.route.query) untrack(() => { box.field?.focus(); box.close(); }); });
</script>

<form role="search" data-stage="search" onfocusout={box.leave} onsubmit={(e) => { e.preventDefault(); box.submit(); }}>
  <div class="field">
    <Icon name="search" size={16} />
    <input bind:this={box.field} type="search" value={box.shown} placeholder="Search" aria-label="Search {app.provider.info.name}" autocomplete="off" spellcheck="false"
      role="combobox" aria-expanded={menu} aria-controls="am-suggestions" aria-autocomplete="list" aria-activedescendant={box.at >= 0 ? `am-s${box.at}` : undefined}
      oninput={(e) => box.type(e.currentTarget.value)} onclick={() => { if (!box.open) box.focus(); }} onkeydown={box.keys} />
    {#if box.query}<button type="button" aria-label="Clear search" onclick={() => box.clear()}><Icon name="close" size={14} /></button>{/if}
  </div>
  {#if menu}
    <div class="menu scroll" id="am-suggestions" role="listbox" aria-label="Suggestions" tabindex="-1" onpointerdown={(e) => e.preventDefault()}>
      {#each box.entries as e, n (n)}
        <div class={['row', e.kind, { on: n === box.at }]} id="am-s{n}" role="option" tabindex="-1" aria-selected={n === box.at} onclick={() => box.choose(e)} onkeydown={() => {}} oncontextmenu={(m) => { if (e.kind === 'item') app.openMenu(m, { item: e.item }); }}>
          {#if e.kind === 'search'}
            {const parts = $derived(typed(e.search.text, box.query))}
            <span class="glass"><Icon name={e.search.past ? 'history' : 'search'} size={14} /></span><span class="clip words"><b>{parts[0]}</b>{parts[1]}</span>
            {#if e.search.forget}<button type="button" class="forget" tabindex="-1" aria-label="Remove {e.search.text}" onclick={(m) => { m.stopPropagation(); void box.forget(e.search); }}><Icon name="close" size={14} /></button>{/if}
          {:else}
            <span class="thumb"><Artwork item={e.item} size={120} round={e.item.kind === 'artist'} /></span>
            <span class="names"><span class="clip">{e.item.title}</span><span class="clip under">{detail(e.item)}</span></span>
          {/if}
        </div>
      {:else}
        <p role="status">No suggestions. Press Enter to search.</p>
      {/each}
    </div>
  {/if}
</form>

<style>
  form { position: relative; width: min(440px, 100%); height: 36px; margin: 0 auto; }
  .field { display: flex; align-items: center; gap: 8px; height: 100%; padding: 0 12px; border-radius: 99px; background: color-mix(in srgb, var(--ground) 74%, transparent); backdrop-filter: blur(24px) saturate(1.6); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--t-ink, #fff) 18%, transparent); color: var(--muted); }
  form:focus-within .field { box-shadow: 0 0 0 2px var(--accent); }
  input { flex: 1; min-width: 0; border: 0; background: none; outline: none; appearance: none; font-size: 14px; color: var(--text); }
  input::-webkit-search-cancel-button { display: none; }
  input::placeholder { color: var(--muted); opacity: 1; }
  .field button { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: color-mix(in srgb, var(--t-ink, #fff) 19%, transparent); color: var(--text); }
  .menu { position: absolute; z-index: 9; top: calc(100% + 6px); left: 0; right: 0; max-height: min(620px, calc(100vh - 170px)); padding: 6px; border-radius: 14px; background: var(--sheet); backdrop-filter: blur(40px) saturate(1.8); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--t-ink, #fff) 12%, transparent), var(--shadow); }
  .row { display: flex; align-items: center; gap: 12px; padding: 0 10px; border-radius: 8px; cursor: pointer; }
  .row:hover, .on { background: var(--selected); }
  .search { height: 32px; }
  .glass { width: 14px; color: var(--muted); }
  .words { flex: 1; white-space: pre; color: var(--muted); }
  b { font-weight: 650; color: var(--text); }
  .item { height: 50px; }
  .thumb { width: 38px; flex: none; --art-radius: 5px; }
  .names { display: grid; min-width: 0; line-height: 1.35; }
  .under { color: var(--muted); font-size: 12px; }
  .forget { padding: 5px; border-radius: 50%; color: var(--muted); }
  p { padding: 10px; color: var(--muted); }
</style>
