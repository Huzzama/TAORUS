<script lang="ts">
  import type { TransitionConfig } from 'svelte/transition';
  import { app } from '../../lib/app.svelte';
  import { look, still } from './look.svelte';
  import Page from './Page.svelte';
  // Shared axis: going on comes from the right, going back from the left, and the old page leaves the other way.
  const places = new WeakMap<object, number>(), ease = (t: number) => 1 - (1 - t) ** 4;
  let last = 0, way = 1;
  $effect.pre(() => { const at = app.at; way = at < last ? -1 : 1; last = at; });
  const comes = (_: HTMLElement): TransitionConfig => (still() || !look.stands ? { duration: 0 } : { duration: 420, delay: 70, easing: ease, css: (t) => `opacity: ${Math.min(1, t * 1.6)}; transform: translateX(${(1 - t) * 48 * way}px)` });
  const goes = (el: HTMLElement) => (): TransitionConfig => { el.inert = true; return { duration: still() ? 0 : 130, css: (t) => `opacity: ${t}; transform: translateX(${(1 - t) * -30 * way}px)` }; };
</script>

<div class="host">{#key app.route}<div class="page" in:comes out:goes><Page {places} /></div>{/key}</div>

<style>.host, .page { position: absolute; inset: 0; } .host { overflow: hidden; }</style>
