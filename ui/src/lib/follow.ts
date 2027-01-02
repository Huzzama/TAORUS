// Keeps the line that is sung in view. It has two states and no clock between
// them: following, or left alone because somebody scrolled. Only that person,
// with the return button or by choosing a line, starts it again.

/** Where the middle of the line rests, from the top of the view. */
export const REST = 0.42;
const KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Tab']);

/** How far a scroll has come after `t` of its time: quick at first, then settling. */
export const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 4;

export class Follow {
  #frame = 0; #from = 0; #start = 0; #long = 0;
  #end: (() => void)[] = [];
  /** Nothing is sung yet, so the place to be is the beginning. */
  start = false;
  /** `line` finds the line that is sung now. `left` is told when somebody scrolls. */
  constructor(private pane: HTMLElement, private line: () => HTMLElement | null, left: () => void, private still: () => boolean) {
    const on = <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void) => { pane.addEventListener(k, f, { passive: true }); this.#end.push(() => pane.removeEventListener(k, f)); };
    const leave = () => { this.stop(); left(); };
    on('wheel', leave);
    on('touchmove', leave);
    // The scroll bar belongs to the view itself, everything else in it to something inside.
    on('pointerdown', (e) => { if (e.target === pane && e.offsetX >= pane.clientWidth) leave(); });
    on('keydown', (e) => { if (KEYS.has(e.key) && !(e.key === ' ' && (e.target as HTMLElement).tagName === 'BUTTON')) leave(); });
  }
  /** Where the view has to be scrolled to, or null when nothing is sung. */
  #aim(): number | null {
    const l = this.line();
    if (!l) return this.start ? 0 : null;
    const a = l.getBoundingClientRect(), b = this.pane.getBoundingClientRect(), most = this.pane.scrollHeight - this.pane.clientHeight;
    return Math.max(0, Math.min(most, this.pane.scrollTop + a.top + a.height / 2 - b.top - this.pane.clientHeight * REST));
  }
  /** Brings the line to its place. `at once`: without moving there, for a view that has just opened or changed its size. */
  go(atOnce = false) {
    cancelAnimationFrame(this.#frame);
    const to = this.#aim();
    if (to === null) return;
    this.#from = this.pane.scrollTop;
    const far = Math.abs(to - this.#from);
    if (atOnce || this.still() || far < 1) { this.pane.scrollTop = to; return; }
    this.#start = performance.now();
    this.#long = Math.min(900, 420 + far * 0.5);
    this.#frame = requestAnimationFrame(this.#step);
  }
  #step = (now: number) => {
    // The aim is taken anew each time, because lines above can change their height meanwhile.
    const t = (now - this.#start) / this.#long, to = this.#aim();
    if (to === null) return;
    this.pane.scrollTop = this.#from + (to - this.#from) * ease(t);
    if (t < 1) this.#frame = requestAnimationFrame(this.#step);
  };
  stop() { cancelAnimationFrame(this.#frame); }
  dispose() { this.stop(); this.#end.forEach((f) => f()); }
}
