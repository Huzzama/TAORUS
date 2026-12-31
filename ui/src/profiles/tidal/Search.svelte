<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { kindName } from '../../lib/format';
  import { SearchBox, typed } from '../../lib/searchbox.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon from '../../kit/Icon.svelte';
  // A pill that grows when used, with a separate raised card below it.
  let { box = new SearchBox(260) }: { box?: SearchBox } = $props();
  $effect(() => { app.searching = box.visible; return () => { app.searching = false; }; });
  $effect(() => box.follow(app.route.view === 'search' ? app.route.query : ''));
  $effect(() => { if (box.at >= 0) document.getElementById(`ti-s${box.at}`)?.scrollIntoView({ block: 'nearest' }); });
</script>

<form role="search" class={{ using: box.open }} data-stage="search" onfocusout={box.leave} onsubmit={(e) => { e.preventDefault(); box.submit(); }}>
  <div class="field">
    <Icon name="search" size={19} />
    <input bind:this={box.field} type="search" value={box.shown} placeholder="Search" aria-label="Search {app.provider.info.name}" autocomplete="off" spellcheck="false"
      role="combobox" aria-expanded={box.visible} aria-controls="ti-suggestions" aria-autocomplete="list" aria-activedescendant={box.at >= 0 ? `ti-s${box.at}` : undefined}
      oninput={(e) => box.type(e.currentTarget.value)} onfocus={() => box.focus()} onclick={() => { if (!box.open) box.focus(); }} onkeydown={box.keys} />
    {#if box.open && box.status === 'loading' && box.query}<span class="busy"></span>{/if}
    {#if box.query}<button type="button" class="clear" aria-label="Clear search" onclick={() => box.clear()}><Icon name="close" size={18} /></button>{/if}
  </div>
  {#if box.visible}
    <div class="menu scroll" id="ti-suggestions" role="listbox" aria-label="Suggestions" tabindex="-1" onpointerdown={(e) => e.preventDefault()}>
      {#each box.entries as e, n (n)}
        <div class={['row', e.kind, { on: n === box.at }]} id="ti-s{n}" role="option" tabindex="-1" aria-selected={n === box.at} onclick={() => box.choose(e)} onkeydown={() => {}} oncontextmenu={(m) => { if (e.kind === 'item') app.openMenu(m, { item: e.item }); }}>
          {#if e.kind === 'search'}
            {const parts = $derived(typed(e.search.text, box.query))}
            {#if e.search.past}<span class="ring bare"><Icon name="history" size={26} /></span>{:else}<span class="ring"><Icon name="search" size={18} /></span>{/if}
            <span class="clip words">{parts[0]}<b>{parts[1]}</b></span>
            {#if e.search.forget}<button type="button" class="act" tabindex="-1" aria-label="Forget {e.search.text}" onclick={(m) => { m.stopPropagation(); void box.forget(e.search); }}><Icon name="trash" size={20} /></button>{/if}
          {:else}
            <span class="thumb"><Artwork item={e.item} size={160} round={e.item.kind === 'artist'} /></span>
            <span class="names">
              <span class="clip name">{e.item.title}{#if e.item.explicit}<abbr title="Explicit">E</abbr>{/if}</span>
              {#if e.item.kind !== 'artist'}<span class="clip under">{[kindName(e.item).replace('Song', 'Track'), e.item.artists.map((a) => a.name).join(', ') || e.item.subtitle].filter(Boolean).join(' \u00b7 ')}</span>{/if}
            </span>
            <button type="button" class="act" tabindex="-1" aria-label="More for {e.item.title}" onclick={(m) => app.openMenu(m, { item: e.item })}><Icon name="more" size={22} /></button>
          {/if}
        </div>
      {:else}
        <p role="status">{box.status === 'error' ? 'Unable to load suggestions. Press Enter to search.' : box.status === 'loading' ? 'Loading suggestions' : 'No suggestions. Press Enter to search.'}</p>
      {/each}
    </div>
  {/if}
</form>

<style>
  form { position: relative; width: min(300px, 40vw); transition: width 220ms cubic-bezier(0.2, 0.9, 0.3, 1); }
  form.using { width: min(440px, 52vw); }
  .field { display: flex; align-items: center; gap: 14px; height: 40px; padding: 0 8px 0 16px; border-radius: 99px; background: color-mix(in srgb, var(--t3, #232322) 95%, transparent); color: var(--muted); }
  form:focus-within .field { background: var(--t1, #121211); color: var(--t-ink, #fff); box-shadow: inset 0 0 0 1px var(--t-ink, #f5f4f0); }
  input { flex: 1; min-width: 0; background: none; border: 0; color: var(--t-ink, #fff); outline: none; appearance: none; }
  input::-webkit-search-cancel-button { display: none; }
  input::placeholder { color: var(--muted); opacity: 1; }
  .clear { padding: 6px; border-radius: 50%; color: var(--t-ink, #fff); }
  .clear:hover { background: var(--hover); }
  .busy { flex: none; width: 14px; height: 14px; border-radius: 50%; border: 2px solid color-mix(in srgb, var(--t-ink, #fff) 25%, transparent); border-top-color: var(--t-ink, #fff); animation: spin 0.7s linear infinite; }
  @keyframes spin { to { rotate: 1turn; } }
  .menu { position: absolute; inset: calc(100% + 14px) 0 auto; max-height: min(660px, calc(100vh - 190px)); padding: 8px 0; border-radius: 8px; background: var(--t2, #1b1b1c); box-shadow: 0 0 0 1px color-mix(in srgb, var(--t-ink, #fff) 8%, transparent), 0 18px 48px #000000b3; }
  .row { display: flex; align-items: center; gap: 16px; padding: 0 14px 0 20px; cursor: pointer; }
  .row:hover, .on { background: var(--hover); }
  .search { height: 56px; color: var(--t-ink, #c9c8c4); font-weight: 600; }
  .words { flex: 1; }
  .search b { color: var(--t-ink, #fff); font-weight: 680; }
  .ring { flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: var(--t5, #383838); }
  .bare { background: none; }
  .item { height: 74px; }
  .thumb { width: 52px; flex: none; }
  .names { flex: 1; display: grid; gap: 3px; min-width: 0; }
  .name { font-weight: 660; }
  .under { color: var(--muted); font-size: 14px; font-weight: 550; }
  abbr { font-size: 10px; font-weight: 800; background: var(--t-ink, #f5f4f0); color: var(--t0, #0b0b0b); border-radius: 4px; padding: 1px 5px; margin-left: 9px; text-decoration: none; }
  .act { flex: none; padding: 8px; border-radius: 50%; color: var(--muted); }
  .act:hover { background: var(--hover); color: var(--t-ink, #fff); }
  p { padding: 14px 20px; color: var(--muted); }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) {
    form, form.using { width: auto; flex: 1; }
    .menu { position: fixed; inset: 64px 12px auto; max-height: calc(100vh - 260px); }
  }
  @media (prefers-reduced-motion: reduce) { form { transition: none; } .busy { animation-duration: 3s; } }
</style>
