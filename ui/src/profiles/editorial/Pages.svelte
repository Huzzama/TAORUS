<script lang="ts">
  import { untrack } from 'svelte';
  import { app } from '../../lib/app.svelte';
  import { leave, lift, pending } from './flight';
  import { bare } from './look.svelte';
  import { side } from './moves';
  import Page from './Page.svelte';
  // Turns the pages: one goes, the next one comes, and a cover may travel between them.
  const RECORDS = ['album', 'playlist', 'mix'];
  const places = new WeakMap<object, number>();
  let host: HTMLElement, last = app.route, at = app.at, turn = 0, flown = $state.raw(false);
  /** The first page stands at once. */
  const by = () => turn;
  bare();
  // Just before the page changes: where its cover stands, and to which side everything moves.
  $effect.pre(() => {
    const next = app.route;
    untrack(() => {
      if (next === last) return;
      const c = host?.querySelector<HTMLElement>('[data-page]:not([inert]) .cover'), record = next.view === 'open' && RECORDS.includes(next.item.kind);
      if (c && last.view === 'open' && !record && !pending()) leave(last.item.id, c);
      if (record || c) lift();
      turn = side(last, next, app.at < at);
      flown = pending() && (record || !!c);
      last = next; at = app.at;
      bare();
    });
  });
</script>

<div class="host" bind:this={host}>{#key app.route}<Page {by} {flown} {places} />{/key}</div>

<style>.host { position: absolute; inset: 0; }</style>
