// The arrow keys on the album, for the object itself and for every row of buttons that belongs to it.
import { shelf } from './shelf.svelte';

export function keys(e: KeyboardEvent) {
  if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest('select')) return;
  e.preventDefault();
  const by = e.key === 'ArrowRight' ? 1 : -1;
  if (shelf.pose.extra) shelf.page(by); else if (e.shiftKey) shelf.flip(by); else shelf.turn(by);
}
