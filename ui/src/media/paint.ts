// Draws every printed part: sleeves, labels, booklet pages, posters. Plain
// canvas work from the album's own artwork, colours and facts. A line that the
// service did not give is left out, never filled in.
import type { Credit, Item, Lyrics } from '../../../shared';
import { clock } from '../lib/format';
import { VIRTUAL } from '../lib/virtual';
import type { Design } from './design';
import { ink, readable, shade } from './palette';
import { sides, type Release } from './release';
import type { Photo } from './photos';
import type { Page } from './story';

/** How a profile prints things. */
export interface Print { family: string; heavy: number; plain: number; tight: number }
/** A place on a printed page that does something when clicked. Sizes are parts of the page, from 0 to 1. */
export interface Spot { x: number; y: number; w: number; h: number; play: Item }
export interface Sheet { canvas: HTMLCanvasElement; spots: Spot[] }
export interface Sources { release: Release; design: Design; cover: ImageBitmap | null; print: Print;
  /** Paper and ink of the round label, when the sleeve's own would be lost against the record. */
  paper?: { ground: string; ink: string } }

type Ctx = CanvasRenderingContext2D;
const SOFT = 0.72;

function sheet(w: number, h: number, ground: string): [Sheet, Ctx] {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = canvas.getContext('2d')!;
  c.fillStyle = ground;
  c.fillRect(0, 0, w, h);
  c.textBaseline = 'alphabetic';
  return [{ canvas, spots: [] }, c];
}
function font(c: Ctx, p: Print, size: number, heavy = false) {
  c.font = `${heavy ? p.heavy : p.plain} ${size}px "${p.family}", system-ui, sans-serif`;
  if ('letterSpacing' in c) c.letterSpacing = `${heavy ? p.tight * size : 0}px`;
}
/** Fills a frame with part of a picture, without stretching it. */
function fill(c: Ctx, img: ImageBitmap, x: number, y: number, w: number, h: number, zoom = 1, at: [number, number] = [0.5, 0.5]) {
  const k = Math.max(w / img.width, h / img.height) * zoom, sw = w / k, sh = h / k;
  c.drawImage(img, (img.width - sw) * at[0], (img.height - sh) * at[1], sw, sh, x, y, w, h);
}
function clip(c: Ctx, text: string, width: number): string {
  if (c.measureText(text).width <= width) return text;
  let t = text;
  while (t.length > 1 && c.measureText(`${t}…`).width > width) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}
/** Breaks a text into lines. Scripts without spaces break between characters. */
function wrap(c: Ctx, text: string, width: number, most = Infinity): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/(?<=\s)|(?<=[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af])/)) {
    if (line && c.measureText((line + word).trimEnd()).width > width) { lines.push(line.trimEnd()); line = word; } else line += word;
  }
  if (line.trim()) lines.push(line.trimEnd());
  if (lines.length > most) { lines.length = most; lines[most - 1] = clip(c, `${lines[most - 1]}…`, width); }
  return lines.map((l) => clip(c, l, width));
}
/** The largest size at which a title fits in so many lines. Returns the height used. */
function title(c: Ctx, p: Print, text: string, x: number, y: number, width: number, biggest: number, most: number, draw = true): number {
  let size = biggest, lines: string[] = [];
  for (; size > 18; size *= 0.92) {
    font(c, p, size, true);
    lines = wrap(c, text, width);
    if (lines.length <= most && Math.max(...text.split(/\s+/).map((w) => c.measureText(w).width)) <= width) break;
  }
  font(c, p, size, true);
  lines = wrap(c, text, width, most);
  if (draw) lines.forEach((l, n) => c.fillText(l, x, y + size * (0.8 + n * 1.02)));
  return size * (0.8 + (lines.length - 1) * 1.02 + 0.22);
}
/** One calm line of facts: artist, year, label. */
const facts = (r: Release) => [r.artist, r.virtual && VIRTUAL, r.year && String(r.year), r.label].filter(Boolean).join('  ');

/** The track list. Rows become smaller when there are many, then run in columns. */
function tracks(s: Sheet, c: Ctx, { release, design, print }: Sources, box: { x: number; y: number; w: number; h: number }, now: string | null, colour = design.ink, accent = design.accent, clickable = true, first = 0) {
  const { width: W, height: H } = s.canvas, list = release.tracks;
  if (!list.length) return;
  const cols = list.length > 22 || (box.w > W * 0.7 && list.length > 14) ? 2 : 1, rows = Math.ceil(list.length / cols);
  const row = Math.min(box.h / rows, W * 0.064), size = Math.max(W * 0.0145, Math.min(row * 0.52, W * 0.031)), w = (box.w - (cols - 1) * W * 0.05) / cols;
  const shown = Math.min(list.length, cols * Math.max(1, Math.floor(box.h / Math.max(row, size * 1.35))));
  list.slice(0, shown).forEach((t, n) => {
    const x = box.x + Math.floor(n / rows) * (w + W * 0.05), y = box.y + (n % rows) * row, on = t.id === now;
    font(c, print, size, on);
    c.fillStyle = on ? accent : colour;
    c.globalAlpha = on ? 1 : SOFT;
    const time = clock(t.duration), tw = c.measureText(time).width, nw = size * 1.9;
    c.fillText(String(first + n + 1), x, y + row * 0.66);
    c.fillText(time, x + w - tw, y + row * 0.66);
    c.globalAlpha = 1;
    c.fillText(clip(c, t.title, w - nw - tw - size), x + nw, y + row * 0.66);
    if (clickable && t.play) s.spots.push({ x: x / W, y: y / H, w: w / W, h: row / H, play: t });
  });
}

