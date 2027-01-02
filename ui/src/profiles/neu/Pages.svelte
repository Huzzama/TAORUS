<script lang="ts">
  import type { TransitionConfig } from 'svelte/transition';
  import { app } from '../../lib/app.svelte';
  import { look, still } from './look.svelte';
  import Page from './Page.svelte';
  // The page that leaves goes down into the surface, and the next one comes up out of it.
  const places = new WeakMap<object, number>(), ease = (t: number) => 1 - (1 - t) ** 3;
  const comes = (_: HTMLElement): TransitionConfig => (still() || !look.stands ? { duration: 0 } : { duration: 360, delay: 60, easing: ease, css: (t) => `opacity: ${t}; transform: scale(${0.985 + 0.015 * t})` });
  const goes = (el: HTMLElement) => (): TransitionConfig => { el.inert = true; return { duration: still() ? 0 : 180, css: (t) => `opacity: ${t}; transform: scale(${0.985 + 0.015 * t})` }; };
</script>

<div class="host">{#key app.route}<div class="page" in:comes out:goes><Page {places} /></div>{/key}</div>

<style>.host, .page { position: absolute; inset: 0; } .host { overflow: hidden; }</style>
