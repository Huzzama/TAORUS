// The page, drawn a second time for the glass: its ground, and what carries `data-lens`.
//   data-lens="text"     one line of large words
//   data-lens="picture"  a picture; its address stands in `data-src`
//   data-lens="canvas"   a canvas
//   data-lens="fill"     a plain field or a line
// Only what the glass may stand on is marked. Everything else is seen through the clear middle of a pane.
import { readable } from '../../media/shelf.svelte';

type Held = CanvasImageSource & { width: number; height: number };
const pictures = new Map<string, Held | null>(), MOST = 40;
let sheet: HTMLCanvasElement | null = null;

/** A picture that the glass may draw. It is asked once. `then`: it has come. */
function picture(url: string, then: () => void): Held | null {
  const known = pictures.get(url);
  if (known !== undefined) return known;
  pictures.set(url, null);
  if (pictures.size > MOST) { const old = pictures.keys().next().value!, was = pictures.get(old); if (was && 'close' in was) (was as ImageBitmap).close(); pictures.delete(old); }
  readable(url).then((i) => createImageBitmap(i, { resizeWidth: 480, resizeQuality: 'medium' })).then((b) => { if (pictures.has(url)) { pictures.set(url, b); then(); } else b.close(); }, () => {});
  return null;
}
/** Like `object-fit: cover`. */
function cover(c: CanvasRenderingContext2D, i: Held, x: number, y: number, w: number, h: number, top = 0.5) {
  const k = Math.max(w / i.width, h / i.height), sw = w / k, sh = h / k;
  c.drawImage(i, (i.width - sw) / 2, (i.height - sh) * top, sw, sh, x, y, w, h);
}
export function mirror(root: HTMLElement, ground: string, w: number, h: number, then: () => void): HTMLCanvasElement {
  sheet ??= document.createElement('canvas');
  const k = Math.min(1, 1700 / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k);
  if (sheet.width !== W || sheet.height !== H) { sheet.width = W; sheet.height = H; }
  const c = sheet.getContext('2d', { alpha: false })!;
  c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = ground; c.fillRect(0, 0, w, h);
  for (const el of root.querySelectorAll<HTMLElement>('[data-lens]')) {
    // A page that leaves, or that lies under the player, is not what stands behind the glass.
    if (el.closest('[inert]')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || r.bottom < -60 || r.top > h + 60 || r.right < -60 || r.left > w + 60) continue;
    const kind = el.dataset.lens;
    if (kind === 'canvas') c.drawImage(el as HTMLCanvasElement, r.left, r.top, r.width, r.height);
    else if (kind === 'picture') { const i = el.dataset.src && picture(el.dataset.src, then); if (i) cover(c, i, r.left, r.top, r.width, r.height, Number(el.dataset.top ?? 0.5)); }
    else if (kind === 'fill') { c.fillStyle = getComputedStyle(el).backgroundColor; c.fillRect(r.left, r.top, r.width, r.height); }
    else {
      const s = getComputedStyle(el), stretch = { '125%': 'expanded ', '75%': 'condensed ' }[s.fontStretch] ?? '';
      c.font = `${s.fontWeight} ${stretch}${s.fontSize} ${s.fontFamily}`; c.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing; c.fillStyle = s.color;
      const t = el.textContent ?? '', m = c.measureText(t), y = r.top + (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
      // WebKit does not know wide and narrow letters here, so the line is drawn as wide as it stands on the page.
      const k = m.width > 1 ? r.width / m.width : 1;
      c.save(); c.translate(r.left, y); if (Math.abs(k - 1) > 0.02) c.scale(k, 1); c.fillText(t, 0, 0); c.restore();
    }
  }
  return sheet;
}
export function forget() { for (const p of pictures.values()) if (p && 'close' in p) (p as ImageBitmap).close(); pictures.clear(); sheet = null; }