/** A picture that is wide, such as a video's, stays whole and keeps its shape. The name stands under it, as on the sleeve of a mixtape. */
function still(c: Ctx, { release: r, design: d, print, cover }: Sources, w: number, h: number) {
  const m = w * 0.07, ph = ((w - 2 * m) * cover!.height) / cover!.width;
  c.fillStyle = d.ground; c.fillRect(0, 0, w, h);
  c.drawImage(cover!, m, m, w - 2 * m, ph);
  c.fillStyle = d.ink;
  const top = m + ph + m * 0.7, used = title(c, print, r.title, m, top, w - 2 * m, Math.min(w * 0.082, (h - top - m * 1.6) / 2.4), 2);
  font(c, print, w * 0.03); c.globalAlpha = SOFT;
  c.fillText(clip(c, r.artist, w - 2 * m), m, Math.min(h - m * 0.75, top + used + w * 0.045));
  c.globalAlpha = 1;
}

export function front(s: Sources, size = 1024): Sheet {
  const [out, c] = sheet(size, size, s.design.ground);
  if (s.cover && s.cover.width / s.cover.height > 1.25) { still(c, s, size, size); return out; }
  if (s.cover) { fill(c, s.cover, 0, 0, size, size); return out; }
  // No cover exists, so the name is the cover.
  const m = size * 0.08;
  s.design.colours.forEach((col, n) => { c.fillStyle = col; c.fillRect(0, size - (n + 1) * size * 0.045, size, size * 0.045); });
  c.fillStyle = s.design.ink;
  title(c, s.print, s.release.title, m, m, size - 2 * m, size * 0.17, 4);
  font(c, s.print, size * 0.04);
  c.globalAlpha = SOFT;
  c.fillText(clip(c, s.release.artist, size - 2 * m), m, size * 0.75);
  return out;
}

export function back(s: Sources, now: string | null, size = 1024): Sheet {
  const { release: r, design: d, print } = s, [out, c] = sheet(size, size, d.ground), m = size * 0.07;
  const foot = () => { font(c, print, size * 0.0165); c.fillStyle = d.ink; c.globalAlpha = SOFT; wrap(c, r.copyright ?? facts(r), size * 0.6, 2).forEach((l, n) => c.fillText(l, m, size - m + n * size * 0.022)); c.globalAlpha = 1; };
  if (d.back === 0) {
    c.fillStyle = d.ink;
    const h = title(c, print, r.title, m, m, size - 2 * m, size * 0.13, 2);
    font(c, print, size * 0.034); c.globalAlpha = SOFT; c.fillText(clip(c, r.artist, size - 2 * m), m, m + h + size * 0.045); c.globalAlpha = 1;
    tracks(out, c, s, { x: m, y: m + h + size * 0.1, w: size * 0.58, h: size * 0.8 - m - h }, now);
    if (s.cover) fill(c, s.cover, size * 0.72, size * 0.72, size * 0.21, size * 0.21);
  } else if (d.back === 1) {
    // A wide band in a main colour carries the name from bottom to top.
    const band = size * 0.24;
    c.fillStyle = d.colours[0]; c.fillRect(0, 0, band, size);
    c.save(); c.translate(band * 0.2, size - m); c.rotate(-Math.PI / 2); c.fillStyle = ink(d.colours[0]);
    title(c, print, r.title, 0, 0, size - 2 * m, band * 0.62, 1); c.restore();
    c.fillStyle = d.ink; font(c, print, size * 0.034, true); c.fillText(clip(c, r.artist, size - band - 2 * m), band + m, m + size * 0.03);
    tracks(out, c, s, { x: band + m, y: m + size * 0.08, w: size - band - 2 * m, h: size * 0.74 }, now);
    font(c, print, size * 0.0165); c.globalAlpha = SOFT; wrap(c, r.copyright ?? facts(r), size - band - 2 * m, 2).forEach((l, n) => c.fillText(l, band + m, size - m + n * size * 0.022));
    return out;
  } else if (d.back === 2) {
    // The colours of the cover as plain sheets of paper, laid over each other.
    d.colours.forEach((col, n) => { c.fillStyle = col; c.fillRect(0, n * size * 0.055, size, size * 0.055); });
    c.fillStyle = d.ink;
    const y = size * 0.22 + m * 0.6, h = title(c, print, r.title, m, y, size * 0.8, size * 0.09, 2);
    tracks(out, c, s, { x: m, y: y + h + size * 0.04, w: size - 2 * m, h: size * 0.84 - y - h }, now);
  } else {
    if (s.cover) fill(c, s.cover, 0, 0, size, size * 0.42, 1.8, d.crop); else { c.fillStyle = d.colours[1]; c.fillRect(0, 0, size, size * 0.42); }
    c.fillStyle = d.ink;
    const h = title(c, print, r.title, m, size * 0.42 + m * 0.6, size * 0.42, size * 0.075, 3);
    font(c, print, size * 0.026); c.globalAlpha = SOFT; c.fillText(clip(c, r.artist, size * 0.36), m, size * 0.42 + m * 0.6 + h + size * 0.035); c.globalAlpha = 1;
    tracks(out, c, s, { x: size * 0.5, y: size * 0.42 + m * 0.6, w: size * 0.5 - m, h: size * 0.46 }, now);
  }
  foot();
  return out;
}

