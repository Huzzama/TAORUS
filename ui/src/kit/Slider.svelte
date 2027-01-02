<script lang="ts">
  // A bar that is pulled. What is drawn follows the pointer at once; the value is sent when the person lets go, or
  // all the time where it is `live`. Escape, another window or a lost pointer gives back what was there before.
  // Under it lies a native range input, so the keyboard and screen readers work.
  let { value, max, label, live = false, down = false, disabled = false, text, tip, onhold, onchange }: {
    value: number; max: number; label: string; live?: boolean; /** It stands, and begins at the top. */ down?: boolean; disabled?: boolean; text?: string;
    /** What the small sign above the pointer says while it is pulled. Without it there is no sign. */ tip?: (v: number) => string;
    /** Hears where it is held, and null when it is let go. */ onhold?: (v: number | null) => void; onchange: (v: number) => void;
  } = $props();
  let held = $state<number | null>(null), eases = $state(false), box: HTMLElement, input: HTMLInputElement, sign = $state<HTMLElement>(), at = $state({ x: 0, y: 0 });
  let before = 0, moved = false, later = 0, pressed = $state(false);
  const shown = $derived(held ?? value), part = $derived(max > 0 ? Math.min(1, Math.max(0, shown / max)) : 0);
  /** A jump to a far place is a short glide. What follows the pointer has none. */
  function glide() { eases = true; clearTimeout(later); later = window.setTimeout(() => (eases = false), 160); }
  function hold(v: number | null) { held = v; onhold?.(v); }
  function follow(e: PointerEvent) {
    const r = box.getBoundingClientRect(), t = Math.min(1, Math.max(0, down ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width));
    at = down ? { x: r.left + r.width / 2, y: r.top + r.height * t } : { x: r.left + r.width * t, y: r.top + r.height / 2 };
    hold(t * max);
    if (live) onchange(t * max);
  }
  function press(e: PointerEvent) {
    if (disabled || e.button !== 0) return;
    e.preventDefault(); input.focus({ preventScroll: true }); box.setPointerCapture(e.pointerId);
    before = value; moved = false; pressed = true; glide(); follow(e);
  }
  function pull(e: PointerEvent) { if (held === null) return; if (!moved) { moved = true; } else eases = false; follow(e); }
  function release() { if (held === null) return; const v = held; if (!live) onchange(v); hold(null); }
  function cancel() { if (held === null) return; glide(); hold(null); if (live) onchange(before); }
  $effect(() => () => { clearTimeout(later); if (held !== null) onhold?.(null); });
  $effect(() => { if (disabled) cancel(); });
  // In the top layer nothing can cut it off.
  $effect(() => { if (sign && !sign.matches(':popover-open')) sign.showPopover?.(); });
</script>

<svelte:window onblur={cancel} onkeydowncapture={(e) => { if (held !== null && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); } }} />
<!-- svelte-ignore a11y_no_static_element_interactions -->
<span bind:this={box} class={['slider', { disabled, down, eases, held: held !== null, pressed }]} style:--part={part} onpointerdown={press} onpointermove={pull} onpointerup={release} onpointercancel={cancel} onlostpointercapture={cancel}>
  <input
    bind:this={input} type="range" min="0" {max} step="any" value={shown} {disabled} aria-label={label} aria-valuetext={text}
    oninput={(e) => onchange(e.currentTarget.valueAsNumber)}
    onblur={() => (pressed = false)}
    onkeydown={(e) => {
      pressed = false;
      const by = { ArrowLeft: -1, ArrowDown: down ? 1 : -1, ArrowRight: 1, ArrowUp: down ? -1 : 1 }[e.key];
      if (!by) return;
      e.preventDefault();
      onchange(Math.min(max, Math.max(0, value + by * (max > 1 ? 5 : 0.05))));
    }}
  /><i class="knob"></i>
  {#if tip && held !== null}<output bind:this={sign} popover="manual" class="tip" style:left="{at.x}px" style:top="{at.y}px">{tip(held) || '0:00'}</output>{/if}
</span>

<style>
  .slider { display: flex; align-items: center; position: relative; height: 24px; width: 100%; --h: var(--slider-height, 3px); --r: var(--slider-radius, 99px); touch-action: none; cursor: pointer; }
  .slider::before, .slider::after { content: ''; position: absolute; left: 0; width: 100%; height: var(--h); border-radius: var(--r); pointer-events: none; transition: scale 140ms ease-out; }
  .slider::before { background: var(--slider-rest, #ffffff33); }
  .slider::after { background: var(--slider-fill, currentColor); clip-path: inset(0 calc((1 - var(--part)) * 100%) 0 0 round var(--r)); }
  .held::before, .held::after { scale: 1 1.7; }
  .down { flex-direction: column; width: 24px; height: 100%; }
  .down::before, .down::after { left: auto; top: 0; width: var(--h); height: 100%; } .down::after { clip-path: inset(0 0 calc((1 - var(--part)) * 100%) 0 round var(--r)); } .down.held::before, .down.held::after { scale: 1.7 1; }
  input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; pointer-events: none; }
  .slider:not(.pressed):has(input:focus-visible) { outline: 2px solid currentColor; outline-offset: 3px; border-radius: 4px; }
  .knob { position: absolute; z-index: 1; left: calc(var(--part) * 100%); width: 12px; height: 12px; margin-left: -6px; border-radius: 50%; background: var(--slider-fill, currentColor); scale: 0; transition: scale 140ms ease-out; pointer-events: none; }
  .down .knob { left: auto; top: calc(var(--part) * 100%); margin: -6px 0 0; }
  .slider:hover .knob, input:focus-visible + .knob { scale: 1; } .held .knob { scale: 1.35; }
  .eases::after { transition: scale 140ms ease-out, clip-path 150ms ease-out; } .eases .knob { transition: scale 140ms ease-out, left 150ms ease-out, top 150ms ease-out; }
  .tip { position: fixed; inset: auto; margin: 0; padding: 4px 9px; border: 0; border-radius: var(--tip-radius, 6px); background: var(--tip-ground, #111114); color: var(--tip-ink, #fff); font-size: 13px; font-weight: 600; line-height: 1.3; font-variant-numeric: tabular-nums; translate: -50% calc(-100% - 15px); pointer-events: none; }
  .down .tip { translate: 20px -50%; }
  .disabled { opacity: 0.45; cursor: default; } .disabled .knob { scale: 0 !important; }
  @media (prefers-reduced-motion: reduce) { .eases::after, .eases .knob { transition: none; } }
</style>
