<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import { controls } from '../../lib/controls';
  import Icon from '../../kit/Icon.svelte';
  // The keys of the player are one connected group. The one that is pressed takes room from its neighbours, and the big
  // one is round while it waits and square while it plays.
  let { modes = true, big = false }: { modes?: boolean; big?: boolean } = $props();
  const c = controls(app);
</script>

<div class={['keys', { big }]} data-stage="transport">
  {#if modes && c.shuffle()}<button class="mode" {...c.shuffle()}><Icon name="shuffle" size={20} /></button>{/if}
  <button class="side" {...c.previous()}><Icon name="previous" size={26} /></button>
  <button class={['play', { on: app.playing, busy: app.busy }]} {...c.play()}><Icon name={c.playIcon()} size={34} /></button>
  <button class="side" {...c.next()}><Icon name="next" size={26} /></button>
  {#if modes && c.repeat()}<button class="mode" {...c.repeat()}><Icon name={c.repeatIcon()} size={20} /></button>{/if}
</div>

<style>
  .keys { display: flex; align-items: center; gap: 5px; height: 72px; width: 100%; } button { position: relative; isolation: isolate; display: grid; place-items: center; min-width: 0; height: 100%; overflow: hidden; transition: flex-grow 360ms var(--spatial-fast), border-radius 360ms var(--spatial-fast), background-color 200ms; } button:disabled { opacity: 0.5; }
  button::after { content: ''; position: absolute; z-index: -1; inset: 0; background: currentColor; opacity: 0; transition: opacity 150ms; } button:not(:disabled):hover::after { opacity: 0.09; } button:not(:disabled):active::after { opacity: 0.16; } button:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; z-index: 1; overflow: visible; }
  .play { flex: 1.9 1 0; border-radius: 36px; background: var(--key, var(--pri)); color: var(--on-key, var(--on-pri)); } .play.on { border-radius: 22px; }
  .side { flex: 1 1 0; border-radius: 22px; background: var(--side, color-mix(in srgb, var(--pri) 20%, var(--ground))); } .mode { flex: 0.72 1 0; height: 56px; border-radius: 18px; } .mode[aria-pressed='true'] { background: var(--ter); color: var(--on-ter); border-radius: 28px; }
  .play:active:not(:disabled) { flex-grow: 2.4; border-radius: 16px; } .side:active:not(:disabled) { flex-grow: 1.5; border-radius: 12px; } .mode:active:not(:disabled) { flex-grow: 1; }
  .big { height: 88px; gap: 7px; } .big .play { border-radius: 44px; } .big .play.on { border-radius: 28px; } .big .side { border-radius: 28px; } .big .mode { height: 64px; }
  .busy { animation: wait 700ms ease-in-out infinite alternate; } @keyframes wait { to { opacity: 0.55; } } :global(.still) .busy { animation: none; }
</style>