/** The narrow side. `wide`: its width when it is 1024 long. */
export function spine(s: Sources, wide = 24): Sheet {
  const [out, c] = sheet(1024, wide, s.design.ground), size = 13 + wide * 0.13;
  c.fillStyle = s.design.ink;
  font(c, s.print, size, true);
  c.fillText(clip(c, [s.release.artist, s.release.title].filter(Boolean).join('   '), 980), 20, wide / 2 + size * 0.35);
  return out;
}

/** One page of a story, with where it comes from. */
function told(c: Ctx, { design: d, print }: Sources, p: Page, b: { x: number; y: number; w: number; h: number }, size: number) {
  c.fillStyle = d.ink;
  const h = title(c, print, p.heading, b.x, b.y, b.w, size * 0.05, 2), foot = size * 0.019;
  font(c, print, foot);
  // The sources come first, because they are what the text rests on.
  const cited = p.cited.slice(0, 3).flatMap((t) => wrap(c, t, b.w, 2)), notes = [...(cited.length ? [p.links ? 'Sources:' : 'The article names as sources:', ...cited, ...(p.cited.length > 3 ? [`and ${p.cited.length - 3} more`] : [])] : []), ...wrap(c, `${p.from}.`, b.w, 2)];
  const low = b.y + b.h - (notes.length - 1) * foot * 1.4;
  c.globalAlpha = SOFT; notes.forEach((l, n) => c.fillText(l, b.x, low + n * foot * 1.4)); c.globalAlpha = 1;
  const top = b.y + h + size * 0.03, room = low - foot * 2.4 - top;
  if (p.text) {
    let fs = size * 0.056, lines: string[] = [];
    for (; fs > size * 0.017; fs *= 0.95) { font(c, print, fs); lines = p.text.split('\n').flatMap((t, n) => [...(n ? [''] : []), ...wrap(c, t, b.w)]); if (lines.length * fs * 1.42 < room) break; }
    lines.slice(0, Math.floor(room / (fs * 1.42))).forEach((l, n) => c.fillText(l, b.x, top + fs + n * fs * 1.42));
    return;
  }
  // Rows: the job, then the names, over as many lines as they need.
  let fs = size * 0.034;
  const lay = () => p.rows.map((r) => { font(c, print, fs, true); return { role: r.role, names: wrap(c, r.names.join(r.names.some((n) => n.includes('(')) ? '; ' : ', '), b.w, 5) }; });
  let rows = lay();
  const tall = () => rows.reduce((s, r) => s + fs * (1.9 + r.names.length * 1.25), 0);
  while (tall() > room && fs > size * 0.017) { fs *= 0.95; rows = lay(); }
  let y = top;
  for (const r of rows) {
    const need = fs * (1.9 + r.names.length * 1.25);
    if (y + need > top + room + fs) break;
    font(c, print, fs * 0.8); c.globalAlpha = SOFT; c.fillText(r.role, b.x, y + fs * 0.8); c.globalAlpha = 1;
    font(c, print, fs, true); r.names.forEach((l, n) => c.fillText(l, b.x, y + fs * (2 + n * 1.25)));
    y += need;
  }
}

