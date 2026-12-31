<script lang="ts">
  import type { Item, LibrarySection, Page } from '../../../../shared';
  import { app } from '../../lib/app.svelte';
  import { asError } from '../../lib/backend';
  import { kindName } from '../../lib/format';
  import Artwork from '../../kit/Artwork.svelte';
  import Icon, { type IconName } from '../../kit/Icon.svelte';
  import Bars from '../../kit/Bars.svelte';
  // The listener's collection beside every page: as a list with names, or only as pictures.
  let { folded, onfold }: { folded: boolean; onfold: () => void } = $props();

  const NAMES: Partial<Record<LibrarySection, string>> = { playlists: 'Playlists', albums: 'Albums', artists: 'Artists', mixes: 'Mixes' };
  /** Songs are a place of their own, not a row among the others. */
  const LISTS: Partial<Record<LibrarySection, [string, IconName]>> = { tracks: ['Liked Songs', 'heartFull'], recent: ['Recently played', 'history'], videos: ['Videos', 'film'] };
  const has = $derived(app.offers('library') ? app.provider.info.library : []);
  const kinds = $derived(has.filter((s) => NAMES[s])), places = $derived(has.filter((s) => LISTS[s]));
  const inside = $derived(app.provider.account === 'signedIn' && app.provider.connection === 'ready');

  let kind = $state<LibrarySection | null>(null), page = $state.raw<Page | null>(null), problem = $state(''), busy = $state(false), again = $state(0);
  let wanted = $state(''), seeking = $state(false);
  const shown = $derived(kind && kinds.includes(kind) ? kind : (kinds[0] ?? null));
  $effect(() => {
    const section = shown;
    // Another service, account or playlist of one's own means another list.
    void app.core.active; void app.playlists; void again;
    if (!inside || !section) { page = null; return; }
    let stale = false;
    problem = '';
    app.ask({ op: 'library', section }).then((r) => { if (!stale && r.type === 'page') page = r.page; }, (e) => { if (!stale) { page = null; problem = asError(e).message; } });
    return () => { stale = true; };
  });
  async function more() {
    const from = page;
    if (!from?.more || busy) return;
    busy = true;
    try {
      const r = await app.ask({ op: 'more', token: from.more });
      if (page === from && r.type === 'page') page = { ...from, more: r.page.more, sections: [...from.sections, ...r.page.sections] };
    } catch (e) { app.say(asError(e).message); }
    busy = false;
  }
  const plain = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const items = $derived((page?.sections.flatMap((s) => s.items) ?? []).filter((i) => !wanted.trim() || plain(`${i.title} ${i.subtitle}`).includes(plain(wanted.trim()))));
  const here = (i: Item) => app.route.view === 'open' && app.route.item.id === i.id && app.route.item.kind === i.kind;
  /** The list whose songs are on. */
  const on = (i: Item) => app.playing && here(i) && app.page.status === 'ready' && !!app.page.value.sections[0]?.items.some(app.isNow);
  const under = (i: Item) => (i.kind === 'artist' ? 'Artist' : [kindName(i), i.subtitle.replace(/^(By|Playlist)\b\s*/, '')].filter(Boolean).join(' \u2022 '));
</script>

