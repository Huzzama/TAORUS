// After an advert the page starts the song itself. Now and then, when its
// window is not in front, the song begins and stops again at the first second.
// Then it is started, a few times at most, unless the listener paused it.
const WATCH = 15_000, PAUSE = 1200, TRIES = 4;
export class AfterAdvert {
  #during = false;
  #held = false;
  /** Until when to watch, since when it has been paused, and how often it was started. */
  #until = 0; #since = 0; #tries = 0;
  /** The listener paused or continued on purpose. */
  hold(on: boolean) { this.#held = on; }
  /** Called with every look at the player. True when the song has to be started. */
  tick(advert: boolean, paused: boolean, position: number, now: number): boolean {
    if (advert) { if (!this.#during) this.#held = false; this.#until = 0; }
    else if (this.#during) { this.#until = now + WATCH; this.#since = 0; this.#tries = 0; }
    this.#during = advert;
    if (!this.#until) return false;
    if (now > this.#until || position > 1 || this.#held) { this.#until = 0; return false; }
    if (!paused) { this.#since = 0; return false; }
    this.#since ||= now;
    if (now - this.#since < PAUSE || this.#tries >= TRIES) return false;
    this.#tries++;
    this.#since = now;
    return true;
  }
}
