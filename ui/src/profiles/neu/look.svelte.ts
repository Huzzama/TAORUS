// What the open page lends to the frame around it: the material it is made of and the light below it.
import { app } from '../../lib/app.svelte';
import { coverColours } from '../../media/shelf.svelte';
import { PLAIN, PORCELAIN, tinted, type Room, type Tint } from './colour';

const known = new Map<string, Tint>();
export const knownTint = (url: string | null | undefined) => (url ? known.get(url) : undefined);
export async function tintOf(url: string | null | undefined): Promise<Tint> {
  if (!url) return PLAIN;
  let t = known.get(url);
  if (!t) { t = tinted(await coverColours(url).catch(() => [])); if (known.size > 200) known.delete(known.keys().next().value!); known.set(url, t); }
  return t;
}
class Look {
  room = $state.raw<Room>(PORCELAIN);
  /** The record that plays. */
  song = $state.raw<Tint>(PLAIN);
  /** The frame has arrived, so what comes now may move. */
  stands = false;
  /** The full screen is open, or was until this moment. */
  full = false;
}
export const look = new Look();
export const still = () => app.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
export const number = (s: string) => { let n = 7; for (const c of s) n = (n * 31 + c.codePointAt(0)!) >>> 0; return n; };
/** The light and the ground of an item's cover, as soon as they are known. */
export class Lit {
  now = $state.raw<Tint>(PLAIN);
  constructor(url: () => string | null | undefined) {
    $effect.pre(() => { const u = url(); let on = true; this.now = knownTint(u) ?? PLAIN; void tintOf(u).then((t) => { if (on) this.now = t; }); return () => { on = false; }; });
  }
}
