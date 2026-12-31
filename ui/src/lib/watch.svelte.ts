// A measuring session as the interface sees it: which view was open, how long
// things took, what was loaded twice. The core measures the processes beside it.
// Only kinds and numbers are noted. No title, search, address or account.
import { app } from './app.svelte';
import { report, type Raw } from './report';
import type { Note } from './requests';
import { shelf } from '../media/shelf.svelte';
import { weigh } from '../../../shared/weigh';

type Event = Record<string, string | number | boolean | null | undefined>;
const FLUSH_MS = 4000;

/** What the open 3D object holds on the graphics card. Set by the view that shows it. */
export const scene: { held: (() => Record<string, number | boolean | string>) | null } = { held: null };

class Watch {
  since = $state<number | null>(null);
  /** Where the last report lies, or why there is none. */
  last = $state('');
  busy = $state(false);
  #lines: string[] = [];
  #stop: (() => void)[] = [];

  /** The last of each kind that stays true until it changes, so that nothing is noted twice. */
  #same = new Map<string, string>();

  /** Notes wait a few seconds before they are written, so each says how long ago it happened (`at` is the time in this session). */
  #note(e: Event) { this.#lines.push(JSON.stringify({ at: this.since === null ? null : Date.now() - this.since, ...e })); }
  #state(e: Event, k = String(e.k)) { const v = JSON.stringify(e); if (this.#same.get(k) !== v) { this.#same.set(k, v); this.#note(e); } }

  async start() {
    if (this.since !== null || this.busy) return;
    this.busy = true;
    try { await app.measure.start(); } catch (e) { this.last = `The session could not start. ${String(e)}`; this.busy = false; return; }
    this.busy = false;
    this.last = '';
    this.#lines = [];
    this.#same.clear();
    this.since = Date.now();
    this.#held('begin');
    this.#follow();
  }

  /** What the interface keeps and has under way. */
  #held(when: 'begin' | 'end' | 'during') { this.#note({ k: 'held', when, pages: app.pagesKept, albums: shelf.albums, asked: app.requests.pending, sources: app.sources.pending, open: app.core.providers.filter((p) => p.connection === 'ready').length, asleep: app.core.providers.filter((p) => p.connection === 'asleep').length }); }

  async stop() {
    if (this.since === null || this.busy) return;
    this.busy = true;
    this.#held('end');
    this.#stop.forEach((f) => f());
    this.#stop = [];
    this.since = null;
    try {
      await this.#flush();
      const raw: Raw = await app.measure.stop();
      this.last = await app.measure.save(raw.dir, report(raw));
    } catch (e) { this.last = `The report was not written. ${String(e)}`; }
    this.busy = false;
  }

  async #flush() {
    const lines = this.#lines.splice(0);
    if (lines.length) await app.measure.note(lines);
  }

  #follow() {
    const undo = this.#stop, every = (ms: number, f: () => void) => { const t = setInterval(f, ms); undo.push(() => clearInterval(t)); };
    every(FLUSH_MS, () => void this.#flush().catch(() => {}));

    app.requests.heard = (n: Note) => this.#note({ k: 'ask', p: n.provider, op: n.op, pr: n.priority, o: n.outcome, w: Math.round(n.waited), ms: Math.round(n.took) });
    app.sources.heard = app.requests.heard;
    undo.push(() => { app.requests.heard = app.sources.heard = null; });

    // Where the listener is, and how long each page took to appear.
    undo.push($effect.root(() => {
      $effect(() => { this.#state({ k: 'view', p: app.core.active, v: app.nowPlaying ? `player ${app.panel}` : app.route.view === 'open' ? app.route.item.kind : app.route.view, ui: app.settings.profile }); });
      $effect(() => {
        const p = app.core.active, v = app.route.view, from = performance.now();
        if (app.page.status !== 'loading') return;
        // Runs when the page changes again, with whatever became of it.
        return () => this.#note({ k: 'page', p, v, ms: Math.round(performance.now() - from), o: app.page.status === 'error' ? app.page.error.kind : app.page.status });
      });
      $effect(() => { this.#state({ k: 'play', p: app.core.active, s: app.playback.status, bad: !!app.playback.error }); });
      // Every service, not only the one in use: this shows when each is put to sleep and closed.
      $effect(() => { for (const p of app.core.providers) this.#state({ k: 'link', p: p.info.id, s: p.connection }, `link ${p.info.id}`); });
      // That the song changed, not which one it is.
      let song: string | undefined;
      $effect(() => { const id = app.playback.item?.id, p = app.core.active; if (id && id !== song) { song = id; this.#note({ k: 'song', p }); } });
      $effect(() => { if (app.notice) this.#note({ k: 'notice', p: app.core.active }); });
    }));

    // What the interface itself loads. Pictures from other hosts do not tell their size.
    const seen = new Set<string>();
    const watch = (type: string, f: (e: PerformanceEntry) => void) => {
      try { const o = new PerformanceObserver((l) => l.getEntries().forEach(f)); o.observe({ type }); undo.push(() => o.disconnect()); } catch { /* This web view does not offer it. */ }
    };
    const files = new Map<string, { n: number; again: number; ms: number; most: number; bytes: number }>();
    watch('resource', (e) => {
      const r = e as PerformanceResourceTiming, host = new URL(r.name, location.href).host, f = files.get(host) ?? { n: 0, again: 0, ms: 0, most: 0, bytes: 0 };
      f.n++; if (seen.has(r.name)) f.again++; seen.add(r.name);
      f.ms += r.duration; f.most = Math.max(f.most, r.duration); f.bytes += r.transferSize || 0;
      files.set(host, f);
    });
    every(10_000, () => { for (const [h, f] of files) this.#note({ k: 'files', h, n: f.n, again: f.again, ms: Math.round(f.ms), most: Math.round(f.most), b: f.bytes }); files.clear(); });
    watch('longtask', (e) => this.#note({ k: 'long', ms: Math.round(e.duration) }));

    const own = () => this.#note({ k: 'weight', of: 'interface', ...weigh() });
    own(); every(20_000, own);

    every(20_000, () => this.#held('during'));
    let was = false;
    every(2000, () => {
      const held = scene.held?.();
      if (held) this.#note({ k: 'scene', format: shelf.format, out: shelf.pose.out, extra: !!shelf.pose.extra, ...held }); else if (was) this.#note({ k: 'scene', closed: true });
      was = !!held;
    });
    every(10_000, () => { const m = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory; this.#note({ k: 'heap', b: m?.usedJSHeapSize ?? null, nodes: document.getElementsByTagName('*').length, waiting: app.requests.pending, hidden: document.hidden }); });
  }
}
export const watch = new Watch();
