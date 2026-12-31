// Questions to the open databases and to Apple's public pages. They have a line
// of their own for each host, because each has its own rules: MusicBrainz takes
// one at a time, the others a few. The artist on screen goes before a booklet.
// A source that says it is busy is left alone for a while, longer each time.
// Answers are kept on disk by the core, so most questions are asked once.
import { DROPPED, type Note, type Priority } from './requests';

const AT_ONCE: Record<string, number> = { 'musicbrainz.org': 1, 'www.wikidata.org': 2, 'commons.wikimedia.org': 2, 'en.wikipedia.org': 2, 'es.wikipedia.org': 2, 'pt.wikipedia.org': 2, 'fr.wikipedia.org': 2, writer: 2 };
/** Pauses after "busy", in milliseconds. After the last one the question has failed. */
const PAUSES: Record<string, number[]> = { 'musicbrainz.org': [2000, 4000, 8000, 15_000], writer: [8000, 20_000] };
const PAUSE = [3000, 9000];
export const BUSY = /busy/i;

interface Job { url: string; send: (url: string) => Promise<string>; host: string; priority: Priority; since: number; tries: number; wanted: number; running: boolean; answer: Promise<string>; yes: (t: string) => void; no: (e: unknown) => void }

export class Sources {
  heard: ((n: Note) => void) | null = null;
  #shared = new Map<string, Job>();
  #queue: Job[] = [];
  #busy = new Map<string, number>();
  #until = new Map<string, number>();

  constructor(private send: (url: string) => Promise<string>, private now = () => performance.now(), private later: (f: () => void, ms: number) => void = (f, ms) => void setTimeout(f, ms)) {}

  get pending() { return this.#shared.size; }

  ask(url: string, priority: Priority = 2, signal?: AbortSignal, send = this.send): Promise<string> {
    if (signal?.aborted) return Promise.reject(DROPPED);
    let j = this.#shared.get(url);
    if (j) { j.wanted++; j.priority = Math.min(j.priority, priority) as Priority; }
    else {
      let yes!: Job['yes'], no!: Job['no'];
      const answer = new Promise<string>((a, b) => { yes = a; no = b; });
      j = { url, send, host: new URL(url).host, priority, since: this.now(), tries: 0, wanted: 1, running: false, answer, yes, no };
      this.#shared.set(url, j);
      this.#queue.push(j);
    }
    const job = j;
    signal?.addEventListener('abort', () => {
      if (--job.wanted > 0 || job.running || !this.#queue.includes(job)) return;
      this.#queue.splice(this.#queue.indexOf(job), 1);
      this.#end(job, 'dropped', 0);
      job.no(DROPPED);
    }, { once: true });
    this.#next(job.host);
    return job.answer;
  }

  #end(j: Job, outcome: Note['outcome'], took: number) {
    this.#shared.delete(j.url);
    this.heard?.({ provider: j.host, op: 'source', priority: j.priority, outcome, waited: this.now() - j.since - took, took });
  }
  #next(host: string) {
    if (this.now() < (this.#until.get(host) ?? 0)) return;
    while ((this.#busy.get(host) ?? 0) < (AT_ONCE[host] ?? 3)) {
      const first = this.#queue.filter((j) => j.host === host).reduce<Job | null>((a, b) => (a && a.priority <= b.priority ? a : b), null);
      if (!first) return;
      this.#queue.splice(this.#queue.indexOf(first), 1);
      void this.#run(first);
    }
  }
  async #run(j: Job) {
    const start = this.now(), pauses = PAUSES[j.host] ?? PAUSE;
    j.running = true;
    this.#busy.set(j.host, (this.#busy.get(j.host) ?? 0) + 1);
    try {
      const text = await j.send(j.url);
      this.#end(j, 'done', this.now() - start);
      j.yes(text);
    } catch (e) {
      const pause = BUSY.test(String(e)) ? pauses[j.tries++] : undefined;
      if (pause && j.wanted > 0) {
        j.running = false;
        this.#queue.push(j);
        this.#until.set(j.host, this.now() + pause);
        this.later(() => this.#next(j.host), pause + 20);
      } else { this.#end(j, 'failed', this.now() - start); j.no(e); }
    }
    this.#busy.set(j.host, this.#busy.get(j.host)! - 1);
    this.#next(j.host);
  }
}
