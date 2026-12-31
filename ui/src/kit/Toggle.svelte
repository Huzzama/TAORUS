<script lang="ts">
  // One setting that is on or off. While the service decides, it cannot be pressed again.
  let { label, detail = '', on, busy = false, onchange }: { label: string; detail?: string; on: boolean; busy?: boolean; onchange: (on: boolean) => void } = $props();
</script>

<label class="row">
  <span class="words"><span class="name">{label}</span>{#if detail}<span class="detail">{detail}</span>{/if}</span>
  <input type="checkbox" role="switch" checked={on} disabled={busy} onchange={(e) => { const to = e.currentTarget.checked; e.currentTarget.checked = on; onchange(to); }} />
</label>

<style>
  input { appearance: none; flex: none; width: 42px; height: 24px; margin: 0; border-radius: 12px; background: var(--off, var(--t6, #3a3937)); position: relative; transition: background 140ms; cursor: pointer; }
  input::after { content: ''; position: absolute; top: 4px; left: 4px; width: 16px; height: 16px; border-radius: 50%; background: var(--knob-off, var(--t-soft, #a3a09b)); transition: translate 140ms, background 140ms; }
  input:checked { background: var(--on, #f3f1ec); }
  input:checked::after { translate: 18px 0; background: var(--knob, #111); }
  input:disabled { opacity: 0.5; }
</style>