<nav aria-label="Your Library" class={{ folded }} data-stage="navigation">
  <div class="top">
    <button class="title" aria-label={folded ? 'Open Your Library' : 'Collapse Your Library'} title={folded ? 'Open Your Library' : 'Collapse Your Library'} aria-expanded={!folded} onclick={onfold}><Icon name="library" size={26} /><b>Your Library</b></button>
    {#if app.offers('playlists') && inside}<button class="round" aria-label="Create a playlist" title="Create a playlist" onclick={() => (app.dialog = { kind: 'create', item: null })}><Icon name="plus" size={20} /></button>{/if}
  </div>
  {#if inside && kinds.length > 1 && !folded}
    <div class="pills">{#each kinds as k}<button aria-pressed={shown === k} onclick={() => { kind = k; wanted = ''; }}>{NAMES[k]}</button>{/each}</div>
  {/if}
  {#if inside && !folded && (wanted || (page?.sections[0]?.items.length ?? 0) > 6)}
    <div class="find">
      {#if seeking || wanted}<label><Icon name="search" size={18} /><!-- svelte-ignore a11y_autofocus --><input autofocus bind:value={wanted} placeholder="Search in Your Library" aria-label="Search in Your Library" onblur={() => (seeking = false)} onkeydown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); wanted = ''; seeking = false; } }} /></label>
      {:else}<button class="glass" aria-label="Search in Your Library" onclick={() => (seeking = true)}><Icon name="search" size={20} /></button>{/if}
    </div>
  {/if}
  <div class="list scroll">
    {#if !inside}
      {#if app.provider.account === 'signedOut' && !folded}
        <div class="card"><b>See your library here</b><span>Sign in on the official page. TAORUS never sees your password.</span><button onclick={app.showOfficial}>Sign in</button></div>
      {/if}
    {:else}
      {#each places as s}
        {const [name, icon] = $derived(LISTS[s]!)}
        <button class={['row', { here: app.route.view === 'library' && app.route.section === s }]} aria-label={name} title={folded ? name : undefined} onclick={() => app.go({ view: 'library', section: s })}><span class={['pic', 'own', s]}><Icon name={icon} size={22} /></span><span class="names"><span class="clip name">{name}</span><span class="under">{s === 'tracks' ? 'Your songs' : 'List'}</span></span></button>
      {/each}
      {#each items as i, k (k + i.id)}
        <button class={['row', { here: here(i) }]} aria-label="{i.title}, {kindName(i)}" title={folded ? i.title : undefined} aria-current={here(i) ? 'page' : undefined} onclick={() => app.go({ view: 'open', item: i })} ondblclick={() => app.play(i)} oncontextmenu={(e) => app.openMenu(e, { item: i })}>
          <span class="pic"><Artwork item={i} size={120} round={i.kind === 'artist'} /></span>
          <span class="names"><span class={['clip', 'name', { on: on(i) }]}>{i.title}</span><span class="clip under">{under(i)}</span></span>{#if on(i)}<Bars />{/if}
        </button>
      {/each}
      {#if !folded}
        {#if problem}<p role="alert">{problem} <button class="link" onclick={() => again++}>Try again</button></p>
        {:else if wanted && !items.length}<p role="status">Nothing here matches "{wanted.trim()}".</p>
        {:else if page?.message && !items.length}<p>{page.message}</p>{/if}
        {#if page?.more && !wanted}<button class="link more" disabled={busy} onclick={more}>{busy ? 'Loading' : 'Show more'}</button>{/if}
      {/if}
    {/if}
  </div>
</nav>

<style>
  nav { min-height: 0; display: flex; flex-direction: column; border-radius: 8px; background: var(--panel); overflow: hidden; }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 66px; flex: none; padding: 0 16px; }
  .title { display: flex; align-items: center; gap: 10px; min-width: 0; color: var(--muted); }
  .title b { color: var(--text); font-weight: 750; white-space: nowrap; }
  .title:hover { color: var(--text); }
  .round { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--raised); color: var(--muted); flex: none; }
  .round:hover { color: var(--text); background: var(--lifted); }
  .pills { display: flex; gap: 8px; padding: 0 16px 10px; overflow-x: auto; scrollbar-width: none; flex: none; }
  .pills button { flex: none; padding: 5px 12px; border-radius: 99px; background: var(--raised); font-size: 14px; }
  .pills button:hover { background: var(--lifted); }
  .pills [aria-pressed='true'] { background: var(--text); color: var(--on-text); }
  .find { flex: none; padding: 0 12px 4px; height: 40px; }
  .glass { padding: 8px; border-radius: 50%; color: var(--muted); }
  .glass:hover { background: var(--hover); color: var(--text); }
  .find label { display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 10px; border-radius: 4px; background: var(--raised); color: var(--muted); }
  .find input { flex: 1; min-width: 0; border: 0; outline: none; background: none; font-size: 14px; color: var(--text); }
  .list { flex: 1; min-height: 0; padding: 0 8px 12px; }
  .row { display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px; border-radius: 6px; }
  .row:hover { background: var(--hover); }
  .here, .here:hover { background: var(--selected); }
  .pic { flex: none; width: 48px; }
  .own { height: 48px; display: grid; place-items: center; border-radius: 4px; background: var(--raised); color: var(--text); }
  .own.tracks { background: linear-gradient(135deg, var(--deep), color-mix(in srgb, var(--accent) 45%, #fff)); color: #fff; }
  .names { display: grid; min-width: 0; flex: 1; }
  .name { font-size: 16px; }
  .on { color: var(--accent); }
  .under { color: var(--muted); font-size: 14px; }
  .card { display: grid; gap: 8px; justify-items: start; margin: 0 0 8px; padding: 18px; border-radius: 8px; background: var(--raised); font-size: 14px; }
  .card b { font-size: 16px; }
  .card button { margin-top: 10px; padding: 7px 16px; border-radius: 99px; background: var(--text); color: var(--on-text); font-weight: 700; }
  p { padding: 12px 8px; color: var(--muted); font-size: 14px; }
  .link { font-weight: 700; color: var(--text); }
  .link:hover { text-decoration: underline; }
  .more { padding: 10px 8px; color: var(--muted); font-size: 14px; }
  .folded .title b, .folded .names, .folded .list :global(.bars) { display: none; }
  .folded .top { flex-direction: column; justify-content: center; height: auto; padding: 18px 0 14px; gap: 18px; }
  .folded .list { padding: 0 4px; scrollbar-width: none; }
  .folded .row { justify-content: center; }
</style>
