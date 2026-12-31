// Lyrics from two places: the service, and the open database. The service comes
// first. When it takes long the database is asked beside it, and whichever brings
// timed lyrics first is shown. Words without times wait until both have answered.
import type { Lyrics } from '../../../shared';

/** How long the service may think before the open database is asked too. */
export const PATIENCE = 600;
export const isTimed = (l: Lyrics | null | undefined): l is Lyrics => !!l?.lines.some((x) => x.at !== null);
const says = (l: Lyrics | null | undefined) => !!l?.lines.some((x) => x.text.trim());

export function firstWords(own: () => Promise<Lyrics>, open: (() => Promise<Lyrics | null>) | null, patience = PATIENCE): Promise<Lyrics> {
  return new Promise((yes, no) => {
    let mine: Lyrics | null = null, theirs: Lyrics | null = null, why: unknown = null, left = open ? 2 : 1, asked = false;
    const settle = () => {
      left--;
      if (isTimed(mine)) yes(mine);
      else if (isTimed(theirs)) yes(theirs);
      else if (left > 0) ask();
      else if (says(mine)) yes(mine!);
      else if (says(theirs)) yes(theirs!);
      else no(why ?? 'There are no lyrics for this song.');
    };
    const ask = () => {
      if (asked || !open) return;
      asked = true;
      clearTimeout(timer);
      open().then((l) => { theirs = l; }, () => {}).then(settle);
    };
    const timer = open ? setTimeout(ask, patience) : undefined;
    own().then((l) => { mine = l; }, (e) => { why = e; }).then(() => { if (isTimed(mine)) clearTimeout(timer); settle(); });
  });
}
