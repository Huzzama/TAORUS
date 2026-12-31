<script lang="ts">
  import { app } from '../lib/app.svelte';
  import Icon from './Icon.svelte';
  // What belongs to the picture itself. Everything else stays in the player bar.
  const p = $derived(app.playback);
</script>

{#if p.modes.length > 1 || app.video}
  <div class="tools">
    {#if p.modes.length > 1}
      <div class="switch" role="group" aria-label="Song or video">
        {#each p.modes as m}<button aria-pressed={p.mode === m} disabled={app.switching} onclick={() => app.setMode(m)}>{m === 'song' ? 'Song' : 'Video'}</button>{/each}
      </div>
    {/if}
    {#if app.video}<button class="full" onclick={() => app.setFullscreen(true)}><Icon name="expand" size={20} />Full screen</button>{/if}
  </div>
{/if}

<style>
  .tools { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 14px; }
  .switch { display: flex; padding: 3px; border-radius: 99px; background: var(--selected, #ffffff1c); }
  .switch button { min-width: 84px; padding: 7px 16px; border-radius: 99px; text-align: center; font-weight: 650; font-size: 14px; color: var(--muted); }
  .switch [aria-pressed='true'] { background: var(--picked, #ffffff2e); color: var(--text, #fff); }
  .switch button:disabled { opacity: 0.6; }
  .full { display: flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 99px; font-weight: 620; font-size: 14px; color: var(--muted); }
  .full:hover { background: var(--selected, #ffffff1c); color: var(--text, #fff); }
</style>
