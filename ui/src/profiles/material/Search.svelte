<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { detail, kindName } from '../../lib/format';
  import { SearchBox, typed } from '../../lib/searchbox.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  import { shape } from './shapes';
  // The large button at the head of the rail. It grows into the field where one types, and the list grows out of that.
  const box = new SearchBox(260);
  let using = $state(false);
  $effect(() => { app.searching = box.visible; return () => { app.searching = false; }; });
  $effect(() => box.follow(app.route.view === 'search' ? app.route.query : ''));
</script>

<form role="search" class={{ using, listed: using && box.visible }} data-stage="search" onfocusin={() => (using = true)} onfocusout={(e) => { box.leave(e); if (!e.currentTarget.contains(e.relatedTarget as Node)) using = false; }} onsubmit={(e) => { e.preventDefault(); box.submit(); box.field?.blur(); }}>
  <div class="top"><span class="glass"><Icon name="search" size={26} /></span>
    <input bind:this={box.field} type="search" value={box.shown} placeholder="Search {app.provider.info.name}" aria-label="Search {app.provider.info.name}" title="Search" autocomplete="off" spellcheck="false"
      role="combobox" aria-expanded={box.visible} aria-controls="ma-suggestions" aria-autocomplete="list" aria-activedescendant={box.at >= 0 ? `ma-s${box.at}` : undefined}
      oninput={(e) => box.type(e.currentTarget.value)} onfocus={() => box.focus()} onclick={() => { if (!box.open) box.focus(); }} onkeydown={box.keys} />
    {#if using && box.query}<button type="button" class="clear" aria-label="Clear search" onclick={() => box.clear()}><Icon name="close" size={20} /></button>{/if}</div>
  {#if using && box.visible}
    <div class="list scroll" id="ma-suggestions" role="listbox" aria-label="Suggestions" tabindex="-1" onpointerdown={(e) => e.preventDefault()}>
      {#each box.entries as e, n (n)}
        <div class={['row', { on: n === box.at }]} id="ma-s{n}" role="option" tabindex="-1" aria-selected={n === box.at} onclick={() => { box.choose(e); box.field?.blur(); }} onkeydown={() => {}} oncontextmenu={(m) => { if (e.kind === 'item') app.openMenu(m, { item: e.item }); }}>
          {#if e.kind === 'search'}{const w = $derived(typed(e.search.text, box.query))}<Icon name="search" size={20} /><span class="clip">{w[0]}<b>{w[1]}</b></span>
          {:else}<span class="thumb" style:clip-path={e.item.kind === 'artist' ? shape('cookie9') : null}><Artwork item={e.item} size={120} /></span><span class="names"><span class="clip">{e.item.title}</span><span class="clip under">{e.item.kind === 'artist' ? kindName(e.item) : detail(e.item)}</span></span>{/if}
        </div>
      {:else}<p role="status">{box.status === 'error' ? 'Unable to load suggestions. Press Enter to search.' : box.status === 'loading' ? 'Loading suggestions' : 'No suggestions. Press Enter to search.'}</p>{/each}
    </div>
  {/if}
</form>

<style>
  form { position: absolute; z-index: 9; left: 16px; top: 8px; width: 64px; border-radius: 22px; background: var(--pri); color: var(--on-pri); overflow: hidden; transition: width 460ms var(--spatial), border-radius 360ms var(--settle), background-color 240ms, color 240ms; } form:hover:not(.using) { border-radius: 30px; }
  .using { width: min(560px, calc(100vw - 120px)); border-radius: 32px; background: var(--c4); color: var(--on-sur); box-shadow: 0 2px 6px #0003, 0 14px 36px #0003; }
  .top { position: relative; display: flex; align-items: center; height: 64px; } .glass { flex: none; display: grid; place-items: center; width: 64px; pointer-events: none; } input { position: absolute; inset: 0; width: 100%; padding: 0 60px 0 62px; background: none; border: 0; color: inherit; font-size: 20px; font-weight: 600; appearance: none; outline: none; cursor: pointer; } form:not(.using) input { opacity: 0; } .using input { cursor: text; } input::placeholder { color: var(--on-var); opacity: 1; } input::-webkit-search-cancel-button { display: none; }
  form:focus-within { outline: 3px solid var(--pri); outline-offset: 2px; } .clear { position: absolute; right: 10px; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; } .clear:hover { background: var(--hover); }
  .list { max-height: min(620px, calc(100vh - 120px)); padding: 0 10px 12px; display: grid; gap: 3px; animation: grow 300ms var(--settle); } @keyframes grow { from { opacity: 0; transform: translateY(-14px); } }
  .row { display: flex; align-items: center; gap: 14px; min-height: 54px; padding: 6px 16px; border-radius: 8px; background: var(--c2); cursor: pointer; transition: border-radius 260ms var(--spatial-fast); } .row:first-child { border-start-start-radius: 22px; border-start-end-radius: 22px; } .row:last-child { border-end-start-radius: 22px; border-end-end-radius: 22px; } .row:hover { background: var(--sec-c); color: var(--on-sec-c); } .on { background: var(--pri); color: var(--on-pri); border-radius: 27px !important; } .on .under { color: inherit; }
  .thumb { flex: none; width: 44px; --art-radius: 10px; } .names { display: grid; min-width: 0; font-weight: 600; } .under { font-size: 14px; font-weight: 460; color: var(--on-var); } p { padding: 14px 16px; color: var(--on-var); } @media (max-width: 1160px) { form { left: 10px; } } @media (max-width: 620px) { form { left: 4px; width: 56px; } .glass { width: 56px; } } :global(.still) .list { animation: none; }
</style>
