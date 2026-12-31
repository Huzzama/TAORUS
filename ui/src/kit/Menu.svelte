<script lang="ts">
  import { getContext } from 'svelte';
  import { saveLabel } from '../lib/format';
  import { app } from '../lib/app.svelte';
  import { isTrack } from '../lib/format';
  import { partOf, VIRTUAL } from '../lib/virtual';
  import Icon, { type IconName } from './Icon.svelte';

  type Entry = { icon: IconName; label: string; run: () => void };
  const place = $derived(app.itemMenu);
  let el = $state<HTMLElement>();
  /** The profile's own sign for keeping something. */
  const keep = getContext<[IconName, IconName] | undefined>('keep') ?? ['heart', 'heartFull'];

  // Only what this item and this provider can really do.
  const groups = $derived.by<Entry[][]>(() => {
    if (!place) return [];
    const { item: i, playlist, index, inQueue } = place, song = isTrack(i), part = !!partOf(i), out: Entry[][] = [];
    const add = (...e: (Entry | false | null | undefined | '' | 0)[]) => { const g = e.filter((x): x is Entry => !!x); if (g.length) out.push(g); };
    const playable = !!i.play && i.kind !== 'artist', edits = app.offers('queueEdit') && !part;
    add(
      !inQueue && !!i.play && { icon: 'play', label: 'Play', run: () => app.play(i) },
      !song && playable && !part && { icon: 'shuffle', label: 'Shuffle', run: () => app.play(i, true) },
      edits && playable && !inQueue && { icon: 'playNext', label: 'Play next', run: () => app.enqueue(i, true) },
      edits && playable && !inQueue && { icon: 'addQueue', label: 'Add to queue', run: () => app.enqueue(i, false) },
      song && !part && app.offers('radio') && { icon: 'radio', label: 'Start radio', run: () => app.radio(i) },
    );
    if (inQueue && edits && index !== undefined && index !== app.queue.index) {
      add(
        app.queue.index !== null && index !== app.queue.index + 1 && { icon: 'playNext', label: 'Move to next', run: () => app.moveInQueue(index, index > app.queue.index! ? app.queue.index! + 1 : app.queue.index!) },
        index > 0 && { icon: 'up', label: 'Move up', run: () => app.moveInQueue(index, index - 1) },
        index < app.queue.items.length - 1 && { icon: 'down', label: 'Move down', run: () => app.moveInQueue(index, index + 1) },
        { icon: 'trash', label: 'Remove from queue', run: () => app.dequeue(index) },
      );
    }
    add(
      app.canSave(i) && { icon: app.isSaved(i) ? keep[1] : keep[0], label: saveLabel(app.provider.info.id, i, app.isSaved(i)), run: () => void app.toggleSave(i) },
      playable && !part && app.offers('playlists') && { icon: 'plus', label: 'Add to playlist', run: () => { app.dialog = { kind: 'addTo', item: i }; } },
    );
    if (playlist && index !== undefined) {
      add(
        index > 0 && { icon: 'up', label: 'Move up', run: () => app.moveInPlaylist(playlist, index, index - 1) },
        { icon: 'down', label: 'Move down', run: () => app.moveInPlaylist(playlist, index, index + 1) },
        { icon: 'trash', label: 'Remove from this playlist', run: () => void app.removeFromPlaylist(playlist, i, index) },
      );
    }
    if (i.editable) add({ icon: 'edit', label: 'Edit details', run: () => { app.dialog = { kind: 'edit', item: i }; } }, { icon: 'trash', label: 'Delete playlist', run: () => { app.dialog = { kind: 'delete', item: i }; } });
    const artist = i.artists.find((a) => a.id);
    add(
      !song && !!i.open && i.id !== (app.route.view === 'open' ? app.route.item.id : '') && { icon: 'forward', label: 'Open', run: () => app.go({ view: 'open', item: i }) },
      app.opens(i) && i.id !== (app.route.view === 'open' ? app.route.item.id : '') && { icon: 'disc', label: `Go to ${VIRTUAL}`, run: () => app.go({ view: 'open', item: i }) },
      song && i.album?.id && { icon: 'disc', label: 'Go to album', run: () => app.openLink(i.album!, 'album') },
      artist && { icon: 'person', label: 'Go to artist', run: () => app.openLink(artist, 'artist') },
    );
    return out;
  });

  let spot = $state({ left: 0, top: 0 });
  $effect(() => {
    if (!place || !el) return;
    const r = el.getBoundingClientRect();
    spot = { left: Math.max(8, Math.min(place.x, innerWidth - r.width - 8)), top: Math.max(8, Math.min(place.y, innerHeight - r.height - 8)) };
    const back = document.activeElement as HTMLElement | null;
    el.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    return () => back?.focus?.({ preventScroll: true });
  });
  const close = () => { app.itemMenu = null; };

  function keys(e: KeyboardEvent) {
    const all = [...el!.querySelectorAll<HTMLElement>('button')], now = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: now + 1, ArrowUp: now - 1, Home: 0, End: all.length - 1 }[e.key];
    if (e.key === 'Escape' || e.key === 'Tab') close();
    else if (to !== undefined) all[(to + all.length) % all.length].focus();
    else return;
    e.preventDefault();
    e.stopPropagation();
  }
</script>

<svelte:window onresize={close} onblur={close} onpointerdown={(e) => { if (place && !el?.contains(e.target as Node)) close(); }} />

{#if place}
  <div class="menu" role="menu" tabindex="-1" aria-label={place.item.title} bind:this={el} style:left="{spot.left}px" style:top="{spot.top}px" onkeydown={keys} oncontextmenu={(e) => e.preventDefault()}>
    {#each groups as g}
      <div class="group">
        {#each g as e}<button role="menuitem" onclick={() => { close(); e.run(); }}><Icon name={e.icon} size={20} />{e.label}</button>{/each}
      </div>
    {/each}
  </div>
{/if}

<style>
  .menu { position: fixed; z-index: 30; min-width: 224px; max-height: calc(100vh - 16px); overflow-y: auto; padding: var(--menu-pad, 6px); background: var(--menu-ground, var(--raised, #222)); color: var(--text, #fff); border-radius: var(--menu-radius, 10px); box-shadow: var(--shadow, 0 12px 32px #000000a6); font-weight: 550; font-size: 15px; }
  .group + .group { border-top: 1px solid var(--menu-rule, var(--line, #ffffff1a)); margin-top: var(--menu-gap, 6px); padding-top: var(--menu-gap, 6px); }
  button { display: flex; align-items: center; gap: 14px; width: 100%; padding: 9px 12px; border-radius: calc(var(--menu-radius, 10px) - 4px); }
  button:hover, button:focus-visible { background: var(--hover); outline: none; }
  button :global(svg) { opacity: 0.8; }
</style>