/** Inside, left: part of the cover, very large, with what the service says about the album. */
export function insideLeft(s: Sources & { artist?: ImageBitmap | null; stories?: Map<string, Page[]> }, credits: Credit[], now: string | null, size = 1024): Sheet {
  const { release: r, design: d, print } = s, [out, c] = sheet(size, size, d.colours[0]), m = size * 0.07;
  const song = r.tracks.length > 1 && r.tracks.find((t) => t.id === now);
  if (s.artist) fill(c, s.artist, 0, 0, size, size, 1, [0.5, 0.25]); else if (s.cover) fill(c, s.cover, 0, 0, size, size, 2.1, d.crop);
  const tale = s.stories?.get('')?.find((p) => p.text);
  if (tale) { const w = size * 0.6; c.fillStyle = d.ground; c.fillRect(size - w, 0, w, size); told(c, s, tale, { x: size - w + m * 0.7, y: m, w: w - m * 1.5, h: size - 2 * m }, size); return out; }
  const people = credits.slice(0, 7), words = !!r.about || people.length > 0;
  if (!words) return out;
  // The words stand on their own sheet, so they can be read on any picture.
  const w = size * 0.56;
  c.fillStyle = d.ground; c.fillRect(size - w, 0, w, size);
  const x = size - w + m * 0.8, room = w - m * 1.6;
  let y = m;
  c.fillStyle = d.ink;
  if (r.about) {
    font(c, print, size * 0.0225);
    const most = people.length ? 17 : 27;
    wrap(c, r.about.replace(/\n+From Wikipedia, CC [^\n]*$/, '').replace(/\s+/g, ' '), room, most).forEach((l) => { y += size * 0.0315; c.fillText(l, x, y); });
    y += size * 0.05;
  }
  // Services credit songs, not albums, so it says which song this is.
  if (people.length && song) { font(c, print, size * 0.027, true); c.fillText(clip(c, song.title, room), x, y + size * 0.03); y += size * 0.055; }
  for (const p of people) {
    if (y > size * 0.88) break;
    font(c, print, size * 0.0185); c.globalAlpha = SOFT; c.fillText(clip(c, p.role, room), x, y + size * 0.02); c.globalAlpha = 1;
    font(c, print, size * 0.0225, true); c.fillText(clip(c, p.names.join(', '), room), x, y + size * 0.05);
    y += size * 0.082;
  }
  return out;
}
/** Inside, right: the track list, large enough to use. */
export function insideRight(s: Sources, now: string | null, size = 1024): Sheet {
  const { release: r, design: d, print } = s, [out, c] = sheet(size, size, d.ground), m = size * 0.07;
  c.fillStyle = d.ink;
  const h = title(c, print, r.title, m, m, size - 2 * m, size * 0.075, 2);
  font(c, print, size * 0.026); c.globalAlpha = SOFT; c.fillText(clip(c, facts(r), size - 2 * m), m, m + h + size * 0.035); c.globalAlpha = 1;
  tracks(out, c, s, { x: m, y: m + h + size * 0.08, w: size - 2 * m, h: size * 0.86 - m - h }, now);
  return out;
}

/** The round paper in the middle of a record. */
export function recordLabel(s: Sources, side: 0 | 1, size = 512): Sheet {
  const { release: r, print } = s, d = s.paper ? { ...s.design, ...s.paper } : s.design, [out, c] = sheet(size, size, d.ground), mid = size / 2;
  if (d.label === 1) { c.fillStyle = d.colours[0]; c.fillRect(0, 0, size, mid); }
  else if (d.label === 2) { d.colours.forEach((col, n) => { c.strokeStyle = col; c.lineWidth = size * 0.022; c.beginPath(); c.arc(mid, mid, size * (0.485 - n * 0.022), 0, 7); c.stroke(); }); }
  else if (s.cover) { c.save(); c.beginPath(); c.rect(0, 0, size, size * 0.4); c.clip(); fill(c, s.cover, 0, 0, size, size * 0.4, 1.4, d.crop); c.restore(); }
  c.textAlign = 'center';
  c.fillStyle = d.ink;
  title(c, print, r.title, mid, size * 0.6, size * 0.66, size * 0.075, 2);
  font(c, print, size * 0.036); c.globalAlpha = SOFT;
  c.fillText(clip(c, r.artist, size * 0.6), mid, size * 0.82);
  c.fillText(clip(c, [r.label, r.year].filter(Boolean).join('  '), size * 0.42), mid, size * 0.89); c.globalAlpha = 1;
  if (side && !sides(r.tracks)[1].length) { font(c, print, size * 0.036); c.fillStyle = d.ink; c.fillText('Nothing on this side', mid, size * 0.53); }
  const top = d.label === 1 ? ink(d.colours[0]) : d.ink;
  if (sides(r.tracks)[1].length) { font(c, print, size * 0.05, true); c.fillStyle = d.label === 0 && s.cover ? d.ink : top; c.textAlign = 'left'; c.fillText(side ? 'B' : 'A', size * (d.label === 0 ? 0.1 : 0.2), size * (d.label === 0 ? 0.53 : 0.42)); }
  return out;
}

/** The printed side of a CD. Where nothing is printed the metal shows, so those parts stay clear. */
export function discPrint(s: Sources, size = 1024): Sheet {
  const { release: r, design: d, print } = s, [out, c] = sheet(size, size, d.ground), mid = size / 2, kind = (d.label + d.back) % 3;
  let on = d.ink;
  if (kind === 0 && s.cover) { fill(c, s.cover, 0, 0, size, size, 1.15); c.fillStyle = d.ground; c.fillRect(0, size * 0.66, size, size * 0.34); }
  else if (kind === 1) {
    // Bare metal with one printed band and large type.
    c.clearRect(0, 0, size, size); c.fillStyle = d.colours[0]; c.fillRect(0, size * 0.64, size, size * 0.14); on = '#171615';
  } else { d.colours.slice(1).forEach((col, n) => { c.fillStyle = col; c.beginPath(); c.arc(mid, mid, size * (0.5 - n * 0.045), 0, Math.PI * 2); c.arc(mid, mid, size * (0.468 - n * 0.045), Math.PI * 2, 0, true); c.fill(); }); }
  c.textAlign = 'center'; c.fillStyle = kind === 1 ? ink(d.colours[0]) : on;
  title(c, print, r.title, mid, size * (kind === 1 ? 0.675 : 0.7), size * (kind === 1 ? 0.76 : 0.66), size * 0.07, 1);
  c.fillStyle = on; font(c, print, size * 0.03, kind === 1);
  c.fillText(clip(c, r.artist, size * 0.56), mid, size * (kind === 1 ? 0.83 : 0.81));
  font(c, print, size * 0.02);
  c.fillText(clip(c, [r.label, r.year].filter(Boolean).join('  '), size * 0.44), mid, size * 0.865);
  if (r.copyright) { font(c, print, size * 0.0125); c.fillText(clip(c, r.copyright, size * 0.36), mid, size * 0.9); }
  return out;
}

