<script lang="ts">
  import type { Snippet } from 'svelte';
  import { sized, type Extras } from '../media/artist';
  // The artist's name in their own lettering, where the source offers one.
  // It needs a picture behind it, because such lettering is often white. The
  // written name keeps its place, so nothing moves and it can still be read aloud.
  let { extras, pictured = false, children }: { extras: Extras | null; pictured?: boolean; children: Snippet } = $props();
  let ready = $state('');
  const logo = $derived(extras?.logo && (extras.photo || pictured) ? { src: sized(extras.logo.url, 960, 960 / extras.logo.ratio, 'bb'), ratio: extras.logo.ratio } : null);
</script>

<div class={['name', { lettered: !!logo && ready === logo.src }]}>
  {@render children()}
  {#if logo}<img src={logo.src} alt="" referrerpolicy="no-referrer" decoding="async" style:--ratio={logo.ratio} onload={() => (ready = logo.src)} />{/if}
</div>

<style>
  .name { position: relative; min-width: 0; }
  .name :global(h1) { transition: opacity 300ms; }
  .lettered :global(h1) { opacity: 0; }
  /* As wide as fits, but not towering over the page. */
  img { position: absolute; left: var(--logo-left, 0); bottom: 0; width: min(100%, var(--logo-width, 460px), var(--logo-height, 170px) * var(--ratio)); min-width: min(300px, 70cqi, 150px * var(--ratio)); height: auto; translate: var(--logo-shift, 0); opacity: 0; transition: opacity 500ms; filter: drop-shadow(0 2px 18px #00000073); }
  .lettered img { opacity: 1; }
</style>
