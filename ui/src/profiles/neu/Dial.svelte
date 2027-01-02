<script lang="ts">
  // A knob that is turned. The pointer leads it around, the wheel and the arrow keys move it a little.
  let { value, max, label, text, onchange }: { value: number; max: number; label: string; text?: string; live?: boolean; onchange: (v: number) => void } = $props();
  const SPAN = 270, DOTS = 15, part = $derived(max > 0 ? Math.min(1, Math.max(0, value / max)) : 0);
  let box: HTMLElement, input: HTMLInputElement, turns = $state(false), pressed = $state(false);
  const to = (v: number) => onchange(Math.min(max, Math.max(0, v)));
  function follow(e: PointerEvent) {
    const r = box.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    if (Math.hypot(x, y) < 5) return;
    let a = (Math.atan2(x, -y) * 180) / Math.PI;
    // Below, between its two ends, it stays at the end where it is.
    if (Math.abs(a) > SPAN / 2) a = (part > 0.5 ? 1 : -1) * (SPAN / 2);
    const next = (a + SPAN / 2) / SPAN;
    if (turns && Math.abs(next - part) > 0.6) return;
    to(next * max);
  }
  // Listened to by hand, because a page may not stop a wheel that it only watches.
  $effect(() => { const turn = (e: WheelEvent) => { e.preventDefault(); to(value - Math.sign(e.deltaY) * max * 0.04); }; box.addEventListener('wheel', turn, { passive: false }); return () => box.removeEventListener('wheel', turn); });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<span class={['dial', { turns, pressed }]} bind:this={box} style:--turn="{(part - 0.5) * SPAN}deg" title="{label}: {text}"
  onpointerdown={(e) => { if (e.button) return; e.preventDefault(); input.focus({ preventScroll: true }); pressed = true; box.setPointerCapture(e.pointerId); follow(e); turns = true; }} onpointermove={(e) => { if (turns) follow(e); }} onpointerup={() => (turns = false)} onpointercancel={() => (turns = false)} onlostpointercapture={() => (turns = false)}>
  {#each { length: DOTS } as _, n}<i class={['dot', { lit: part > 0 && n / (DOTS - 1) <= part + 0.01 }]} style:rotate="{(n / (DOTS - 1) - 0.5) * SPAN}deg"></i>{/each}
  <i class="body"></i><i class="mark"></i>
  <input bind:this={input} type="range" min="0" {max} step="any" {value} aria-label={label} aria-valuetext={text} oninput={(e) => to(e.currentTarget.valueAsNumber)} onblur={() => (pressed = false)}
    onkeydown={(e) => { pressed = false; const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (!by) return; e.preventDefault(); to(value + by * max * 0.05); }} />
</span>

<style>
  .dial { position: relative; display: block; flex: none; width: 74px; height: 74px; border-radius: 50%; touch-action: none; cursor: grab; } .turns { cursor: grabbing; }
  input { position: absolute; inset: 0; margin: 0; width: 100%; height: 100%; opacity: 0; pointer-events: none; }
  .dot { position: absolute; left: 50%; top: 0; width: 4px; height: 37px; margin-left: -2px; transform-origin: 50% 100%; } .dot::before { content: ''; display: block; width: 4px; height: 4px; border-radius: 50%; background: color-mix(in srgb, var(--ink) 30%, var(--ground)); } .lit::before { background: var(--lamp); box-shadow: 0 0 5px color-mix(in srgb, var(--lamp) 70%, transparent); }
  .body { position: absolute; inset: 11px; border-radius: 50%; background: var(--dome); box-shadow: var(--up); }
  .mark { position: absolute; inset: 11px; rotate: var(--turn); } .mark::before { content: ''; position: absolute; left: 50%; top: 6px; width: 8px; height: 8px; margin-left: -4px; border-radius: 50%; background: var(--lamp); box-shadow: inset 1px 1px 2px #0006; }
  .dial:not(.pressed):has(:focus-visible) { outline: 2px solid var(--ink); outline-offset: 3px; }
</style>
