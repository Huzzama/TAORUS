// The colours. One colour goes in, and Google's own open library (material-color-utilities, Apache-2.0) gives back the
// whole family of Material 3: every role has a partner that can be read on it. Nothing here touches the page.
import { DynamicScheme, Hct, MaterialDynamicColors, SchemeMonochrome, SchemeTonalSpot, SchemeVibrant, TonalPalette, argbFromHex, hexFromArgb } from '@material/material-color-utilities';

const C = new MaterialDynamicColors();
/** The names of the roles on the page, and where each comes from. */
const ROLES = {
  pri: C.primary(), 'on-pri': C.onPrimary(), 'pri-c': C.primaryContainer(), 'on-pri-c': C.onPrimaryContainer(),
  sec: C.secondary(), 'on-sec': C.onSecondary(), 'sec-c': C.secondaryContainer(), 'on-sec-c': C.onSecondaryContainer(),
  ter: C.tertiary(), 'on-ter': C.onTertiary(), 'ter-c': C.tertiaryContainer(), 'on-ter-c': C.onTertiaryContainer(),
  err: C.error(), 'on-err': C.onError(), sur: C.surface(), 'on-sur': C.onSurface(), 'on-var': C.onSurfaceVariant(),
  c0: C.surfaceContainerLowest(), c1: C.surfaceContainerLow(), c2: C.surfaceContainer(), c3: C.surfaceContainerHigh(), c4: C.surfaceContainerHighest(),
  outl: C.outline(), 'outl-v': C.outlineVariant(), inv: C.inverseSurface(), 'on-inv': C.inverseOnSurface(), 'inv-pri': C.inversePrimary(),
};
export type Role = keyof typeof ROLES;
export type Scheme = Record<Role, string>;


const known = new Map<string, Scheme>();
/** A whole scheme from one colour. The same question is answered from memory. */
export function schemeOf(seed: string, dark: boolean, more = false): Scheme {
  const key = `${seed}${dark}${more}`;
  let s = known.get(key);
  if (s) return s;
  const source = Hct.fromInt(argbFromHex(seed)), contrast = more ? 1 : 0;
  const Kind = source.chroma < 9 ? SchemeMonochrome : source.chroma < 26 ? SchemeTonalSpot : SchemeVibrant;
  let d: DynamicScheme = new Kind(source, dark, contrast);
  // The third colour stands across from the first. That is the one liberty: it gives every page a second voice.
  // The first keeps the strength of its source, so a quiet cover makes a quiet page and a loud one never shouts.
  if (Kind !== SchemeMonochrome) d = new DynamicScheme({
    sourceColorHct: source, variant: d.variant, contrastLevel: contrast, isDark: dark, primaryPalette: TonalPalette.fromHueAndChroma(source.hue, Math.max(32, Math.min(84, source.chroma))), secondaryPalette: d.secondaryPalette,
    tertiaryPalette: TonalPalette.fromHueAndChroma((source.hue + 155) % 360, Math.max(40, Math.min(72, source.chroma))), neutralPalette: d.neutralPalette, neutralVariantPalette: d.neutralVariantPalette,
  });
  s = Object.fromEntries(Object.entries(ROLES).map(([name, role]) => [name, hexFromArgb(role.getArgb(d))])) as Scheme;
  // Whole columns and blocks are painted in these two, and at full strength a light green or yellow would glow. So they are calmer.
  if (!dark && Kind !== SchemeMonochrome) {
    const calm = (hue: number) => hexFromArgb(TonalPalette.fromHueAndChroma(hue, Math.max(18, Math.min(40, source.chroma * 0.72))).tone(more ? 92 : 87));
    s['pri-c'] = calm(source.hue); s['ter-c'] = calm((source.hue + 155) % 360);
  }
  if (known.size > 400) known.delete(known.keys().next().value!);
  known.set(key, s);
  return s;
}
/** The colour of a cover that stands for it: the strongest of its four, and grey only when all of them are. */
export function seedOf(colours: string[]): string {
  let best = '#77747a', most = 12;
  colours.forEach((c, n) => {
    const h = Hct.fromInt(argbFromHex(c)), worth = h.chroma * (1 - n * 0.13) * (h.tone < 8 || h.tone > 96 ? 0.3 : 1);
    if (worth > most) { most = worth; best = c; }
  });
  return best;
}
/** As style, for a part of the page that wears its own colours. */
export const wear = (s: Scheme) => Object.entries(s).map(([k, v]) => `--${k}:${v}`).join(';');
