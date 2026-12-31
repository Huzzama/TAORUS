// Shows only the moving picture of the official page, so that TAORUS can put
// it inside its own window. Nothing is copied: the page's own player stays in
// place in the document, and everything else on the page is hidden with CSS.
// Adverts stay visible and keep their own buttons.
import type { Gesture } from '../../shared';
import { BridgeError, until } from './runtime';

export interface Picture {
  /** The element that fills the stage. */
  box: HTMLElement;
  /** What stays visible inside it. The box itself when left out. */
  keep?: string;
  /** An advert is showing, so clicks belong to it. */
  advert: boolean;
}

const STYLE = `
html[data-taorus-stage], html[data-taorus-stage] body { background: #000 !important; overflow: hidden !important; }
html[data-taorus-stage] body * { visibility: hidden !important; }
html[data-taorus-stage] [data-taorus-path] { transform: none !important; translate: none !important; scale: none !important; filter: none !important; backdrop-filter: none !important; perspective: none !important;
  contain: none !important; content-visibility: visible !important; container-type: normal !important; clip-path: none !important; mask: none !important; will-change: auto !important; opacity: 1 !important; overflow: visible !important; position: static !important; animation: none !important; transition: none !important; }
html[data-taorus-stage] [data-taorus-path="hidden"] { display: block !important; }
html[data-taorus-stage] [data-taorus-box] { position: fixed !important; inset: 0 auto auto 0 !important; width: 100vw !important; height: var(--taorus-height, 100vh) !important; max-width: none !important; max-height: none !important; min-width: 0 !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; background: #000 !important; z-index: 2147483647 !important; transform: none !important; opacity: 1 !important; }
html[data-taorus-stage] [data-taorus-keep] { visibility: visible !important; }
html[data-taorus-stage] video[data-taorus-keep] { position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important; object-fit: contain !important; transform: none !important; opacity: 1 !important; }
html[data-taorus-stage] video[data-taorus-box] { position: fixed !important; inset: 0 auto auto 0 !important; width: 100vw !important; height: var(--taorus-height, 100vh) !important; }
html[data-taorus-stage="quiet"], html[data-taorus-stage="quiet"] * { cursor: none !important; }
`;

let read: () => Picture | null = () => null;
let tell: (gesture: Gesture) => void = () => {};
let on = false, box: HTMLElement | null = null;

const MARKS = ['data-taorus-path', 'data-taorus-box', 'data-taorus-keep'];
function clean() {
  for (const m of MARKS) document.querySelectorAll(`[${m}]`).forEach((e) => e.removeAttribute(m));
}

/** Marks what stays visible. Runs again whenever the page swaps its player. */
export function refresh() {
  const p = on ? read() : null;
  if (!p) return;
  const kept = p.keep ? [...p.box.querySelectorAll<HTMLElement>(p.keep)] : [p.box];
  if (box === p.box && p.box.isConnected && p.box.hasAttribute('data-taorus-box') && kept.every((e) => e.hasAttribute('data-taorus-keep'))) return;
  clean();
  box = p.box;
  p.box.setAttribute('data-taorus-box', '');
  kept.forEach((e) => e.setAttribute('data-taorus-keep', ''));
  // Every wrapper on the way gives up its own position and size, or the picture would be measured against it.
  const flatten = (from: HTMLElement | null, to: Element | null) => {
    for (let e = from; e && e !== to; e = e.parentElement) e.setAttribute('data-taorus-path', getComputedStyle(e).display === 'none' ? 'hidden' : '');
  };
  flatten(p.box.parentElement, document.body);
  kept.filter((e) => e !== p.box && e.tagName === 'VIDEO').forEach((e) => flatten(e.parentElement, p.box));
}

export async function stage(show: boolean, height: number): Promise<void> {
  const root = document.documentElement;
  if (!show) {
    on = false;
    box = null;
    root.removeAttribute('data-taorus-stage');
    root.style.removeProperty('--taorus-height');
    clean();
    dispatchEvent(new Event('resize'));
    return;
  }
  if (height > 0) root.style.setProperty('--taorus-height', `${Math.round(height)}px`);
  if (on) return refresh();
  await until(read, 6000, 'The picture').catch(() => { throw new BridgeError('notReady', 'There is no picture to show yet.'); });
  if (!document.getElementById('taorus-stage')) {
    const style = document.createElement('style');
    style.id = 'taorus-stage';
    style.textContent = STYLE;
    (document.head ?? root).append(style);
  }
  on = true;
  refresh();
  root.setAttribute('data-taorus-stage', '');
  dispatchEvent(new Event('resize'));
}

const KEYS: Record<string, Gesture> = { ' ': 'toggle', k: 'toggle', f: 'fullscreen', Escape: 'exit', ArrowLeft: 'back', ArrowRight: 'ahead', m: 'mute' };

/** Clicks and keys on the picture mean what they mean in TAORUS, not on the hidden page. */
export function watch(picture: () => Picture | null, send: (gesture: Gesture) => void) {
  read = picture;
  tell = send;
  const mine = (e: Event) => {
    // Only real input, and never on an advert.
    if (!on || !e.isTrusted || read()?.advert) return false;
    e.preventDefault();
    e.stopImmediatePropagation();
    return true;
  };
  let click = 0, moved = 0, quiet = 0;
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'contextmenu', 'keyup', 'keypress', 'wheel']) addEventListener(type, mine, { capture: true, passive: false });
  addEventListener('click', (e) => {
    if (!mine(e)) return;
    clearTimeout(click);
    // The second click of a double click must not pause as well.
    if (e.detail < 2) click = window.setTimeout(() => tell('toggle'), 240);
  }, true);
  addEventListener('dblclick', (e) => { if (mine(e)) { clearTimeout(click); tell('fullscreen'); } }, true);
  addEventListener('keydown', (e) => {
    const g = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (mine(e) && g && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) tell(g);
  }, true);
  addEventListener('mousemove', (e) => {
    if (!on || !e.isTrusted) return;
    const root = document.documentElement;
    root.setAttribute('data-taorus-stage', '');
    clearTimeout(quiet);
    quiet = window.setTimeout(() => { if (on && !read()?.advert) root.setAttribute('data-taorus-stage', 'quiet'); }, 2600);
    if (Date.now() - moved < 400) return;
    moved = Date.now();
    tell('move');
  }, true);
}