/** The side of a CD that is read. Metal everywhere, with the name engraved around the middle, as pressing plants do. */
export function discBack(s: Sources, size = 1024): Sheet {
  const [out, c] = sheet(size, size, '#000'), text = [s.release.artist, s.release.title, s.release.year].filter(Boolean).join('   ').toUpperCase();
  c.clearRect(0, 0, size, size);
  font(c, s.print, size * 0.0135);
  c.fillStyle = '#4b4d50'; c.textAlign = 'center';
  const r = size * 0.1875, room = Math.PI * 2 * r * 0.8;
  let at = -Math.min(room, c.measureText(text).width * 1.25) / 2;
  c.translate(size / 2, size / 2);
  for (const ch of clip(c, text, room / 1.25)) { const w = c.measureText(ch).width * 1.25; c.save(); c.rotate((at + w / 2) / r); c.fillText(ch, 0, -r); c.restore(); at += w; }
  return out;
}

/** The label of a cassette, for one side. The window and the hubs are cut out by the shape itself. */
export function tapeLabel(s: Sources, side: 0 | 1, now: string | null): Sheet {
  const W = 1024, H = 640, { release: r, design: d, print } = s, [out, c] = sheet(W, H, d.ground);
  d.colours.forEach((col, n) => { c.fillStyle = col; c.fillRect(0, H * (0.68 + n * 0.055), W, H * 0.055); });
  if (d.label === 0 && s.cover) fill(c, s.cover, 0, H * 0.68, W, H * 0.22, 1, [0.5, d.crop[1]]);
  c.fillStyle = d.ink;
  font(c, print, H * 0.1, true); c.fillText(side ? 'B' : 'A', W * 0.06, H * 0.19);
  title(c, print, r.title, W * 0.15, H * 0.085, W * 0.78, H * 0.085, 1);
  font(c, print, H * 0.043); c.globalAlpha = SOFT;
  const own = sides(r.tracks)[side], playing = own.find((t) => t.id === now);
  if (!own.length) { c.fillText('Nothing on this side', W * 0.15, H * 0.235); c.globalAlpha = 1; return out; }
  c.fillText(clip(c, playing && r.kind !== 'single' ? playing.title : [r.artist, r.year].filter(Boolean).join('  '), W * 0.78), W * 0.15, H * 0.235);
  c.globalAlpha = 1;
  return out;
}
/** The card in a cassette case, seen from the front: cover above, names below. */
export function tapeCard(s: Sources): Sheet {
  const W = 700, H = 1080, { release: r, design: d, print } = s, [out, c] = sheet(W, H, d.ground);
  if (s.cover && s.cover.width / s.cover.height > 1.25) { still(c, s, W, H); return out; }
  if (s.cover) fill(c, s.cover, 0, 0, W, W); else { c.fillStyle = d.colours[0]; c.fillRect(0, 0, W, W); }
  c.fillStyle = d.ink;
  const h = title(c, print, r.title, 48, W + 48, W - 96, 84, 2);
  font(c, print, 34); c.globalAlpha = SOFT; c.fillText(clip(c, r.artist, W - 96), 48, W + 48 + h + 44);
  return out;
}

/** The back of the case: every song, large enough to read and to click. */
export function tapeBack(s: Sources, now: string | null): Sheet {
  const W = 700, H = 1080, m = 48, { release: r, design: d, print } = s, [out, c] = sheet(W, H, d.ground), band = 150;
  if (s.cover) fill(c, s.cover, 0, 0, W, band, 1, d.crop); else d.colours.forEach((col, n) => { c.fillStyle = col; c.fillRect((n * W) / 4, 0, W / 4, band); });
  c.fillStyle = d.ink;
  const h = title(c, print, r.title, m, band + 34, W - 2 * m, 58, 2);
  font(c, print, 26); c.globalAlpha = SOFT; c.fillText(clip(c, facts(r), W - 2 * m), m, band + 34 + h + 34); c.globalAlpha = 1;
  const y = band + h + 100;
  tracks(out, c, s, { x: m, y, w: W - 2 * m, h: H - y - 90 }, now);
  if (r.copyright) { font(c, print, 17); c.globalAlpha = SOFT; wrap(c, r.copyright, W - 2 * m, 2).forEach((l, n) => c.fillText(l, m, H - 52 + n * 22)); c.globalAlpha = 1; }
  return out;
}

/** The inside of that card: both sides of the tape, one under the other. */
export function tapeLining(s: Sources, now: string | null): Sheet {
  const W = 700, H = 1080, m = 48, { release: r, design: d, print } = s, [out, c] = sheet(W, H, d.ground), both = sides(r.tracks);
  both.forEach((own, n) => {
    if (!own.length) return;
    const y = n ? H / 2 : 0;
    c.fillStyle = d.ink; font(c, print, 54, true); c.fillText(n ? 'B' : 'A', m, y + m + 44);
    tracks(out, c, { ...s, release: { ...r, tracks: own } }, { x: m, y: y + m + 72, w: W - 2 * m, h: H / 2 - m * 2 - 60 }, now, d.ink, d.accent, true, n ? both[0].length : 0);
  });
  return out;
}

