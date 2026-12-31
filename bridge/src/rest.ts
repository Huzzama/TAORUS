// The official page is out of sight almost all the time, but the web view does
// not know that and goes on drawing it: moving banners are decoded and lists are
// laid out for nobody. This lets the page rest while nobody sees it. The player,
// its sound and everything a bridge asks for go on as before.
const ATTRIBUTE = 'data-taorus-rest';
const STYLE = `
html[${ATTRIBUTE}="deep"]:not([data-taorus-stage]) body { content-visibility: hidden !important; }
`;

let resting = false, deep = false;
const stopped = new Set<HTMLVideoElement>();

/** A silent loop is decoration. A song or a music video is never one. */
const decorative = (v: HTMLVideoElement) => v.muted && v.loop && !v.closest('[data-taorus-box]');

/** Runs with every report, because pages add such pictures later. */
export function settle() {
  if (!resting) return;
  for (const v of document.querySelectorAll('video')) if (!v.paused && decorative(v)) { v.pause(); stopped.add(v); }
}

/** `thorough` is for pages whose bridge does not need them to be laid out. */
export function rests(thorough: boolean) { deep = thorough; }

export function rest(on: boolean) {
  resting = on;
  const root = document.documentElement;
  if (on) {
    if (!document.getElementById('taorus-rest')) {
      const style = document.createElement('style');
      style.id = 'taorus-rest';
      style.textContent = STYLE;
      (document.head ?? root).append(style);
    }
    root.setAttribute(ATTRIBUTE, deep ? 'deep' : '');
    settle();
    return;
  }
  root.removeAttribute(ATTRIBUTE);
  for (const v of stopped) if (v.isConnected) void v.play().catch(() => {});
  stopped.clear();
  // Lists that load what can be seen look again.
  dispatchEvent(new Event('resize'));
}
