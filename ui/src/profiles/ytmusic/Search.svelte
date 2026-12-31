<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { detail } from '../../lib/format';
  import { SearchBox, typed } from '../../lib/searchbox.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  // One black sheet: the field is its first row and the suggestions grow out of it.
  const box = new SearchBox(110);
  $effect(() => { app.searching = box.visible; return () => { app.searching = false; }; });
  $effect(() => box.follow(app.route.view === 'search' ? app.route.query : ''));
  $effect(() => { if (box.at >= 0) document.getElementById(`yt-s${box.at}`)?.scrollIntoView({ block: 'nearest' }); });
</script>

<form role="search" class={{ open: box.visible }} data-stage="search" onfocusout={box.leave} onsubmit={(e) => { e.preventDefault(); box.submit(); }}>
  <div class="field">
    <Icon name="search" size={22} />
    <input bind:this={box.field} type="search" value={box.shown} placeholder="Search songs, albums, artists" aria-label="Search {app.provider.info.name}" autocomplete="off" spellcheck="false"
      role="combobox" aria-expanded={box.visible} aria-controls="yt-suggestions" aria-autocomplete="list" aria-activedescendant={box.at >= 0 ? `yt-s${box.at}` : undefined}
      oninput={(e) => box.type(e.currentTarget.value)} onfocus={() => box.focus()} onclick={() => { if (!box.open) box.focus(); }} onkeydown={box.keys} />
    {#if box.query}<button type="button" class="clear" aria-label="Clear search" onclick={() => box.clear()}><Icon name="close" size={22} /></button>{/if}
    {#if box.open && box.status === 'loading' && box.query}<span class="busy"></span>{/if}
  </div>
  {#if box.visible}
    <div class="menu scroll" id="yt-suggestions" role="listbox" aria-label="Suggestions" tabindex="-1" onpointerdown={(e) => e.preventDefault()}>
      {#each box.entries as e, n (n)}
        <div class={['row', e.kind, { on: n === box.at }]} id="yt-s{n}" role="option" tabindex="-1" aria-selected={n === box.at} onclick={() => box.choose(e)} onkeydown={() => {}} oncontextmenu={(m) => { if (e.kind === 'item') app.openMenu(m, { item: e.item }); }}>
          {#if e.kind === 'search'}
            {const parts = $derived(typed(e.search.text, box.query))}
            <Icon name={e.search.past ? 'history' : 'search'} size={22} />
            <span class="clip words"><b>{parts[0]}</b>{parts[1]}</span>
            {#if e.search.forget}<button type="button" class="forget" tabindex="-1" onclick={(m) => { m.stopPropagation(); void box.forget(e.search); }}>Remove</button>{/if}
          {:else}
            <span class="thumb"><Artwork item={e.item} size={120} round={e.item.kind === 'artist'} /></span>
            <span class="names"><span class="clip name">{e.item.title}</span><span class="clip under">{detail(e.item)}</span></span>
          {/if}
        </div>
      {:else}
        <p role="status">{box.status === 'error' ? 'Unable to load suggestions. Press Enter to search.' : box.status === 'loading' ? 'Loading suggestions' : 'No suggestions. Press Enter to search.'}</p>
      {/each}
    </div>
  {/if}
</form>

<style>
  form { position: relative; z-index: 9; height: 44px; margin-left: var(--gutter); }
  .field { position: relative; display: flex; align-items: center; gap: 18px; height: 100%; padding: 0 14px 0 18px; border-radius: 9px; background: var(--t3, #262424); border: 1px solid var(--t5, #423e3e); color: var(--muted); }
  form:focus-within .field { background: var(--t0, #050404); color: var(--t-ink, #fff); }
  .open .field { border-radius: 9px 9px 0 0; }
  input { flex: 1; min-width: 0; border: 0; background: none; color: var(--t-ink, #fff); outline: none; appearance: none; font-size: 16px; }
  input::-webkit-search-cancel-button { display: none; }
  input::placeholder { color: var(--muted); opacity: 1; }
  .clear { padding: 6px; border-radius: 50%; color: var(--t-ink, #fff); }
  .clear:hover { background: var(--hover); }
  .busy { position: absolute; left: 0; bottom: -1px; height: 2px; width: 30%; background: var(--accent); animation: run 0.9s ease-in-out infinite alternate; }
  @keyframes run { to { left: 70%; } }
  .menu { position: absolute; inset: 100% 0 auto; max-height: min(660px, calc(100vh - 170px)); padding: 10px 0; background: var(--t0, #050404); border: 1px solid var(--t5, #423e3e); border-top: 0; border-radius: 0 0 9px 9px; }
  .row { display: flex; align-items: center; gap: 16px; padding: 0 14px 0 18px; cursor: pointer; }
  .row:hover, .on { background: var(--t2, #232121); }
  .search { height: 48px; color: var(--muted); gap: 20px; }
  .words { flex: 1; }
  .search b { font-weight: 720; }
  .search.on, .search:hover { color: var(--t-ink, #fff); }
  .item { height: 58px; padding-left: 12px; }
  .thumb { width: 40px; flex: none; }
  .names { display: grid; min-width: 0; }
  .name { font-weight: 640; }
  .under { color: var(--muted); font-size: 14px; }
  .forget { flex: none; padding: 6px 10px; border-radius: 99px; font-size: 13px; font-weight: 600; opacity: 0; }
  .row:hover .forget, .on .forget { opacity: 1; }
  .forget:hover { background: var(--hover); }
  p { padding: 14px 20px; color: var(--muted); }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) {
    form { margin: 0; }
    .field { gap: 10px; padding: 0 8px 0 12px; }
    .menu { position: fixed; inset: 60px 0 auto; border-inline: 0; border-radius: 0; max-height: calc(100vh - 190px); }
  }
  @media (prefers-reduced-motion: reduce) { .busy { animation: none; width: 100%; opacity: 0.5; } }
</style>
