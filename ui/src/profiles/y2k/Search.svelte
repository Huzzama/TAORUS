<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { detail, kindName } from '../../lib/format';
  import { SearchBox, typed } from '../../lib/searchbox.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  // A word among the places that opens into a line to write on.
  const box = new SearchBox(260);
  $effect(() => { app.searching = box.visible; return () => { app.searching = false; }; });
  $effect(() => box.follow(app.route.view === 'search' ? app.route.query : ''));
</script>

<form role="search" class={{ using: box.open || !!box.query }} data-stage="search" onfocusout={box.leave} onsubmit={(e) => { e.preventDefault(); box.submit(); }}>
  <input bind:this={box.field} type="search" value={box.shown} placeholder="Search" aria-label="Search {app.provider.info.name}" autocomplete="off" spellcheck="false"
    role="combobox" aria-expanded={box.visible} aria-controls="y2k-suggestions" aria-autocomplete="list" aria-activedescendant={box.at >= 0 ? `y2k-s${box.at}` : undefined}
    oninput={(e) => box.type(e.currentTarget.value)} onfocus={() => box.focus()} onclick={() => { if (!box.open) box.focus(); }} onkeydown={box.keys} />
  {#if box.query}<button type="button" aria-label="Clear search" onclick={() => box.clear()}><Icon name="close" size={18} /></button>{/if}
  {#if box.visible}
    <div class="menu scroll" id="y2k-suggestions" role="listbox" aria-label="Suggestions" tabindex="-1" onpointerdown={(e) => e.preventDefault()}>
      {#each box.entries as e, n (n)}
        <div class={['row', { on: n === box.at }]} id="y2k-s{n}" role="option" tabindex="-1" aria-selected={n === box.at} onclick={() => box.choose(e)} onkeydown={() => {}} oncontextmenu={(m) => { if (e.kind === 'item') app.openMenu(m, { item: e.item }); }}>
          {#if e.kind === 'search'}{const w = $derived(typed(e.search.text, box.query))}<span class="clip">{w[0]}<b>{w[1]}</b></span>
          {:else}<span class="thumb"><Artwork item={e.item} size={120} round={e.item.kind === 'artist'} /></span><span class="names"><span class="clip">{e.item.title}</span><span class="clip under">{e.item.kind === 'artist' ? kindName(e.item) : detail(e.item)}</span></span>{/if}
        </div>
      {:else}<p role="status">{box.status === 'error' ? 'Unable to load suggestions. Press Enter to search.' : box.status === 'loading' ? 'Loading suggestions' : 'No suggestions. Press Enter to search.'}</p>{/each}
    </div>
  {/if}
</form>

<style>
  form { position: relative; display: flex; align-items: center; width: 92px; transition: width 260ms cubic-bezier(0.22, 0.8, 0.2, 1); } form.using { width: min(360px, 40vw); }
  input { width: 100%; min-width: 0; padding: 10px 0; background: none; border: solid transparent; border-width: 2px 0; font: inherit; letter-spacing: inherit; appearance: none; outline: none; cursor: pointer; }
  input:focus { border-bottom-color: currentColor; cursor: text; } input::placeholder { color: inherit; opacity: 1; } input::-webkit-search-cancel-button { display: none; }
  form > button { padding: 8px; }
  .menu { position: absolute; top: calc(100% + 10px); left: -16px; width: min(460px, calc(100vw - 32px)); max-height: min(620px, calc(100vh - 260px)); padding: 12px 0 20px; background: #08080c; color: #fff; --soft: #c9cede; font: 600 18px/1.25 'Saira Variable', sans-serif; letter-spacing: 0; clip-path: polygon(0 0, 100% 0, 100% calc(100% - 22px), calc(100% - 22px) 100%, 0 100%); animation: unfold 200ms cubic-bezier(0.22, 0.8, 0.2, 1); }
  @keyframes unfold { from { opacity: 0; transform: translateY(calc(var(--far) * -0.5)); } }
  .row { display: flex; align-items: center; gap: 14px; min-height: 44px; padding: 6px 16px; cursor: pointer; } .row:hover, .on { background: var(--accent); color: var(--on-accent); } .row:hover .under, .on .under { color: inherit; }
  .thumb { flex: none; width: 48px; } .names { display: grid; min-width: 0; } .under { font-size: 15px; font-weight: 500; color: var(--soft); }
  p { padding: 10px 16px; color: var(--soft); }
  @media (prefers-reduced-motion: reduce) { form { transition: none; } }
</style>
