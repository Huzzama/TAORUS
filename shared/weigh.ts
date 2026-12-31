// How heavy a page is, as numbers only: how many pictures, films and canvases it
// holds and how much they take unpacked. Never what they show or where they come from.
import type { Weight } from './types/Weight';

const MB = 1024 * 1024;

export function weigh(doc: Document = document): Weight {
  const w = { nodes: 0, pictures: 0, pictureMb: 0, films: 0, filmMb: 0, playing: 0, canvases: 0, canvasMb: 0, frames: 0, moving: 0 };
  const seen = new Set<string>();
  const visit = (root: Document | ShadowRoot) => {
    for (const el of root.querySelectorAll<HTMLElement>('*')) {
      w.nodes++;
      if (el.shadowRoot) visit(el.shadowRoot);
      if (el instanceof HTMLImageElement) {
        // The same picture twice is unpacked once.
        if (!el.naturalWidth || seen.has(el.currentSrc)) continue;
        seen.add(el.currentSrc);
        w.pictures++; w.pictureMb += (el.naturalWidth * el.naturalHeight * 4) / MB;
      } else if (el instanceof HTMLVideoElement) {
        w.films++; w.filmMb += (el.videoWidth * el.videoHeight * 1.5) / MB;
        if (!el.paused) w.playing++;
      } else if (el instanceof HTMLCanvasElement) { w.canvases++; w.canvasMb += (el.width * el.height * 4) / MB; }
      else if (el instanceof HTMLIFrameElement) w.frames++;
    }
  };
  visit(doc);
  try { w.moving = doc.getAnimations().filter((a) => a.playState === 'running').length; } catch { /* Not offered here. */ }
  for (const k of ['pictureMb', 'filmMb', 'canvasMb'] as const) w[k] = Math.round(w[k]);
  return w;
}
