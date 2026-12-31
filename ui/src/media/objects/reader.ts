// What is read beside every record, disc and cassette: the booklet with the album, the song and the
// words, and the photobook. There is one book, which becomes the other one while it is put away.
import { leafPage, leaves, perPage, platePage, plates, type Leaf, type Plate } from '../paint';
import { Booklet } from './booklet';
import type { Content, Now, Paper, Pose } from './common';

/** How much room an open or closed book takes. */
export const opened = (size: number, p: Pose) => ({ w: size * (p.page > 0 ? 2.1 : 1.25), h: size * 1.1 });

export class Reader {
  book: Booklet;
  /** What is out, or was out last. */
  paper: Paper = 'booklet';
  #leaves: Leaf[] = [{ kind: 'cover' }]; #plates: Plate[] = [{ kind: 'cover' }]; #content!: Content; #now!: Now;
  #seen = '';
  constructor(size: number) {
    this.book = new Booklet(size, (n) => (this.paper === 'photos' ? platePage(this.#content, this.#plates[n], n) : leafPage(this.#content, this.#leaves[n], { ...this.#content, now: this.#now.id, line: this.#now.line, number: n })), () => (this.paper === 'photos' ? this.#plates : this.#leaves).length);
  }
  /** Where the spring that carries the paper should go. One paper is put away before another comes. */
  want(pose: Pose, at: number): 0 | 1 {
    if (pose.extra && pose.paper !== this.paper && at < 0.03) { this.paper = pose.paper; this.book.restart(); }
    return pose.extra && pose.paper === this.paper ? 1 : 0;
  }
  #shots = '';
  update(c: Content, now: Now) {
    this.#content = c; this.#now = now;
    this.#leaves = leaves(c.release, c.credits, c.lyrics, c.stories, now.id);
    this.#plates = plates(c.photos.length, !!c.cover);
    this.#seen = `${now.id}|${now.line}`;
    // A photobook does not care which song is on, so its pages stay as they are.
    const shots = c.photos.map((p) => `${p.photo.url}${p.img ? 1 : p.failed ? 2 : 0}`).join();
    if (this.paper !== 'photos' || shots !== this.#shots) this.book.refresh();
    this.#shots = shots;
  }
  /** While the lyrics on the open pages are being sung, the line is marked. */
  follow(now: Now): boolean {
    const mark = `${now.id}|${now.line}`;
    if (mark === this.#seen) return false;
    const before = this.#now;
    this.#seen = mark; this.#now = now;
    if (this.paper === 'photos') return false;
    // Only the line moved on, so only the page it leaves and the page it reaches are printed again.
    const per = perPage(this.#content.lyrics.get(now.id ?? '')?.lines.length ?? 0), parts = [before.line, now.line].map((l) => Math.floor(l / per));
    this.book.refresh(before.id === now.id ? (n) => { const l = this.#leaves[n]; return l?.kind === 'lyrics' && l.track.id === now.id && parts.includes(l.part); } : undefined);
    return true;
  }
}
