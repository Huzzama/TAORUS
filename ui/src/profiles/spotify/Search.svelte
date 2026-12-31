<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { detail } from '../../lib/format';
  import { SearchBox, typed } from '../../lib/searchbox.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  // A wide pill with Browse at its end, and a dark card of proposals below.
  const box = new SearchBox(200, 8);
  const menu = $derived(box.visible && (box.entries.length > 0 || (box.status !== 'error' && box.status !== 'loading')));
  $effect(() => { app.searching = menu; return () => { app.searching = false; }; });
  $effect(() => box.follow(app.route.view === 'search' ? app.route.query : ''));
  $effect(() => { if (box.at >= 0) document.getElementById(`sp-s${box.at}`)?.scrollIntoView({ block: 'nearest' }); });
</script>

<form role="search" data-stage="search" onfocusout={box.leave} onsubmit={(e) => { e.preventDefault(); box.submit(); }}>
  <div class="field">
    <Icon name="search" size={25} />
    <input bind:this={box.field} type="search" value={box.shown} placeholder="What do you want to play?" aria-label="Search {app.provider.info.name}" autocomplete="off" spellcheck="false"
      role="combobox" aria-expanded={menu} aria-controls="sp-suggestions" aria-autocomplete="list" aria-activedescendant={box.at >= 0 ? `sp-s${box.at}` : undefined}
      oninput={(e) => box.type(e.currentTarget.value)} onfocus={() => box.focus()} onclick={() => { if (!box.open) box.focus(); }} onkeydown={box.keys} />
    {#if box.query}<button type="button" aria-label="Clear search" onclick={() => box.clear()}><Icon name="close" size={22} /></button>{/if}
    {#if app.offers('explore')}<i></i><button type="button" class={{ here: app.route.view === 'explore' }} aria-label="Browse" title="Browse" aria-current={app.route.view === 'explore' ? 'page' : undefined} onclick={() => app.go({ view: 'explore' })}><Icon name="browse" size={24} /></button>{/if}
  </div>
  {#if menu}
    <div class="menu scroll" id="sp-suggestions" role="listbox" aria-label="Suggestions" tabindex="-1" onpointerdown={(e) => e.preventDefault()}>
      {#each box.entries as e, n (n)}
        <div class={['row', e.kind, { on: n === box.at }]} id="sp-s{n}" role="option" tabindex="-1" aria-selected={n === box.at} onclick={() => box.choose(e)} onkeydown={() => {}} oncontextmenu={(m) => { if (e.kind === 'item') app.openMenu(m, { item: e.item }); }}>
          {#if e.kind === 'search'}
            {const parts = $derived(typed(e.search.text, box.query))}
            <span class="glass"><Icon name={e.search.past ? 'history' : 'search'} size={20} /></span>
            <span class="clip words"><b>{parts[0]}</b>{parts[1]}</span>
            {#if e.search.forget}<button type="button" class="forget" tabindex="-1" aria-label="Remove {e.search.text}" onclick={(m) => { m.stopPropagation(); void box.forget(e.search); }}><Icon name="close" size={18} /></button>{/if}
          {:else}
            <span class="thumb"><Artwork item={e.item} size={120} round={e.item.kind === 'artist'} /></span>
            <span class="names"><span class="clip name">{e.item.title}</span><span class="clip under">{detail(e.item)}</span></span>
            <span class="end"><SaveButton item={e.item} /></span>
          {/if}
        </div>
      {:else}
        <p role="status">No suggestions. Press Enter to search.</p>
      {/each}
    </div>
  {/if}
</form>

<style>
  form { position: relative; flex: 0 1 474px; min-width: 0; height: 48px; }
  .field { display: flex; align-items: center; gap: 12px; height: 100%; padding: 0 12px; border-radius: 99px; background: var(--raised); color: var(--muted); }
  .field:hover { background: var(--lifted); }
  form:focus-within .field { box-shadow: inset 0 0 0 2px var(--text); background: var(--lifted); color: var(--text); }
  input { flex: 1; min-width: 0; border: 0; background: none; outline: none; appearance: none; font-size: 16px; color: var(--text); }
  input::-webkit-search-cancel-button { display: none; }
  input::placeholder { color: var(--muted); opacity: 1; }
  .field button { padding: 6px; border-radius: 50%; color: var(--muted); }
  .field button:hover, .here.here { color: var(--text); }
  .field i { width: 1px; height: 24px; background: var(--muted); opacity: 0.6; }
  .menu { position: absolute; top: calc(100% + 8px); left: 0; right: 0; max-height: min(600px, calc(100vh - 190px)); padding: 8px; border-radius: 8px; background: var(--raised); box-shadow: var(--shadow); }
  .row { display: flex; align-items: center; gap: 12px; padding: 0 8px; border-radius: 4px; cursor: pointer; }
  .row:hover, .on { background: var(--hover); }
  .search { height: 48px; }
  .glass { width: 44px; display: grid; place-items: center; color: var(--muted); flex: none; }
  .words { flex: 1; white-space: pre; color: var(--muted); }
  b { font-weight: 700; color: var(--text); }
  .item { height: 60px; }
  .thumb { width: 44px; flex: none; }
  .names { display: grid; min-width: 0; flex: 1; }
  .under { color: var(--muted); font-size: 14px; }
  .end { color: var(--muted); }
  .forget { padding: 6px; border-radius: 50%; opacity: 0; color: var(--muted); }
  .row:hover .forget, .on .forget { opacity: 1; }
  .forget:hover { color: var(--text); }
  p { padding: 12px; color: var(--muted); }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) { form { flex: 1; } .menu { position: fixed; inset: 64px 8px auto; max-height: calc(100vh - 210px); } }
</style>
