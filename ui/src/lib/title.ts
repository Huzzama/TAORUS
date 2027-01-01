// How a title is broken into lines and how large it may be. It only counts and compares:
// the component that shows it brings a way to measure words, so this can be tested without a window.

/** What stands beside the name of a record, such as "(Deluxe Edition)" or "- Live at the Harbour". */
export function parts(title: string): { main: string; aside: string } {
  const t = title.trim();
  const m = /^(.*?[^\s([])\s*((?:\([^()]*\)|\[[^[\]]*\])(?:\s*(?:\([^()]*\)|\[[^[\]]*\]))*)$/su.exec(t) ?? /^(.{3,}?)\s+[-\u2013\u2014]\s+(.*\b(?:remaster(?:ed)?|deluxe|edition|version|live|mono|stereo|ep|single|remix(?:es)?|soundtrack)\b.*)$/isu.exec(t);
  return m ? { main: m[1], aside: m[2] } : { main: t, aside: '' };
}

/** Words that belong to the next one. A line that ends in "of the" reads like a mistake. */
const LEANING = new Set('a an the in on of to at by for from and or & with de del la el los las le les des du et y e o der die das dem den und im am zu von il lo gli di da un una uno une em no na os as'.split(' '));
const PACKED = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\u0e00-\u0e7f]/u;

/** The pieces between which a line may break, and what joins them. */
export function pieces(text: string): { list: string[]; join: string } {
  // A sign on its own, like the plus of a title, never stands alone on a line.
  if (!PACKED.test(text)) return { list: text.split(/\s+/u).filter(Boolean).reduce<string[]>((all, w) => { if (all.length && w !== '&' && !/[\p{L}\p{N}]/u.test(w)) all[all.length - 1] += `\u00a0${w}`; else all.push(w); return all; }, []), join: ' ' };
  const seg = typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text)].map((s) => s.segment) : [...text];
  // Marks and spaces stay with the word before them.
  return { list: seg.reduce<string[]>((all, s) => { if (all.length && /^[\s\p{P}\p{M}ー]+$/u.test(s)) all[all.length - 1] += s; else all.push(s); return all; }, []), join: '' };
}

/** The most even way to set `list` in `n` lines. */
export function lines(list: string[], n: number, width: (line: string) => number, join = ' '): string[] {
  const cost = (from: number, to: number) => {
    const w = width(list.slice(from, to).join(join));
    return to < list.length && LEANING.has(list[to - 1].toLowerCase()) ? w * 1.3 : w;
  };
  // best[k][i]: the widest line when the first i words stand in k lines.
  const best: { w: number; from: number }[][] = [[{ w: 0, from: 0 }]];
  for (let k = 1; k <= n; k++) {
    best[k] = [];
    for (let i = k; i <= list.length; i++) {
      for (let j = k - 1; j < i; j++) {
        const before = best[k - 1][j];
        if (!before) continue;
        const w = Math.max(before.w, cost(j, i));
        if (!best[k][i] || w < best[k][i].w) best[k][i] = { w, from: j };
      }
    }
  }
  const out: string[] = [];
  for (let k = n, i = list.length; k > 0; k--) { const { from } = best[k][i]; out.unshift(list.slice(from, i).join(join)); i = from; }
  return out;
}

export interface Set { lines: string[]; size: number }
/**
 * The largest setting that fits. `width` measures at a size of 1, `leading` is the height of a line.
 * More lines win only when they are clearly larger, so a short title stays calm.
 */
export function fit(text: string, box: { width: number; height: number }, width: (line: string) => number, { leading = 0.9, min = 34, max = 400, most = 4 } = {}): Set {
  const { list, join } = pieces(text);
  let best: Set = { lines: [text], size: 0 };
  for (let n = 1; n <= Math.min(most, list.length); n++) {
    const set = lines(list, n, width, join), size = Math.min(max, box.width / Math.max(...set.map(width), 0.01), box.height / (n * leading));
    if (size > best.size * 1.06) best = { lines: set, size };
  }
  return { lines: best.lines, size: Math.max(min, Math.floor(best.size)) };
}
