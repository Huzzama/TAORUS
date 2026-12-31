// Shared elements across profiles. An element marked `data-stage="artwork"`
// keeps its identity when one profile replaces another: it starts where the
// old one was and springs to its new place, while the music goes on.
import { tick } from 'svelte';

export type SlotId = 'artwork' | 'title' | 'transport' | 'progress' | 'search' | 'navigation' | 'brand';

/** How heavy a profile feels. */
export interface Motion { stiffness: number; damping: number; }

/** A damped spring from 0 to 1, sampled for the browser's own animation engine. */
export function spring({ stiffness, damping }: Motion): { easing: string; duration: number } {
  const dt = 1 / 120, points: number[] = [];
  let x = 0, v = 0;
  for (let i = 0; i < 480; i++) {
    v += (stiffness * (1 - x) - damping * v) * dt;
    x += v * dt;
    points.push(x);
    if (Math.abs(1 - x) < 0.001 && Math.abs(v) < 0.01) break;
  }
  const step = Math.max(1, Math.floor(points.length / 40));
  const samples = points.filter((_, i) => i % step === 0).map((p) => p.toFixed(4));
  return { easing: `linear(0, ${samples.join(', ')}, 1)`, duration: points.length * dt * 1000 };
}

const visible = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth ? r : null;
};

function measure() {
  const found = new Map<string, DOMRect>();
  for (const el of document.querySelectorAll<HTMLElement>('[data-stage]')) {
    const r = visible(el);
    if (r) found.set(el.dataset.stage!, r);
  }
  return found;
}

/** Runs a change of layout and carries the shared elements across it. */
export async function restage(change: () => void, motion: Motion, still: boolean): Promise<void> {
  const before = measure();
  change();
  await tick();
  if (still || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { easing, duration } = spring(motion);
  for (const el of document.querySelectorAll<HTMLElement>('[data-stage]')) {
    const from = before.get(el.dataset.stage!), to = visible(el);
    if (!from || !to) continue;
    const dx = from.left - to.left, dy = from.top - to.top;
    // Artwork may change size. Text only travels, because stretched letters look broken.
    const scale = el.dataset.stage === 'artwork' ? `scale(${from.width / to.width}, ${from.height / to.height})` : '';
    if (!scale && Math.abs(dx) + Math.abs(dy) < 2) continue;
    el.animate([{ transform: `translate(${dx}px, ${dy}px) ${scale}`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration, easing });
  }
}
