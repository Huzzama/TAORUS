<script lang="ts">
  import { watch } from '../lib/watch.svelte';
  // Says for as long as it lasts that this session is being measured.
  let now = $state(Date.now());
  $effect(() => { if (watch.since === null) return; const t = setInterval(() => (now = Date.now()), 1000); return () => clearInterval(t); });
  const s = $derived(watch.since === null ? 0 : Math.max(0, Math.floor((now - watch.since) / 1000)));
</script>

{#if watch.since !== null || watch.busy}
  <div class="pill" role="status">
    <i></i><span>{watch.busy ? 'Writing the report' : `Measuring ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`}</span>
    {#if !watch.busy}<button onclick={() => watch.stop()}>Stop and save</button>{/if}
  </div>
{:else if watch.last}
  <div class="pill" role="status"><span class="path">{watch.last.includes('REPORT') ? `Report saved: ${watch.last}` : watch.last}</span><button onclick={() => (watch.last = '')}>Close</button></div>
{/if}

<style>
  .pill { position: fixed; right: 16px; bottom: 112px; z-index: 90; display: flex; align-items: center; gap: 10px; max-width: min(720px, 92vw); padding: 5px 6px 5px 14px; border-radius: 99px; background: #161616; color: #fff; font-size: 13px; box-shadow: 0 4px 18px #0006; font-variant-numeric: tabular-nums; }
  i { flex: none; width: 8px; height: 8px; border-radius: 50%; background: #ff5a4d; }
  .path { overflow-wrap: anywhere; user-select: text; padding: 4px 0; }
  button { flex: none; padding: 5px 12px; border-radius: 99px; background: #fff; color: #111; font-weight: 650; }
</style>
