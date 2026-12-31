// One rule for every list in every interface: a click anywhere on a row does what the row
// is for, except on something in it that does more, such as a heart, a menu, a link or a grip.
// A row says which of its buttons is its main one with the class `hit` (it lies under
// the whole row) or with `data-main`. That button stays the one that a keyboard and a screen reader use.

const OWN = 'button, a, input, select, textarea, label, [role="button"], [role="slider"], [role="menu"], [contenteditable]';

/** The button that a click on `target` means, or null when it means something else or nothing. */
export function meant(target: Element): HTMLButtonElement | null {
  const row = target.closest('li, [role="row"], [data-row]');
  const own = target.closest(OWN);
  if (!row || (own && row.contains(own))) return null;
  return row.querySelector<HTMLButtonElement>('.hit, [data-main]');
}

/** Listens for the whole window. Returns how to stop. */
export function wholeRows(root: Document = document): () => void {
  const click = (e: MouseEvent) => {
    if (e.button !== 0 || !(e.target instanceof Element)) return;
    const main = e.target.closest<HTMLButtonElement>('.hit, [data-main]');
    // The second click of a double click would start the song again, or press what a new page has put there.
    if (e.detail > 1 && (main || meant(e.target))) { e.stopPropagation(); e.preventDefault(); return; }
    if (!main) meant(e.target)?.click();
  };
  root.addEventListener('click', click, true);
  return () => root.removeEventListener('click', click, true);
}