// The booklet. It has as many pages as there is something to print.

export type Leaf = { kind: 'cover' | 'art' | 'tracks' | 'credits' | 'about' | 'end' | 'blank' } | { kind: 'part'; of: 'album' | 'song' } | { kind: 'lyrics'; track: Item; part: number } | { kind: 'story'; page: Page; n: number };
/** The most lines of lyrics on a page. */
export const PARTS = 26;
/** How many lines go on each page. A song that needs more than one page fills them evenly, so that the last does not hold two lines. */
export const perPage = (lines: number) => Math.max(1, Math.ceil(lines / Math.max(1, Math.ceil(lines / PARTS))));
/** Which pages there are. Lyrics get a page per song at first, and more once their length is known. */
export function leaves(r: Release, credits: Credit[], lyrics: Map<string, Lyrics | null>, stories: Map<string, Page[]> = new Map(), now: string | null = null): Leaf[] {
  const out: Leaf[] = [{ kind: 'cover' }, { kind: 'art' }, { kind: 'tracks' }];
  if (r.about) out.push({ kind: 'about' });
  // First the album and then the song that plays, each beginning on a left page. A page with the
  // part's name fills a gap before it. Another song of the album changes only the second part.
  const tell = (of: 'album' | 'song', pages: Page[] = []) => {
    if (!pages.length) return;
    if (out.length % 2 === 0) out.push({ kind: 'part', of });
    pages.forEach((page, n) => out.push({ kind: 'story', page, n }));
  };
  if (r.tracks.length > 1) tell('album', stories.get(''));
  if (now) tell('song', stories.get(now));
  if (!r.virtual) for (const track of r.tracks) {
    const l = lyrics.get(track.id);
    // Null: asked, and there are none.
    if (l !== null) for (let part = 0; part < Math.max(1, Math.ceil((l?.lines.length ?? 0) / PARTS)); part++) out.push({ kind: 'lyrics', track, part });
  }
  if (credits.length) out.push({ kind: 'credits' });
  if (out.length % 2 === 0) out.push({ kind: 'blank' });
  out.push({ kind: 'end' });
  return out;
}
export function leafPage(s: Sources, leaf: Leaf, more: { credits: Credit[]; lyrics: Map<string, Lyrics | null>; now: string | null; line: number; number: number }, size = 900): Sheet {
  const { release: r, design: d, print } = s;
  if (leaf.kind === 'cover') return front(s, size);
  const [out, c] = sheet(size, size, leaf.kind === 'end' ? d.colours[0] : d.ground), m = size * 0.085;
  if (leaf.kind === 'art') { if (s.cover) fill(c, s.cover, 0, 0, size, size, 2.4, d.crop); else d.colours.forEach((col, n) => { c.fillStyle = col; c.fillRect(0, (n * size) / 4, size, size / 4); }); return out; }
  if (leaf.kind === 'end') { c.fillStyle = ink(d.colours[0]); font(c, print, size * 0.022); wrap(c, r.copyright ?? facts(r), size - 2 * m, 4).forEach((l, n) => c.fillText(l, m, size - m - size * 0.09 + n * size * 0.03)); return out; }
  c.fillStyle = d.ink;
  if (leaf.kind !== 'blank') { font(c, print, size * 0.02); c.globalAlpha = SOFT; c.textAlign = more.number % 2 ? 'left' : 'right'; c.fillText(String(more.number), more.number % 2 ? m : size - m, size - m * 0.6); c.globalAlpha = 1; c.textAlign = 'left'; }
  if (leaf.kind === 'part') {
    const song = leaf.of === 'song' && r.tracks.find((t) => t.id === more.now), on = ink(d.colours[0]);
    c.fillStyle = d.colours[0]; c.fillRect(0, 0, size, size); c.fillStyle = on;
    font(c, print, size * 0.03); c.globalAlpha = SOFT; c.fillText(song ? 'The song' : 'The album', m, m + size * 0.03); c.globalAlpha = 1;
    const name = song ? song.title : r.title, h = title(c, print, name, m, 0, size - 2 * m, size * 0.16, 4, false);
    title(c, print, name, m, size - m - h, size - 2 * m, size * 0.16, 4);
  } else if (leaf.kind === 'story') {
    const song = leaf.page.song && r.tracks.length > 1 && r.tracks.find((t) => t.id === leaf.page.song), y = song ? m + size * 0.045 : m;
    if (song) { font(c, print, size * 0.026); c.globalAlpha = SOFT; c.fillText(clip(c, song.title, size - 2 * m), m, m + size * 0.012); c.globalAlpha = 1; }
    told(c, s, leaf.page, { x: m, y, w: size - 2 * m, h: size - m * 1.25 - y - size * 0.02 }, size);
  } else if (leaf.kind === 'tracks') {
    const h = title(c, print, r.title, m, m, size - 2 * m, size * 0.085, 2);
    font(c, print, size * 0.028); c.globalAlpha = SOFT; c.fillText(clip(c, facts(r), size - 2 * m), m, m + h + size * 0.04); c.globalAlpha = 1;
    tracks(out, c, s, { x: m, y: m + h + size * 0.09, w: size - 2 * m, h: size * 0.8 - m - h }, more.now);
  } else if (leaf.kind === 'about') {
    // A short text is set large and a long one small, so that the page is used.
    const [, body, credit] = /^([\s\S]*?)(?:\n+(From Wikipedia, CC [^\n]*))?$/.exec(r.about)!, text = body.replace(/\s+/g, ' ').trim();
    if (credit) { font(c, print, size * 0.019); c.globalAlpha = SOFT; wrap(c, credit, size - 2 * m, 2).forEach((l, n) => c.fillText(l, m, size - m * 1.25 + n * size * 0.027)); c.globalAlpha = 1; }
    let fs = size * 0.062, lines: string[] = [];
    for (; fs > size * 0.024; fs *= 0.92) { font(c, print, fs); lines = wrap(c, text, size - 2 * m); if (lines.length * fs * 1.42 < size - 2.4 * m) break; }
    lines.slice(0, Math.floor((size - 2.4 * m) / (fs * 1.42))).forEach((l, n) => c.fillText(l, m, m + fs + n * fs * 1.42));
  } else if (leaf.kind === 'credits') {
    let y = m;
    const song = r.tracks.find((t) => t.id === more.now);
    if (song) { title(c, print, song.title, m, m, size - 2 * m, size * 0.045, 1); y += size * 0.09; }
    for (const p of more.credits.slice(0, 10)) {
      font(c, print, size * 0.022); c.globalAlpha = SOFT; c.fillText(clip(c, p.role, size - 2 * m), m, y + size * 0.02); c.globalAlpha = 1;
      font(c, print, size * 0.027, true); c.fillText(clip(c, p.names.join(', '), size - 2 * m), m, y + size * 0.052);
      y += size * 0.076;
    }
  } else if (leaf.kind === 'lyrics') {
    const l = more.lyrics.get(leaf.track.id), on = leaf.track.id === more.now;
    c.fillStyle = on ? d.accent : d.ink;
    title(c, print, leaf.track.title, m, m, size - 2 * m, size * 0.045, 1);
    c.fillStyle = d.ink;
    if (l === undefined) { font(c, print, size * 0.026); c.globalAlpha = SOFT; c.fillText('Loading lyrics', m, m + size * 0.12); }
    else {
      const all = l?.lines ?? [], per = perPage(all.length), rows = all.slice(leaf.part * per, (leaf.part + 1) * per);
      // One size of letters for the whole song, whichever page is open.
      const step = Math.min(size * 0.056, (size * 0.74) / Math.max(1, per));
      rows.forEach((x, n) => {
      const lit = on && leaf.part * per + n === more.line;
      font(c, print, step * 0.8, lit); c.fillStyle = lit ? d.accent : d.ink; c.globalAlpha = lit || more.line < 0 || !on ? 1 : SOFT;
      c.fillText(clip(c, x.text, size - 2 * m), m, m + size * 0.1 + n * step);
      });
    }
  }
  c.globalAlpha = 1;
  return out;
}

