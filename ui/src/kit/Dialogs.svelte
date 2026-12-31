<script lang="ts">
  import type { Item } from '../../../shared';
  import { app } from '../lib/app.svelte';
  import { asError } from '../lib/backend';
  import Artwork from './Artwork.svelte';
  import Icon from './Icon.svelte';

  let el = $state<HTMLDialogElement>();
  const d = $derived(app.dialog);
  let title = $state(''), about = $state(''), busy = $state(false), problem = $state<{ message: string; signIn: boolean } | null>(null);
  let lists = $state.raw<Item[] | null>(null), making = $state(false);

  $effect(() => {
    if (!d) return void el?.close();
    problem = null;
    busy = false;
    making = d.kind === 'create';
    title = d.kind === 'edit' ? d.item.title : '';
    about = d.kind === 'edit' && app.page.status === 'ready' && app.page.value.header?.id === d.item.id ? app.page.value.description : '';
    lists = null;
    el?.showModal();
    if (d.kind !== 'addTo') return;
    let stale = false;
    app.editablePlaylists().then((l) => { if (!stale) lists = l; }, (e) => { if (!stale) fail(e); });
    return () => { stale = true; };
  });
  const close = () => { app.dialog = null; };
  const fail = (e: unknown) => { const p = asError(e); problem = { message: p.message, signIn: p.kind === 'signInRequired' }; };

  async function run(work: () => Promise<void>) {
    busy = true;
    problem = null;
    try {
      await work();
      close();
    } catch (e) {
      fail(e);
    }
    busy = false;
  }
  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!d || !title.trim()) return;
    void run(() => (d.kind === 'edit' ? app.editPlaylist(d.item, title, about) : app.createPlaylist(title, about, d.item)));
  }
  const heading = $derived(d?.kind === 'delete' ? 'Delete playlist?' : d?.kind === 'edit' ? 'Edit playlist' : making ? 'New playlist' : 'Add to playlist');
</script>

<dialog bind:this={el} onclose={close} onclick={(e) => { if (e.target === el) close(); }} aria-label={heading}>
  {#if d}
    <div class="body">
      <h2>{heading}</h2>
      {#if d.kind === 'delete'}
        <p>"{d.item.title}" will be deleted from {app.provider.info.name}, not only from TAORUS. This cannot be undone.</p>
      {:else if d.item && d.kind !== 'edit'}
        <p>{d.item.title}{d.item.subtitle ? `, ${d.item.subtitle}` : ''}</p>
      {/if}

      {#if problem}<p class="problem" role="alert">{problem.message}</p>{/if}
      {#if problem?.signIn}
        <div class="end"><button onclick={close}>Cancel</button><button class="main" onclick={() => { close(); app.showOfficial(); }}>Open the {app.provider.info.name} page</button></div>
      {:else if d.kind === 'delete'}
        <div class="end"><button onclick={close}>Keep it</button><button class="main" disabled={busy} onclick={() => run(() => app.deletePlaylist(d.item))}>{busy ? 'Deleting' : 'Delete'}</button></div>
      {:else if d.kind === 'edit' || making}
        <form onsubmit={submit}>
          <label>Name<!-- svelte-ignore a11y_autofocus --><input bind:value={title} maxlength="150" autofocus required /></label>
          <label>Description<textarea bind:value={about} maxlength="500" rows="3"></textarea></label>
          <div class="end"><button type="button" onclick={close}>Cancel</button><button class="main" disabled={busy || !title.trim()}>{busy ? 'Saving' : d.kind === 'edit' ? 'Save' : 'Create'}</button></div>
        </form>
      {:else}
        <button class="row" disabled={busy} onclick={() => (making = true)}><span class="new"><Icon name="plus" size={20} /></span>New playlist</button>
        {#if lists}
          <ul class="scroll">
            {#each lists as p, k (k + p.id)}
              <li><button class="row" disabled={busy} onclick={() => run(() => app.addToPlaylist(p, d.item!))}><span class="pic"><Artwork item={p} size={120} /></span><span class="clip">{p.title}</span></button></li>
            {/each}
          </ul>
          {#if !lists.length}<p>You have no playlists of your own yet.</p>{/if}
        {:else if !problem}<p>Loading your playlists</p>{/if}
        <div class="end"><button onclick={close}>Cancel</button></div>
      {/if}
    </div>
  {/if}
</dialog>

<style>
  dialog { width: min(440px, calc(100vw - 32px)); max-height: calc(100vh - 48px); padding: 0; border: 0; border-radius: var(--dialog-radius, 12px); background: var(--raised, #222); color: var(--text, #fff); font: inherit; }
  dialog::backdrop { background: #000000a6; }
  .body { padding: 24px; display: grid; gap: 16px; grid-template-columns: minmax(0, 1fr); }
  h2 { font-size: 20px; font-weight: 680; letter-spacing: -0.01em; }
  p { color: var(--muted); line-height: 1.5; }
  .problem { color: var(--accent); }
  form { display: grid; gap: 16px; }
  label { display: grid; gap: 6px; font-size: 14px; font-weight: 600; }
  input, textarea { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid var(--line, #ffffff2e); background: var(--field, #00000040); color: inherit; font: inherit; font-size: 16px; font-weight: 500; resize: none; user-select: text; }
  input:focus, textarea:focus { border-color: var(--action); }
  .end { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
  .end button { padding: 10px 18px; border-radius: var(--button-radius, 8px); font-weight: 640; }
  .end button:not(.main):hover, .row:not(:disabled):hover { background: var(--hover); }
  .main { background: var(--action); color: var(--on-action); }
  .main:disabled { opacity: 0.5; }
  ul { max-height: 44vh; margin: 0 -10px; }
  .row { display: flex; align-items: center; gap: 14px; width: 100%; padding: 8px 10px; border-radius: 8px; font-weight: 580; }
  .body > .row { width: calc(100% + 20px); margin: 0 -10px -12px; }
  .pic, .new { width: 44px; flex: none; }
  .new { display: grid; place-items: center; height: 44px; border-radius: var(--art-radius, 0); background: var(--hover); }
</style>
