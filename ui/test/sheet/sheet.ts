// A page for looking at every finish side by side, drawn by the player's own
// objects and lights. Open http://localhost:5173/test/sheet/ while `npm run dev` runs.
//   ?covers=night,neon   which of the covers below   ?only=smoke,marble   which finishes
//   ?view=face|tilt|peek|back   from where           ?turn=0.3  part of a turn   ?size=230  ?seeds=4   ?ground=white  what lies behind
import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { design } from '../../src/media/design';
import { coloursFor, dress, EVERY, FINISHES, labelFor, pigments, type Dress } from '../../src/media/finishes';
import type { Content } from '../../src/media/objects/common';
import { Vinyl } from '../../src/media/objects/vinyl';
import { palette } from '../../src/media/palette';
import { lights } from '../../src/media/theater';

const q = new URLSearchParams(location.search), list = (k: string, all: string[]) => q.get(k)?.split(',') ?? all, S = Number(q.get('size') ?? 210), view = q.get('view') ?? 'face';
document.body.style.background = q.get('ground') ?? '';
/** Stand-ins for covers: ground, then shapes. */
const COVERS: Record<string, string[]> = {
  night: ['#0d1020', '#1b2745', '#e0a13a', '#3c4a63'], summer: ['#f2b632', '#e4572e', '#2e86ab', '#f6f1de'], grey: ['#2b2b2b', '#8c8c8c', '#d8d8d8', '#565656'],
  neon: ['#ff0080', '#00e5ff', '#fff200', '#5b00ff'], onetone: ['#6a1b1f', '#7a2327', '#5c1518', '#83282c'], pale: ['#f3efe6', '#e6dccb', '#fbf9f4', '#cfc3ad'], black: ['#050506', '#0b0b0d', '#121215', '#08080a'],
};
async function cover([a, b, c, d]: string[]) {
  const e = Object.assign(document.createElement('canvas'), { width: 700, height: 700 }), x = e.getContext('2d')!;
  x.fillStyle = a; x.fillRect(0, 0, 700, 700); x.fillStyle = b; x.beginPath(); x.arc(250, 300, 210, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(470, 240, 110, 0, 7); x.fill();
  x.fillStyle = d; x.beginPath(); x.moveTo(0, 700); x.lineTo(330, 380); x.lineTo(700, 700); x.fill(); x.fillStyle = c; x.font = '700 64px system-ui'; x.fillText('ALBUM', 380, 640);
  return { bitmap: await createImageBitmap(e), colours: palette(x.getImageData(0, 0, 700, 700).data) };
}

const gl = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), grid = document.querySelector<HTMLElement>('#g')!, wide = view === 'peek' ? 1.36 : 1;
gl.setPixelRatio(Number(q.get('dpr') ?? 1.5)); gl.setSize(S * wide, S);
const finishes = list('only', EVERY), seeds = Number(q.get('seeds') ?? 1);
grid.style.gridTemplateColumns = `repeat(${finishes.length}, ${S * wide}px)`;
const now = { playing: false, side: 0 as const, at: 0.3, id: null, line: -1 };
function shoot(c: Content, turn: number) {
  const prop = new Vinyl({ rest: view === 'peek' ? 'peek' : 'front', arm: false }, c, now, () => true), pose = { out: true, open: false, turned: 0, flipped: view === 'back' ? 1 : 0, extra: false, page: 0 };
  for (let i = 0; i < 80; i++) prop.step(0.05, pose, now);
  const scene = new Scene(), cam = new PerspectiveCamera(24, wide, 0.1, 40), set = prop.root.children[0], disc = set.children[3], x = disc.position.x;
  scene.add(prop.root, ...lights());
  if (view !== 'peek') set.children.forEach((o) => { o.visible = o === disc; });
  disc.children[0].rotation.z = turn * Math.PI * 2;
  if (view === 'peek') cam.position.set(0.19, 0, 2.62); else if (view === 'tilt') { cam.position.set(x + 0.95, -1.5, 1.62); } else cam.position.set(x, 0, 2.45);
  cam.lookAt(view === 'peek' ? 0.19 : x, 0, 0.05);
  gl.render(scene, cam);
  const url = gl.domElement.toDataURL(); prop.dispose();
  return url;
}
for (const name of list('covers', Object.keys(COVERS))) {
  const { bitmap, colours } = await cover(COVERS[name]);
  for (let s = 0; s < seeds; s++) for (const id of finishes) {
    const seed = 1000 * (s + 1) + 77 * EVERY.indexOf(id as never), d = design(seed, colours), wish = { custom: false, finish: 'artwork' as const, colour: null, finishes: [], always: id as never };
    const own = q.get('colour'), worn: Dress | null = q.has('black') ? null : own ? { finish: id as never, seed, colours: coloursFor(id as never, ['#' + own, ...pigments(d).slice(1)], seed) } : dress(d, wish, true);
    const c = { release: { title: 'Album', artist: 'Artist', tracks: [], label: null, year: 1999, copyright: null, about: '', kind: 'album' }, design: d, cover: bitmap, artist: null, print: { family: 'system-ui', heavy: 700, plain: 400, tight: 0 }, credits: [], lyrics: new Map(), stories: new Map(), photos: [], plates: [], worn, paper: labelFor(d, worn), body: null, gaps: [[0.2, 0.45, 0.7], []] } as unknown as Content;
    const f = document.createElement('figure'), img = new Image(); img.src = shoot(c, Number(q.get('turn') ?? 0)); f.append(img, `${FINISHES.find((x) => x.id === id)!.name} · ${name}`); grid.append(f);
  }
}
document.title = 'ready';
