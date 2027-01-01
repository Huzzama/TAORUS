// Asks for shapes and keeps them while the profile is worn. Each is made once.
import type { Shape } from './forge';
import type { Name } from './objects';

const made = new Map<Name, Promise<Shape>>(), waiting = new Map<Name, (s: Shape) => void>();
let worker: Worker | null = null, broken = false, idle = 0;

/** Where a worker cannot run, the shape is made here. The window then stands still for a moment, once. */
async function here(name: Name): Promise<Shape> { const { MAKE } = await import('./objects'); await new Promise((r) => setTimeout(r)); return MAKE[name](); }
function fallBack() { broken = true; worker?.terminate(); worker = null; for (const [n, give] of waiting) void here(n).then(give); waiting.clear(); }
function ask(name: Name): Promise<Shape> {
  if (broken) return here(name);
  return new Promise((give) => {
    waiting.set(name, give);
    clearTimeout(idle);
    try {
      if (!worker) {
        worker = new Worker(new URL('./smithy.worker.ts', import.meta.url), { type: 'module' });
        worker.onerror = fallBack;
        worker.onmessage = ({ data }: MessageEvent<{ name: Name; shape: Shape }>) => {
          waiting.get(data.name)?.(data.shape);
          waiting.delete(data.name);
          // It needs much memory while it works and none afterwards.
          if (!waiting.size) idle = window.setTimeout(() => { worker?.terminate(); worker = null; }, 4000);
        };
      }
      worker.postMessage(name);
    } catch { fallBack(); }
  });
}
export function shape(name: Name): Promise<Shape> {
  let s = made.get(name);
  if (!s) { s = ask(name); made.set(name, s); }
  return s;
}
export function forget() { made.clear(); waiting.clear(); clearTimeout(idle); worker?.terminate(); worker = null; }
