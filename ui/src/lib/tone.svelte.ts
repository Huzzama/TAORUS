// The colour a cover lends to the page around it.
import { readable, strength } from '../media/palette';
import { coverColours } from '../media/shelf.svelte';

const seen = new Map<string, string>();
export const PLAIN = '#535353';

/** The strongest colour of a cover, dark enough for white words on it. */
async function of(url: string): Promise<string> {
  const known = seen.get(url);
  if (known) return known;
  const best = [...(await coverColours(url))].sort((a, b) => strength(b) - strength(a))[0], tone = readable(best, '#ffffff', 4.6);
  seen.set(url, tone);
  if (seen.size > 200) seen.delete(seen.keys().next().value!);
  return tone;
}

/** Follows a cover. A slower answer about an earlier one is dropped. */
export class Tone {
  now = $state(PLAIN);
  constructor(cover: () => string | null | undefined) {
    $effect(() => {
      const url = cover();
      if (!url) { this.now = PLAIN; return; }
      let stale = false;
      of(url).then((c) => { if (!stale) this.now = c; }, () => { if (!stale) this.now = PLAIN; });
      return () => { stale = true; };
    });
  }
}
