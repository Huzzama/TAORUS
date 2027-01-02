// What the parts of this interface share: whose colours are worn where, and the clock that moves the waves.
import { app } from '../../lib/app.svelte';
import { mine } from '../../lib/profile.svelte';
import { coverColours } from '../../media/shelf.svelte';
import { schemeOf, seedOf, type Scheme } from './scheme';

const known = new Map<string, string>();
export const still = () => app.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;

class Look {
  /** Light or dark in the system. */
  night = $state(matchMedia('(prefers-color-scheme: dark)').matches);
  more = $state(matchMedia('(prefers-contrast: more)').matches);
  dark = $derived(mine.values.mode === 'dark' || (mine.values.mode !== 'light' && this.night));
  /** The colour of the song that plays, and of the open page if it has one of its own. */
  song = $state.raw<string | null>(null);
  page = $state.raw<string | null>(null);
  accent = $derived(String(mine.values.accent ?? '#e5124f'));
  /** The frame keeps the listener's own colour. Only who asks for it gets a frame that follows the song. */
  frame: Scheme = $derived(this.of(mine.values.follow ? (this.song ?? this.accent) : this.accent));
  deck: Scheme = $derived(this.of(this.song ?? this.accent));
  sheet: Scheme = $derived(this.page ? this.of(this.page) : this.frame);
  /** The frame has arrived, so what comes now may move. */
  stands = false;

  of(seed: string, dark = this.dark) { return schemeOf(seed, dark, this.more); }
  /** Listens to the system. */
  watch() {
    const a = matchMedia('(prefers-color-scheme: dark)'), b = matchMedia('(prefers-contrast: more)'), on = () => { this.night = a.matches; this.more = b.matches; };
    a.addEventListener('change', on); b.addEventListener('change', on);
    return () => { a.removeEventListener('change', on); b.removeEventListener('change', on); };
  }
}
export const look = new Look();

/** The seed of a cover. Its four colours are found once. */
export async function seedFor(url: string): Promise<string> {
  let s = known.get(url);
  if (!s) { s = seedOf(await coverColours(url).catch(() => [])); if (known.size > 300) known.delete(known.keys().next().value!); known.set(url, s); }
  return s;
}
/** The seed of an item's cover, as soon as it is known. Until then there is none. */
export class Seed {
  now = $state.raw<string | null>(null);
  constructor(url: () => string | null | undefined) {
    $effect.pre(() => { const u = url(); let on = true; if (!u) { this.now = null; return; } const k = known.get(u); if (k) { this.now = k; return; } void seedFor(u).then((s) => { if (on) this.now = s; }); return () => { on = false; }; });
  }
}
/**
 * Runs along with the song: `frames` go from its beginning to its end. The browser moves it by itself between two
 * reports of the position, so nothing is drawn by a script and nothing steps.
 */
export const along = (frames: () => Keyframe[]) => (el: HTMLElement) => {
  let run: Animation | undefined;
  $effect(() => {
    const long = (app.playback.duration || 0) * 1000;
    run = el.animate(frames(), { duration: Math.max(1, long), fill: 'both' }); run.pause();
    return () => { run?.cancel(); run = undefined; };
  });
  $effect(() => {
    void app.playback.duration;
    const at = app.shown * 1000, goes = app.playing && app.held === null;
    if (!run) return;
    const off = Math.abs(Number(run.currentTime ?? 0) - at);
    // A small difference is left alone: to put it right would be seen, and to leave it is not.
    if (!goes || off > 350) run.currentTime = at;
    if (goes && run.playState !== 'running') run.play(); else if (!goes) run.pause();
  });
};
