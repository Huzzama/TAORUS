<script lang="ts">
  import { untrack } from 'svelte';
  import type { TransitionConfig } from 'svelte/transition';
  import { app, type Route } from '../../lib/app.svelte';
  import { look, pending, still } from './look.svelte';
  import Page from './Page.svelte';
  // Changes the pages. The next one pushes the old one out. A record that was pressed on a wall comes differently:
  // its parts slide in over the wall, and its sign travels and turns.
  const places = new WeakMap<object, number>(), ORDER = ['home', 'explore', 'library', 'search', 'open'];
  let last = app.route, at = app.at, way = 1, lands = false;
  const rank = (r: Route) => ORDER.indexOf(r.view) + (r.view === 'library' ? app.provider.info.library.indexOf(r.section) / 100 : 0);
  $effect.pre(() => {
    const next = app.route;
    untrack(() => {
      if (next === last) return;
      way = app.at < at || rank(next) < rank(last) ? -1 : 1;
      lands = next.view === 'open' && ['album', 'playlist', 'mix'].includes(next.item.kind) && !!pending(next.item.id) && !still();
      last = next; at = app.at; look.spot = null;
    });
  });
  const ease = (t: number) => 1 - (1 - t) ** 5;
  const MS = 420;
  function goes(el: HTMLElement): () => TransitionConfig {
    return () => {
      el.inert = true;
      const to = -100 * way, over = lands;
      return still() ? { duration: 0 } : { duration: MS, easing: (t) => 1 - ease(1 - t), css: (_, u) => (over ? '' : `transform: translateX(${to * u}%)`) };
    };
  }
  function comes(_: HTMLElement): TransitionConfig {
    const from = 100 * way;
    return still() || lands || !look.stands ? { duration: 0 } : { duration: MS, easing: ease, css: (_t, u) => `transform: translateX(${from * u}%)` };
  }
</script>

<div class="host">{#key app.route}<div class="page" in:comes out:goes><Page {places} lands={() => lands} /></div>{/key}</div>

<style>.host, .page { position: absolute; inset: 0; } .host { overflow: hidden; }</style>
