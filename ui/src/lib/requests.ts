// The one way from the interface to a service. Every request has a priority and
// belongs to somebody. What a person waits for goes at once. The rest waits for
// that, so it can never slow a search or a page down. The same question asked
// twice at the same time is sent once. When nobody wants an answer any more, a
// request that still waits is dropped, and one on its way no longer holds others up.
import type { ProviderId, Reply, Request } from '../../../shared';

/**
 * 0 critical: controls, playing, typing, the current search.
 * 1 high: the open page, the words of the song that is on, a menu that was opened.
 * 2 normal: credits, facts and pictures for the booklet and the poster.
 * 3 low: additions to what is seen, such as playlist collages.
 * 4 lowest: work ahead.
 */
export type Priority = 0 | 1 | 2 | 3 | 4;
type Op = Request['op'];
const PRIORITY: Partial<Record<Op, Priority>> = { home: 1, explore: 1, library: 1, search: 0, open: 1, more: 1, suggest: 0, lyrics: 1, credits: 2, preferences: 1, editablePlaylists: 1, covers: 3 };
/** Questions that change nothing, so one answer serves everybody who asked. */
const READS = new Set<Op>(['home', 'explore', 'library', 'search', 'suggest', 'open', 'more', 'lyrics', 'credits', 'preferences', 'editablePlaylists', 'covers']);
/** From here on a request waits while something more important is under way. */
const NORMAL = 2, LOW = 3;
/** How many of normal priority go side by side. Low ones go one at a time, and only when nothing else runs. */
const TOGETHER = 2;

export const DROPPED = { kind: 'failed', message: 'This is no longer needed.' } as const;
export type Outcome = 'done' | 'failed' | 'shared' | 'dropped';
export interface Note { provider: string; op: string; priority: Priority; outcome: Outcome; waited: number; took: number }

interface Job {
  provider: ProviderId; request: Request; priority: Priority; key: string | null; since: number; answer: Promise<Reply>;
  /** How many still want the answer. */
  wanted: number;
  state: 'waiting' | 'running' | 'over';
  yes: (r: Reply) => void; no: (e: unknown) => void;
}

export class Requests {
  /** Hears about every request, without what was in it. */
  heard: ((n: Note) => void) | null = null;
  #shared = new Map<string, Job>();
  #queue: Job[] = [];
  /** On their way, and somebody still waits for them. */
  #running = new Set<Job>();

  constructor(private send: (provider: ProviderId, request: Request) => Promise<Reply>, private now = () => performance.now()) {}

  get pending() { return this.#running.size + this.#queue.length; }

  /** `signal`: ends when whoever asked is gone. */
  ask(provider: ProviderId, request: Request, priority: Priority = PRIORITY[request.op] ?? 0, fresh = false, signal?: AbortSignal): Promise<Reply> {
    if (signal?.aborted) return Promise.reject(DROPPED);
    // Whoever tries again does not want to wait for the answer that never came.
    const key = READS.has(request.op) ? `${provider} ${JSON.stringify(request)}` : null, same = key && !fresh ? this.#shared.get(key) : undefined;
    if (same) {
      this.#note(same, 'shared', 0, 0, priority);
      same.wanted++;
      this.#follow(same, signal);
      if (priority < same.priority) same.priority = priority;
      // Somebody left it and somebody else wants it now.
      if (same.state === 'running') this.#running.add(same); else this.#next();
      return same.answer;
    }
    let yes!: Job['yes'], no!: Job['no'];
    const answer = new Promise<Reply>((a, b) => { yes = a; no = b; });
    const job: Job = { provider, request, priority, key, since: this.now(), wanted: 1, state: 'waiting', yes, no, answer };
    if (key) this.#shared.set(key, job);
    this.#follow(job, signal);
    this.#queue.push(job);
    this.#next();
    return answer;
  }

  /** Forgets what waits for a service that nobody looks at any more, and stops waiting for what is on its way. */
  drop(provider: ProviderId) {
    for (const j of this.#queue.filter((x) => x.provider === provider)) this.#leave(j);
    for (const j of [...this.#running]) if (j.provider === provider) this.#running.delete(j);
    this.#next();
  }

  #follow(j: Job, signal?: AbortSignal) {
    signal?.addEventListener('abort', () => { if (j.state !== 'over' && --j.wanted <= 0) { this.#leave(j); this.#next(); } }, { once: true });
  }
  #leave(j: Job) {
    // A page that is already loading cannot be called back. Its answer is still taken, but nobody waits for it.
    if (j.state === 'running') { this.#running.delete(j); return; }
    this.#queue.splice(this.#queue.indexOf(j), 1);
    this.#over(j);
    this.#note(j, 'dropped', this.now() - j.since, 0);
    j.no(DROPPED);
  }
  #over(j: Job) { j.state = 'over'; if (j.key && this.#shared.get(j.key) === j) this.#shared.delete(j.key); }
  #note(j: Job, outcome: Outcome, waited: number, took: number, priority = j.priority) { this.heard?.({ provider: j.provider, op: j.request.op, priority, outcome, waited, took }); }

  #free(p: Priority) {
    if (p < NORMAL) return true;
    const above = [...this.#running].filter((j) => j.priority < NORMAL).length;
    return p < LOW ? !above && this.#running.size < TOGETHER : !this.#running.size;
  }
  #next() {
    for (;;) {
      const first = this.#queue.reduce<Job | null>((a, b) => (a && a.priority <= b.priority ? a : b), null);
      if (!first || !this.#free(first.priority)) return;
      this.#queue.splice(this.#queue.indexOf(first), 1);
      void this.#run(first);
    }
  }

  async #run(j: Job) {
    const start = this.now();
    j.state = 'running';
    this.#running.add(j);
    let outcome: Outcome = 'done';
    try { j.yes(await this.send(j.provider, j.request)); } catch (e) { outcome = 'failed'; j.no(e); }
    this.#running.delete(j);
    this.#over(j);
    this.#note(j, outcome, start - j.since, this.now() - start);
    this.#next();
  }
}