/** TAORUS's own poster: the whole cover, the names, and a line with the facts. The same for every album. */
export function poster(s: Sources): Sheet {
  const W = 960, H = 1280, { release: r, design: d, print } = s, [out, c] = sheet(W, H, d.ground), m = W * 0.07, w = W - 2 * m;
  if (s.cover) {
    // Whole and in its own shape, also when a service sends one that is not square.
    const k = Math.min(w / s.cover.width, w / s.cover.height), cw = s.cover.width * k, ch = s.cover.height * k;
    c.drawImage(s.cover, m + (w - cw) / 2, m + (w - ch) / 2, cw, ch);
  } else d.colours.forEach((col, n) => { c.fillStyle = col; c.fillRect(m + (n * w) / 4, m, w / 4, w); });
  c.fillStyle = d.ink; title(c, print, r.title, m, W + 4, w, 98, 2);
  c.fillStyle = d.ink; font(c, print, 26); c.fillText(clip(c, facts(r), w), m, H - m * 0.8);
  return out;
}

// The photobook: pictures, large, with a line that says whose they are.

export type Plate = { kind: 'cover' | 'end' | 'title' } | { kind: 'photo' | 'detail'; n: number };
/** A photograph and its pixels. Null: still on its way. */
export interface Shot { photo: Photo; img: ImageBitmap | null; failed?: boolean }
/** Which pages there are. Without photographs it is a book of the album's own artwork, and says so. */
export function plates(photos: number, cover: boolean): Plate[] {
  const out: Plate[] = [{ kind: 'cover' }, { kind: 'title' }];
  for (let n = 0; n < photos; n++) out.push({ kind: 'photo', n });
  // One more look at the artwork evens out the pages, and it is all there is when no photograph was found.
  if (cover) for (let n = 0; n < (photos ? 0 : 3); n++) out.push({ kind: 'detail', n });
  if (out.length % 2 === 0) out.push(cover ? { kind: 'detail', n: 3 } : { kind: 'title' });
  out.push({ kind: 'end' });
  return out;
}
export function platePage(s: Sources & { photos: Shot[] }, leaf: Plate, number: number, size = 1000): Sheet {
  const { release: r, design: d, print } = s, white = shade(d.ground, 0.95), dark = shade(d.ground, 0.13), [out, c] = sheet(size, size, white), m = size * 0.07;
  const line = (text: string, colour: string) => { font(c, print, size * 0.0175); c.fillStyle = colour; c.textAlign = number % 2 ? 'left' : 'right'; c.fillText(clip(c, text, size - 2 * m), number % 2 ? m : size - m, size - size * 0.03); c.textAlign = 'left'; };
  if (leaf.kind === 'cover') {
    // Bound in cloth of the cover's own colour, with a small picture let into it.
    const cloth = d.colours[0], a = size * 0.52;
    c.fillStyle = cloth; c.fillRect(0, 0, size, size);
    c.fillStyle = ink(cloth) === '#ffffff' ? '#ffffff0f' : '#0000000d'; c.fillRect(size * 0.045, 0, size * 0.006, size);
    if (s.cover) { c.fillStyle = '#0003'; c.fillRect((size - a) / 2 - 2, size * 0.17 - 2, a + 4, a + 4); fill(c, s.cover, (size - a) / 2, size * 0.17, a, a); }
    c.fillStyle = ink(cloth); c.textAlign = 'center';
    const h = title(c, print, r.title, size / 2, size * 0.75, size * 0.76, size * 0.062, 2);
    font(c, print, size * 0.024); c.globalAlpha = SOFT; c.fillText(clip(c, [r.artist, r.year].filter(Boolean).join('  '), size * 0.76), size / 2, size * 0.75 + h + size * 0.035); c.globalAlpha = 1;
    return out;
  }
  if (!('n' in leaf)) {
    const paper = leaf.kind === 'end' ? d.colours[0] : dark, on = ink(paper);
    c.fillStyle = paper; c.fillRect(0, 0, size, size); c.fillStyle = on;
    if (leaf.kind === 'end') return out;
    const h = title(c, print, r.title, m, 0, size - 2 * m, size * 0.12, 3, false);
    title(c, print, r.title, m, size - m - h, size - 2 * m, size * 0.12, 3);
    font(c, print, size * 0.026); c.fillText(clip(c, facts(r), size - 2 * m), m, m + size * 0.02);
    const note = !s.photos.length ? 'This book shows the album’s own artwork.' : s.photos.every((p) => p.photo.other) ? 'The photographs show the artist in other years.' : s.photos.every((p) => p.photo.other || p.photo.web?.relation === 'artist') ? 'The photographs show the artist, not certainly in the time of this album.' : '';
    if (note) { c.globalAlpha = SOFT; wrap(c, note, size - 2 * m, 2).forEach((l, n) => c.fillText(l, m, m + size * (0.065 + n * 0.036))); }
    return out;
  }
  if (leaf.kind === 'detail') {
    if (s.cover) fill(c, s.cover, 0, 0, size, size, [1, 2.3, 3.4, 1.7][leaf.n % 4], leaf.n === 1 ? [d.crop[0], 0.25] : leaf.n === 2 ? [1 - d.crop[0], 0.7] : d.crop);
    return out;
  }
  const p = s.photos[leaf.n];
  if (!p) return out;
  const credit = p.photo.scan ? `${p.photo.scan} of this release. Scan: Cover Art Archive. All rights stay with its makers.` : p.photo.web ? `Photograph: ${p.photo.web.host}. All rights stay with its owner.` : [p.photo.author, p.photo.year, p.photo.licence, 'Wikimedia Commons'].filter(Boolean).join(', ');
  if (!p.img) { c.fillStyle = dark; c.fillRect(0, 0, size, size); line(p.failed ? 'Unable to load this photograph.' : 'Loading', ink(dark)); return out; }
  const wide = p.img.width / p.img.height, kind = p.photo.scan ? 3 : wide > 1.25 ? 1 + ((d.seed + leaf.n) % 2) : (d.seed + leaf.n) % 3;
  if (kind === 0) {
    // To the edge, with the lower margin left for the name.
    fill(c, p.img, 0, 0, size, size * 0.935, 1, [0.5, 0.28]); line(credit, readable('#4a4640', white));
  } else if (kind === 1) {
    // Whole, on dark paper.
    c.fillStyle = dark; c.fillRect(0, 0, size, size);
    const k = Math.min(size / p.img.width, (size * 0.87) / p.img.height), w = p.img.width * k, h = p.img.height * k;
    c.drawImage(p.img, (size - w) / 2, (size * 0.935 - h) / 2, w, h); line(credit, readable('#b8b4ae', dark));
  } else {
    // Whole, small, with much white around it, or a scan as it was printed.
    const room = kind === 3 ? 0.9 : 0.68, k = Math.min((size * room) / p.img.width, (size * room) / p.img.height), w = p.img.width * k, h = p.img.height * k;
    c.drawImage(p.img, (size - w) / 2, (size * 0.95 - h) / 2, w, h); line(credit, readable('#4a4640', white));
  }
  return out;
}
