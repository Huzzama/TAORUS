<script lang="ts">
  import { app } from '../lib/app.svelte';
  import Icon from './Icon.svelte';
  /** Drawn as a button with a picture, for player bars that name the quality only inside the panel. */
  let { icon = false }: { icon?: boolean } = $props();
  // Shows the stream that is really playing, and lets the listener ask for another.
  const p = $derived(app.playback);
  let open = $state(false), el = $state<HTMLElement>(), button = $state<HTMLElement>(), spot = $state({ right: 0, bottom: 0 });
  // Placed in the window, not in the player bar, because the bar cuts off what leaves it.
  function toggle() {
    const r = button!.getBoundingClientRect();
    spot = { right: Math.max(8, Math.min(innerWidth - r.right, innerWidth - 296)), bottom: innerHeight - r.top + 18 };
    open = !open;
  }
  const close = () => { open = false; };
</script>

<svelte:window onresize={close} onpointerdown={(e) => { if (open && !el?.contains(e.target as Node)) close(); }}
  onkeydown={(e) => { if (open && e.key === 'Escape') { close(); button?.focus(); } }} />

{#if p.quality || p.qualities.length}
  <span class="quality" bind:this={el}>
    {#if p.qualities.length}
      <button class={icon ? 'icon' : 'label'} aria-haspopup="true" aria-expanded={open} aria-label={icon ? 'Sound quality' : undefined} title="Audio quality" bind:this={button} onclick={toggle}>{#if icon}<Icon name="sound" size={22} />{:else}{p.quality?.split(',')[0] ?? 'Quality'}{/if}</button>
    {:else if !icon}<span class="label still" title="What is playing now">{p.quality}</span>{/if}
    {#if open}
      <div class="panel" role="group" aria-label="Audio quality" style:right="{spot.right}px" style:bottom="{spot.bottom}px">
        {#if p.quality}<p>Playing now: {p.quality}</p>{/if}
        {#each p.qualities as o}
          <label><input type="radio" name="quality" checked={o.value === p.qualityChoice} onchange={() => { app.setQuality(o.value); close(); }} />{o.label}</label>
        {/each}
        <p>A change starts with the next song. Your plan and the recording set the limit.</p>
      </div>
    {/if}
  </span>
{/if}

<style>
  .quality { margin-right: 8px; }
  .label { font-size: 12px; font-weight: 700; color: var(--accent); border: 1px solid currentColor; border-radius: 5px; padding: 3px 8px; white-space: nowrap; }
  .icon { padding: 9px; border-radius: 50%; }
  .icon:hover { background: var(--hover); }
  .icon[aria-expanded='true'] { color: var(--accent); }
  .still { border: 0; color: var(--muted); font-weight: 550; padding: 0; }
  .label:not(.still):hover { background: var(--hover); }
  .panel { position: fixed; z-index: 30; width: 288px; padding: 14px 16px; display: grid; gap: 4px; border-radius: var(--menu-radius, 10px); background: var(--raised); box-shadow: var(--shadow, 0 12px 32px #000000a6); font-size: 14px; }
  label { display: flex; align-items: center; gap: 10px; min-height: 36px; font-weight: 580; }
  input { accent-color: var(--accent); width: 17px; height: 17px; margin: 0; }
  p { color: var(--muted); line-height: 1.45; font-size: 13px; }
</style>
