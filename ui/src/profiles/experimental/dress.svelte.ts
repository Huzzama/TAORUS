// Which colours a record wears. They are asked once for each cover and kept while the app is open,
// so a record looks the same on a wall, on its own page and in the player.
import { SvelteMap } from 'svelte/reactivity';
import type { Item } from '../../../../shared';
import { sized } from '../../lib/format';
import { coverColours } from '../../media/shelf.svelte';
import { lot, wear, type Pair } from './colour';
import { number } from './sign';

const worn = new SvelteMap<string, Pair>(), waiting: string[] = [], asked = new Set<string>();
/** More at once would take the line away from the covers themselves. */
const AT_ONCE = 4, MOST = 2000;
let busy = 0;
function next() {
  while (busy < AT_ONCE && waiting.length) {
    const url = waiting.shift()!;
    busy++;
    coverColours(sized(url, 160) ?? url).then(wear, () => lot(number(url))).then((p) => {
      if (worn.size >= MOST) { const old = worn.keys().next().value!; worn.delete(old); asked.delete(old); }
      worn.set(url, p);
    }).finally(() => { busy--; next(); });
  }
}
/** The colours of an item, or null until its cover has been looked at. What has no cover gets its own by name. */
export const dress = (i: Item | null | undefined): Pair | null => (!i ? null : i.artwork ? (worn.get(i.artwork) ?? null) : lot(number(i.title)));
/** Asks for them. Call it in an effect, for what can be seen. `first`: before everything else that waits. */
export function measure(i: Item | null | undefined, first = false) {
  const url = i?.artwork;
  if (!url || asked.has(url)) return;
  asked.add(url);
  if (first) waiting.unshift(url); else waiting.push(url);
  next();
}
