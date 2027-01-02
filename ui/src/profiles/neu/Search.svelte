<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { detail, kindName } from '../../lib/format';
  import { SearchBox, typed } from '../../lib/searchbox.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  // A slot cut into the surface. What is found comes out on a raised plate below it.
  const box = new SearchBox(260);
  $effect(() => { app.searching = box.visible; return () => { app.searching = false; }; });
  $effect(() => box.follow(app.route.view === 'search' ? app.route.query : ''));
</script>

<form role="search" class={{ using: box.open || !!box.query }} data-stage="search" onfocusout={box.leave} onsubmit={(e) => { e.preventDefault(); box.submit(); }}>
  <Icon name="search" size={19} />
  <input bind:this={box.field} type="search" value={box.shown} placeholder="Search" aria-label="Search {app.provider.info.name}" autocomplete="off" spellcheck="false"
    role="combobox" aria-expanded={box.visible} aria-controls="nm-suggestions" aria-autocomplete="list" aria-activedescendant={box.at >= 0 ? `nm-s${box.at}` : undefined}
    oninput={(e) => box.type(e.currentTarget.value)} onfocus={() => box.focus()} onclick={() => { if (!box.open) box.focus(); }} onkeydown={box.keys} />
  {#if box.query}<button type="button" class="key clear" aria-label="Clear search" onclick={() => box.clear()}><Icon name="close" size={15} /></button>{/if}
  {#if box.visible}
    <div class="menu scroll" id="nm-suggestions" role="listbox" aria-label="Suggestions" tabindex="-1" onpointerdown={(e) => e.preventDefault()}>
      {#each box.entries as e, n (n)}
        <div class={['row', { on: n === box.at }]} id="nm-s{n}" role="option" tabindex="-1" aria-selected={n === box.at} onclick={() => box.choose(e)} onkeydown={() => {}} oncontextmenu={(m) => { if (e.kind === 'item') app.openMenu(m, { item: e.item }); }}>
          {#if e.kind === 'search'}{const w = $derived(typed(e.search.text, box.query))}<span class="clip">{w[0]}<b>{w[1]}</b></span>
          {:else}<span class="thumb"><Artwork item={e.item} size={120} round={e.item.kind === 'artist'} /></span><span class="names"><span class="clip">{e.item.title}</span><span class="clip under">{e.item.kind === 'artist' ? kindName(e.item) : detail(e.item)}</span></span>{/if}
        </div>
      {:else}<p role="status">{box.status === 'error' ? 'Unable to load suggestions. Press Enter to search.' : box.status === 'loading' ? 'Loading suggestions' : 'No suggestions. Press Enter to search.'}</p>{/each}
    </div>
  {/if}
</form>

<style>
  form { position: relative; display: flex; align-items: center; width: clamp(128px, 17vw, 280px); height: 50px; padding: 0 6px 0 18px; border-radius: 99px; background: var(--floor); box-shadow: var(--in); color: var(--soft); transition: width 340ms cubic-bezier(0.3, 0, 0.1, 1); } form.using { width: clamp(150px, 27vw, 430px); }
  input { flex: 1; min-width: 0; height: 100%; padding: 0 12px; background: none; border: 0; color: var(--ink); font-weight: 560; appearance: none; outline: none; } input::placeholder { color: var(--soft); opacity: 1; } input::-webkit-search-cancel-button { display: none; }
  form:focus-within { outline: 2px solid var(--live); outline-offset: 2px; } .clear { display: grid; place-items: center; width: 36px; height: 36px; flex: none; }
  .menu { position: absolute; top: calc(100% + 16px); left: 0; width: min(460px, calc(100vw - 32px)); max-height: min(600px, calc(100vh - 220px)); padding: 12px; border-radius: 26px; background: var(--ground); color: var(--ink); animation: rise 220ms cubic-bezier(0.16, 1, 0.3, 1); } @keyframes rise { from { opacity: 0; transform: scale(0.97); } }
  .row { display: flex; align-items: center; gap: 14px; min-height: 42px; padding: 7px 12px; border-radius: 16px; cursor: pointer; } .row:hover { background: var(--hover); } .on { background: var(--floor); box-shadow: var(--in-s); } .thumb { flex: none; width: 46px; --art-radius: 10px; } .names { display: grid; min-width: 0; } .under { font-size: 14.5px; color: var(--soft); } p { padding: 10px 12px; color: var(--soft); }
</style>
