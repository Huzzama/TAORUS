<script lang="ts">
  import AlbumObject from './AlbumObject.svelte';
  import ObjectNotes from './ObjectNotes.svelte';
  import ObjectTools from './ObjectTools.svelte';
  import type { Look } from './objects/common';
  import type { Bounds } from './theater';
  import type { Print } from './paint';
  // The album object with its buttons and notes below it, as the default interfaces and the full
  // screen show it. A profile that arranges them itself takes the three parts one by one.
  let { look, print, quiet = false, large = false, bounds = $bindable() }: { look: Look; print: Print; quiet?: boolean; large?: boolean; bounds?: () => Bounds | null } = $props();
  let object = $state<AlbumObject>(), on = $state(false), failed = $state(false);
</script>

<div class={['media', { quiet }]}>
  <AlbumObject bind:this={object} bind:on bind:failed bind:bounds {look} {print} {large} />
  {#if on}
    <ObjectTools {quiet} {large} />
    <ObjectNotes {quiet} />
  {:else if failed}
    <p class="note"><span>3D drawing did not start, so you see the cover. The music is not affected.</span><button onclick={() => object?.retry()}>Try again</button></p>
  {/if}
</div>

<style>
  .media { display: grid; grid-template-rows: minmax(0, 1fr) auto auto; width: 100%; height: 100%; min-height: 0; justify-items: center; }
  .quiet .note { opacity: 0; pointer-events: none; }
  .note { transition: opacity 160ms ease-out; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; max-width: 62ch; margin-top: 6px; font-size: 13px; line-height: 1.45; color: var(--tools, #c9c6c0); text-align: center; min-height: 20px; }
  .note button { padding: 9px; border-radius: 8px; font: inherit; font-weight: 600; border: 0; background: var(--tools-hover, #ffffff1f); color: var(--tools-on, #fff); }
</style>
