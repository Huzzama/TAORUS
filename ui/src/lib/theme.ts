// Colour themes for the default interfaces. A theme is two colours, a background
// and an accent. Everything else is worked out from them, so words stay readable
// whatever is picked. Layout, type and motion belong to the interface and stay.
// Without a theme nothing is set, and each interface keeps the colours it was drawn with.
import type { ThemeChoice } from '../../../shared';
import { contrast, lightness, readable, shade, tint } from '../media/palette';

export interface Colours { background: string; accent: string }
export const THEMES: { id: string; name: string; colours: Colours }[] = [
  { id: 'clair', name: 'Clair', colours: { background: '#f7f8fa', accent: '#146c78' } },
  { id: 'noir', name: 'Noir', colours: { background: '#0a0a0b', accent: '#ece9e2' } },
  { id: 'cosmos', name: 'Cosmos', colours: { background: '#0b1328', accent: '#74aaff' } },
  { id: 'violet', name: 'Violet', colours: { background: '#180f28', accent: '#b794ff' } },
  { id: 'sakura', name: 'Sakura', colours: { background: '#fdf1f4', accent: '#c4376a' } },
];
export const CUSTOM: Colours = { background: '#16211d', accent: '#8fd6a8' };

export const custom = (c: ThemeChoice | undefined): Colours => ({ background: c?.background ?? CUSTOM.background, accent: c?.accent ?? CUSTOM.accent });
/** The colours in use, or null for the interface's own. */
export const coloursOf = (c: ThemeChoice | undefined): Colours | null =>
  !c ? null : c.id === 'custom' ? custom(c) : THEMES.find((t) => t.id === c.id)?.colours ?? null;

/** Steps from the background towards the words: panels, menus, buttons, what is pointed at. */
const DARK = [0, 0.03, 0.06, 0.085, 0.115, 0.15, 0.19], LIGHT = [0, 0.022, 0.04, 0.055, 0.075, 0.1, 0.135];

/** The same tint, a little lighter or darker. */
const step = (h: string, by: number) => (by ? tint(h, Math.min(0.985, Math.max(0.03, lightness(h) + by))) : h);

export interface Palette { light: boolean; steps: string[]; under: string; ink: string; soft: string; accent: string; fill: string; onFill: string }

export function paletteOf({ background, accent }: Colours): Palette {
  const light = lightness(background) > 0.6, sign = light ? -1 : 1;
  const ladder = (from: string) => (light ? LIGHT : DARK).map((by) => step(from, by * sign));
  let steps = ladder(background);
  // No ink is easy to read on a ground of middle brightness, so such a ground moves until one is.
  for (let l = lightness(background); contrast(steps[6], light ? '#0d0d0f' : '#ffffff') < 8 && l > 0.05 && l < 0.97; ) { l -= sign * 0.02; steps = ladder(tint(background, l)); }
  // Words are measured against the strongest ground that carries them, so they are readable on the others too.
  const ground = steps[4];
  const ink = readable(shade(background, light ? 0.2 : 0.97), ground, 10);
  const soft = readable(shade(background, light ? 0.5 : 0.7), ground, 4.6);
  const words = readable(accent, ground, 4.5);
  // A filled button may be paler than words, as long as it stands out from the page.
  const fill = readable(accent, steps[0], 3);
  const onFill = contrast(fill, '#ffffff') >= 4.5 ? '#ffffff' : contrast(fill, '#0d0d0f') >= contrast(fill, '#ffffff') ? '#0d0d0f' : '#ffffff';
  return { light, steps, under: step(steps[0], light ? -0.035 : -0.045), ink, soft, accent: words, fill, onFill };
}

/** What a picked pair needs. Null when both colours can be used as they are. */
export function advice(c: Colours): string | null {
  const p = paletteOf(c);
  if (p.steps[0] !== c.background) return `Words are hard to read on a background of middle brightness, so TAORUS makes it ${p.light ? 'lighter' : 'darker'}.`;
  if (contrast(c.background, c.accent) < 1.3) return 'These two are hard to tell apart. TAORUS uses a stronger shade of the accent, so buttons can be seen.';
  if (contrast(c.background, c.accent) < 4) return `The accent is hard to read on this background, so TAORUS makes it ${p.light ? 'darker' : 'lighter'} for words.`;
  return null;
}

export function tokens(c: Colours): Record<string, string> {
  const p = paletteOf(c);
  return {
    ...Object.fromEntries(p.steps.map((s, n) => [`--t${n}`, s])),
    '--t-raised': p.steps[p.light ? 0 : 3], '--t-under': p.under, '--t-ink': p.ink, '--t-soft': p.soft, '--t-accent': p.accent, '--t-fill': p.fill, '--t-on': p.onFill,
    // How much of a cover's colour a page takes on.
    '--t-tint': p.light ? '0.28' : '1',
    '--t-glow': p.light ? '#ffffffd9' : '#0000008c',
    '--t-shadow': p.light ? '0 14px 40px #00000026' : '0 16px 44px #00000099',
  };
}

let set: string[] = [];
/** Puts on a theme, and with it the options of the profile. */
export function wear(c: Colours | null, more: Record<string, string> = {}, root: HTMLElement = document.documentElement) {
  for (const k of set) root.style.removeProperty(k);
  const all = { ...(c ? tokens(c) : {}), ...more };
  set = Object.keys(all);
  for (const [k, v] of Object.entries(all)) root.style.setProperty(k, v);
  if (c) root.dataset.theme = paletteOf(c).light ? 'light' : 'dark';
  else delete root.dataset.theme;
}
