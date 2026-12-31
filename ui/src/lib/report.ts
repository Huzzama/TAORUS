// Turns what a measuring session wrote down into a report that can be read.
// Every number comes from the session. What was not measured is said to be so.
export interface Process { pid: number; kind: string; private: number | null; working: number | null; committed?: number | null; cpu: number | null; io: number | null; gpu: number | null; gpu_dedicated: number | null; gpu_shared: number | null }
export interface Sample { t: number; processes: Process[]; traffic: Record<string, [number, number, number, number]> }
export interface Happening { t: number; e: Record<string, string | number | boolean | null> & { k: string } }
export interface Raw { dir: string; seconds: number; samples: string; events: string; system: { os: string; arch: string; version: string; build: string; cores: number; web_view: string } }

const lines = <T>(text: string): T[] => text.split('\n').flatMap((l) => { try { return l ? [JSON.parse(l) as T] : []; } catch { return []; } });
const MB = 1024 * 1024;
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0), mean = (l: number[]) => (l.length ? sum(l) / l.length : NaN);
const share = (l: number[], q: number) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : NaN; };
const show = (v: number, digits = 0) => (Number.isFinite(v) ? v.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits }) : 'not available');
const clock = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
const table = (head: string[], rows: (string | number)[][]) => (rows.length ? [`| ${head.join(' | ')} |`, `|${head.map((_, n) => (n ? '---:' : '---')).join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n') : 'Nothing was recorded.');
type Field = 'private' | 'working' | 'committed' | 'cpu' | 'io' | 'gpu' | 'gpu_dedicated' | 'gpu_shared';
/** All processes together, or null when the system told nothing. */
const total = (s: Sample, f: Field) => { const l = s.processes.map((p) => p[f]).filter((v): v is number => v != null); return l.length ? sum(l) : null; };

export function report(raw: Raw): string {
  const samples = lines<Sample>(raw.samples).filter((s) => s.processes.length), events = lines<Happening>(raw.events).map((x) => (typeof x.e.at === 'number' ? { ...x, t: x.e.at } : x)), of = (k: string) => events.filter((x) => x.e.k === k);
  const series = (f: Field) => samples.map((s) => ({ t: s.t, v: total(s, f) })).filter((x): x is { t: number; v: number } => x.v !== null);
  const line = (name: string, f: Field, unit: number, digits = 0) => { const s = series(f), v = s.map((x) => x.v / unit), top = s.reduce((a, b) => (b.v > a.v ? b : a), s[0]); return [name, show(v[0] ?? NaN, digits), show(mean(v), digits), show(share(v, 0.5), digits), show(top ? top.v / unit : NaN, digits), top ? clock(top.t) : '', show(v.at(-1) ?? NaN, digits)]; };
  const HEAD = ['', 'First', 'Average', 'Median', 'Highest', 'at', 'Last'];

  // What was open at a moment.
  const at = (k: string) => { const l = of(k); return (t: number) => { let found: Happening | null = null; for (const x of l) { if (x.t > t) break; found = x; } return found?.e ?? null; }; };
  const view = at('view'), play = at('play'), scene = at('scene');
  const group = (name: (s: Sample) => string | null) => { const m = new Map<string, Sample[]>(); for (const s of samples) { const n = name(s); if (n) m.set(n, [...(m.get(n) ?? []), s]); } return [...m]; };
  const rows = (g: [string, Sample[]][]) => g.map(([n, l]) => { const v = (f: Field) => l.map((s) => total(s, f)).filter((x): x is number => x !== null); return [n, show((l.length * 2) / 60, 1), show(mean(v('private')) / MB), show(Math.max(...v('private')) / MB), show(mean(v('cpu')), 1), show(share(v('cpu'), 0.95), 1), show(mean(v('gpu')), 1), show(mean(v('io')) / 1024)]; });
  const BY = ['', 'Minutes', 'Memory, average MB', 'highest', 'Processor, average %', '95th', 'Graphics %', 'KB/s'];

  const kinds = new Map<string, { v: number[]; cpu: number[]; pids: Set<number> }>();
  for (const s of samples) {
    const now = new Map<string, { v: number; cpu: number }>();
    for (const p of s.processes) { const k = now.get(p.kind) ?? { v: 0, cpu: 0 }; k.v += p.private ?? 0; k.cpu += p.cpu ?? 0; now.set(p.kind, k); const all = kinds.get(p.kind) ?? { v: [], cpu: [], pids: new Set() }; all.pids.add(p.pid); kinds.set(p.kind, all); }
    for (const [n, k] of now) { kinds.get(n)!.v.push(k.v / MB); kinds.get(n)!.cpu.push(k.cpu); }
  }

  // Memory after each change of service, and after an object is closed.
  const near = (t: number) => { const s = samples.find((x) => x.t >= t); const v = s && total(s, 'private'); return v ? v / MB : NaN; };
  const switches = of('view').filter((x, n, l) => n > 0 && x.e.p !== l[n - 1].e.p);
  const closed = of('scene').filter((x) => x.e.closed);

  // The slope over the second half says whether it still grows.
  const half = series('private').slice(Math.floor(samples.length / 2)), mt = mean(half.map((x) => x.t)), mv = mean(half.map((x) => x.v));
  const slope = half.length >= 20 ? (sum(half.map((x) => (x.t - mt) * (x.v - mv))) / sum(half.map((x) => (x.t - mt) ** 2))) * 60_000 / MB : NaN;

  // When memory changed most within ten seconds, and what went on then. Changes that overlap count once.
  const asked = series('committed').length ? series('committed') : series('private');
  const steps = asked.flatMap((x, n) => (n >= 5 ? [{ t: x.t, by: (x.v - asked[n - 5].v) / MB }] : []));
  const largest = (sign: 1 | -1) => { const out: typeof steps = []; for (const x of steps.filter((x) => x.by * sign > 15).sort((a, b) => (b.by - a.by) * sign)) if (out.length < 8 && out.every((o) => Math.abs(o.t - x.t) > 12_000)) out.push(x); return out.sort((a, b) => a.t - b.t); };
  const said = ({ e: x }: Happening): string | null => x.k === 'link' ? `${x.p} ${({ loading: 'opens', ready: 'is ready', asleep: 'sleeps', closed: 'was closed', unreachable: 'does not answer' } as Record<string, string>)[String(x.s)] ?? x.s}` : x.k === 'view' ? `${x.p}: ${x.v}` : x.k === 'scene' ? (x.closed ? 'object closed' : `object: ${x.format ?? '3D'}`) : x.k === 'song' ? 'song changed' : null;
  const during = (t: number) => { const l = [...new Set(events.filter((x) => x.t > t - 14_000 && x.t <= t).flatMap((x) => said(x) ?? []))]; return l.length ? l.slice(0, 6).join(', ') : 'nothing noted'; };
  const stood = (from: number, to: number, f: Field) => { const v = samples.filter((x) => x.t >= from && x.t <= to).map((x) => total(x, f)).filter((x): x is number => x !== null); return mean(v) / MB; };
  const last = samples.at(-1)?.t ?? 0, begin = of('held').find((x) => x.e.when === 'begin')?.e, end = of('held').filter((x) => x.e.when === 'end').at(-1)?.e, stay = of('held').map((x) => x.e);
  const links = of('link'), names = [...new Set(links.map((x) => String(x.e.p)))];
  const lives = names.map((n) => {
    const l = links.filter((x) => x.e.p === n), long = (s: string) => sum(l.map((x, i) => (x.e.s === s ? (l[i + 1]?.t ?? Math.max(raw.seconds * 1000, x.t)) - x.t : 0))) / 60_000, times = (s: string) => l.filter((x, i) => i > 0 && x.e.s === s).length;
    return [n, show(long('ready') + long('loading'), 1), show(long('asleep'), 1), show(long('closed'), 1), times('asleep'), times('closed'), String(l.at(-1)?.e.s)];
  });
  const shut = links.filter((x, i) => x.e.s === 'closed' && links.slice(0, i).some((y) => y.e.p === x.e.p));

  const traffic = samples.at(-1)?.traffic ?? {}, loaded = sum(Object.values(traffic).map((t) => t[0]));
  const bursts = samples.slice(1).map((s, n) => ({ t: s.t, b: sum(Object.values(s.traffic).map((x) => x[0])) - sum(Object.values(samples[n].traffic).map((x) => x[0])) })).filter((x) => x.b > 2 * MB).sort((a, b) => b.b - a.b).slice(0, 10);

  const asks = of('ask').map((x) => x.e), ops = [...new Set(asks.map((a) => `${a.p} ${a.op}`))].sort();
  const files = new Map<string, number[]>();
  for (const { e } of of('files')) { const f = files.get(String(e.h)) ?? [0, 0, 0, 0, 0]; files.set(String(e.h), [f[0] + Number(e.n), f[1] + Number(e.again), f[2] + Number(e.ms), Math.max(f[3], Number(e.most)), f[4] + Number(e.b)]); }
  const pages = of('page').map((x) => x.e), waits = pages.filter((p) => Number(p.ms) > 5000 || !['ready', 'loading'].includes(String(p.o)));
  const stops = of('play').filter((x, n, l) => x.e.s === 'buffering' && n > 0 && l[n - 1].e.s === 'playing').length;
  const held = of('scene').filter((x) => !x.e.closed).map((x) => x.e), most = (k: string) => Math.max(...held.map((h) => Number(h[k] ?? NaN)).filter(Number.isFinite));
  const weights = [...new Set(of('weight').map((x) => String(x.e.of)))].map((n) => [n, of('weight').map((x) => x.e).filter((e) => e.of === n)] as const);
  const none = samples.length === 0;

  return `# Real-world session report

Written by TAORUS from its own measurements. Tables hold measured values. "Not available" means that this system does not tell. The recommendations at the end need a person or a later analysis.

## A. Test environment

${table(['', ''], [['Operating system', `${raw.system.os}, ${raw.system.arch}`], ['Processor threads', raw.system.cores], ['TAORUS', `${raw.system.version}, ${raw.system.build} build`], ['Web view', raw.system.web_view], ['3D drawing', held.length ? `${held[0].api}, ${held[0].card}` : 'no object was opened'], ['Length', `${clock(raw.seconds * 1000)}, ${samples.length} samples, one every two seconds`], ['Tools', raw.system.os === 'windows' ? 'Windows performance counters, WebView2 process list and network events' : '/proc, for all processes that TAORUS started']])}

Memory is the private working set: what belongs to these processes alone and lies in memory. "Asked for" also counts what the system has moved to disk, so memory that only moved does not look saved. Processor values are percent of **one** core and cover TAORUS with all its web view processes.

## B. Memory, C. Processor, E. Graphics

${none ? 'This system does not tell what the processes use.' : table(HEAD, [line('Memory, MB', 'private', MB), line('Asked for, in memory or on disk, MB', 'committed', MB), line('Processor, % of one core', 'cpu', 1, 1), line('Read and written, KB/s', 'io', 1024), line('Graphics, %', 'gpu', 1, 1), line('Graphics memory of its own, MB', 'gpu_dedicated', MB), line('Graphics memory shared, MB', 'gpu_shared', MB)])}

Growth over the second half: ${show(slope, 1)} MB a minute. A steady rise can be a leak, or simply more pages opened.

### By process

${table(['', 'Memory, average MB', 'Highest', 'Processor, average %', 'Processes seen'], [...kinds].map(([k, v]) => [k, show(mean(v.v)), show(Math.max(...v.v)), show(mean(v.cpu), 1), v.pids.size]))}

### What the pages hold

Unpacked, as numbers only. The average and the highest of one count every 20 seconds. "Interface" is TAORUS itself, the others are the hidden official pages.

${table(['', 'Pictures', 'MB', 'highest MB', 'Films', 'of these playing', 'MB', 'Canvases', 'MB', 'Frames', 'Elements', 'Animations'], weights.map(([n, l]) => { const a = (k: string) => mean(l.map((x) => Number(x[k]))), top = (k: string) => Math.max(...l.map((x) => Number(x[k]))); return [n, show(a('pictures')), show(a('pictureMb')), show(top('pictureMb')), show(top('films')), show(top('playing')), show(top('filmMb')), show(top('canvases')), show(top('canvasMb')), show(top('frames')), show(a('nodes')), show(a('moving'))]; }))}

### By service in use

${table(BY, rows(group((s) => (view(s.t)?.p as string) ?? null)))}

### By view

${table(BY, rows(group((s) => (view(s.t)?.v as string) ?? null)))}

### While nothing plays, while music plays, with an object on screen

${table(BY, rows(group((s) => { const o = scene(s.t); return o && !o.closed ? `Object shown: ${o.extra ? (o.format === 'vinyl' ? 'poster' : 'booklet') : o.format ?? '3D'}` : play(s.t)?.s === 'playing' ? 'Music, no object' : 'Nothing plays'; })))}

### When it rose most

Within ten seconds, by at least 15 MB of what was asked for. The last column is what was noted in the same seconds. It may be the cause, or only happen at the same time.

${table(['', 'MB', 'Meanwhile'], largest(1).map((x) => [clock(x.t), `+${show(x.by)}`, during(x.t)]))}

### When it fell most

${table(['', 'MB', 'Meanwhile'], largest(-1).map((x) => [clock(x.t), show(x.by), during(x.t)]))}

### Before and after

The first and the last 30 seconds. Compare them only when the same things were open at both times.

${table(['', 'Beginning', 'End', 'Highest'], [
    ['In memory, MB', show(stood(0, 30_000, 'private')), show(stood(last - 30_000, last, 'private')), show(Math.max(...series('private').map((x) => x.v / MB)))],
    ['Asked for, MB', show(stood(0, 30_000, 'committed')), show(stood(last - 30_000, last, 'committed')), show(Math.max(...series('committed').map((x) => x.v / MB)))],
    ...([['Services open', 'open'], ['Services asleep', 'asleep'], ['Pages kept by the interface', 'pages'], ['Albums with unpacked covers', 'albums'], ['Requests under way', 'asked'], ['Questions to open sources under way', 'sources']] as const).map(([n, k]) => [n, show(Number(begin?.[k] ?? NaN)), show(Number(end?.[k] ?? NaN)), show(Math.max(...stay.map((x) => Number(x[k] ?? NaN))))]),
  ])}

### The life of each service

${table(['', 'Open, minutes', 'Asleep', 'Closed', 'Put to sleep', 'Closed, times', 'At the end'], lives)}

### After a service was closed

${table(['', '', 'Before, MB', 'After 10 s', 'After 60 s'], shut.map((x) => [clock(x.t), String(x.e.p), show(near(x.t - 4000)), show(near(x.t + 10_000)), show(near(x.t + 60_000))]))}

### After changing service

${table(['', 'To', 'Before, MB', 'After 30 s', 'After 2 min'], switches.map((x) => [clock(x.t), String(x.e.p), show(near(x.t - 2000)), show(near(x.t + 30_000)), show(near(x.t + 120_000))]))}

### After closing an object

${table(['', 'Before, MB', 'After 30 s'], closed.map((x) => [clock(x.t), show(near(x.t - 4000)), show(near(x.t + 30_000))]))}

### 3D

${held.length ? table(['', 'Highest'], [['Textures', show(most('textures'))], ['Geometries', show(most('geometries'))], ['Draw calls per picture', show(most('calls'))], ['Triangles per picture', show(most('triangles'))], ['Shader programs', show(most('programs'))]]) : 'No object was opened.'}

## D. Network

Loaded by the official pages since the session began, as far as they tell. Parts that load in a frame or a worker of their own are missing: ${Object.keys(traffic).length ? `${show(loaded / MB, 1)} MB` : 'not available'}

Sent bytes are not available.

${table(['', 'MB', 'Requests', 'From its cache', 'Failed'], Object.entries(traffic).map(([p, t]) => [p, show(t[0] / MB, 1), t[1], t[2], t[3]]))}

More than 2 MB within two seconds:

${table(['', 'MB'], bursts.map((b) => [clock(b.t), show(b.b / MB, 1)]))}

### What the interface loaded

Pictures from other hosts do not tell their size to a page, so bytes are often missing. "Again" counts the same address asked for more than once, which the web view may answer from its cache.

${table(['', 'Files', 'Again', 'Average ms', 'Longest ms'], [...files].sort((a, b) => b[1][0] - a[1][0]).slice(0, 20).map(([h, f]) => [h, f[0], f[1], show(f[2] / f[0]), show(f[3])]))}

### Questions to the services

${table(['', 'Asked', 'Median ms', '95th', 'Longest', 'Failed', 'Joined', 'Dropped'], ops.map((n) => { const l = asks.filter((a) => `${a.p} ${a.op}` === n), took = l.filter((a) => a.o === 'done' || a.o === 'failed').map((a) => Number(a.ms)), c = (o: string) => l.filter((a) => a.o === o).length; return [n, took.length, show(share(took, 0.5)), show(share(took, 0.95)), show(Math.max(...took, 0)), c('failed'), c('shared'), c('dropped')]; }))}

## F. Behaviour

${table(['', ''], [['Songs', of('song').length], ['Pages that had to load', pages.length], ['Median time until shown', `${show(share(pages.map((p) => Number(p.ms)), 0.5))} ms`], ['95th', `${show(share(pages.map((p) => Number(p.ms)), 0.95))} ms`], ['Music stopped to load', `${stops} times`], ['Player reported a fault', `${of('play').filter((x) => x.e.bad).length} times`], ['A service stopped answering', `${links.filter((x) => x.e.s === 'unreachable').length} times`], ['The interface stood still for more than 50 ms', of('long').length ? `${of('long').length} times, longest ${show(Math.max(...of('long').map((x) => Number(x.e.ms))))} ms` : 'not once, or not available']])}

Pages that took longer than five seconds or failed:

${table(['', 'Page', 'ms', 'Result'], waits.map((p) => [String(p.p), String(p.v), Number(p.ms), String(p.o)]))}

## G. Recommendations

To be written from these numbers.
`;
}
