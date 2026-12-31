// Dragging rows to a new place. It uses pointer events, because Tauri takes
// over the browser's own drag and drop on Windows.
export class Reorder {
  from = $state<number | null>(null);
  to = $state<number | null>(null);
  #list: HTMLElement | null = null;
  constructor(private drop: (from: number, to: number) => void) {}

  start = (e: PointerEvent, index: number) => {
    const grip = e.currentTarget as HTMLElement;
    this.#list = grip.closest('[data-rows]');
    if (e.button !== 0 || !this.#list) return;
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    this.from = this.to = index;
  };
  move = (e: PointerEvent) => {
    if (this.from === null || !this.#list) return;
    const rows = [...this.#list.querySelectorAll<HTMLElement>('[data-row]')];
    const under = rows.find((r) => e.clientY < r.getBoundingClientRect().bottom) ?? rows.at(-1);
    if (under) this.to = Number(under.dataset.row);
    const pane = this.#list.closest<HTMLElement>('.scroll'), box = pane?.getBoundingClientRect();
    if (box && e.clientY < box.top + 40) pane!.scrollBy(0, -12);
    else if (box && e.clientY > box.bottom - 40) pane!.scrollBy(0, 12);
  };
  end = () => {
    const { from, to } = this;
    this.cancel();
    if (from !== null && to !== null && from !== to) this.drop(from, to);
  };
  cancel = () => { this.from = this.to = null; };
  /** Where the line shows that the row will land. */
  mark = (index: number) => (this.from === null || this.to !== index || this.from === index ? undefined : this.to > this.from ? 'after' : 'before');
}
