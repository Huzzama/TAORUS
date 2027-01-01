<script lang="ts">
  // A native range input, so keyboard and screen readers work, with a track
  // drawn from profile tokens. The value is sent when the person lets go.
  let { value, max, label, live = false, down = false, disabled = false, text, onchange }: {
    value: number; max: number; label: string; live?: boolean; /** It stands, and begins at the top. */ down?: boolean; disabled?: boolean; text?: string; onchange: (v: number) => void;
  } = $props();
  let held = $state<number | null>(null);
  const shown = $derived(held ?? value);
  const part = $derived(max > 0 ? Math.min(1, shown / max) : 0);
</script>

<span class={['slider', { disabled, down }]} style:--part={part}>
  <input
    type="range" min="0" {max} step="any" value={shown} {disabled} aria-label={label} aria-valuetext={text}
    oninput={(e) => { held = e.currentTarget.valueAsNumber; if (live) onchange(held); }}
    onchange={(e) => { onchange(e.currentTarget.valueAsNumber); held = null; }}
    onkeydown={(e) => {
      const by = { ArrowLeft: -1, ArrowDown: down ? 1 : -1, ArrowRight: 1, ArrowUp: down ? -1 : 1 }[e.key];
      if (!by) return;
      e.preventDefault();
      onchange(Math.min(max, Math.max(0, value + by * (max > 1 ? 5 : 0.05))));
    }}
  />
</span>

<style>
  .slider { display: flex; align-items: center; position: relative; height: 24px; width: 100%; --h: var(--slider-height, 3px); }
  .slider::before, .slider::after { content: ''; position: absolute; left: 0; height: var(--h); border-radius: var(--slider-radius, 99px); pointer-events: none; }
  .slider::before { width: 100%; background: var(--slider-rest, #ffffff33); }
  .slider::after { width: calc(var(--part) * 100%); background: var(--slider-fill, currentColor); }
  .down { flex-direction: column; width: 24px; height: 100%; }
  .down::before, .down::after { left: auto; top: 0; width: var(--h); height: 100%; } .down::after { height: calc(var(--part) * 100%); }
  .down input { writing-mode: vertical-lr; }
  input { position: relative; z-index: 1; width: 100%; height: 100%; margin: 0; background: none; appearance: none; cursor: pointer; }
  input::-webkit-slider-thumb { appearance: none; width: 12px; height: 12px; border-radius: 50%; background: var(--slider-fill, currentColor); transform: scale(0); transition: transform 120ms ease-out; }
  .slider:hover input::-webkit-slider-thumb, input:focus-visible::-webkit-slider-thumb { transform: scale(1); }
  .disabled { opacity: 0.45; }
  .disabled input { cursor: default; }
  .disabled:hover input::-webkit-slider-thumb { transform: scale(0); }
</style>
