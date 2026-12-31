// Changes the interface again and again in a real browser and looks whether anything got lost.
// Every profile in ui/src/profiles/index.ts is tested, so a new one is tested too:  npm run test:profiles
// It uses the Chrome or Edge of this computer and the made-up music of lib/mock.ts. It proves nothing
// about a real service or about the window of Windows, macOS or Linux.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const SERVICES = ['tidal', 'youtube-music', 'spotify', 'apple-music', 'deezer'];
const VIEWS = ['home', 'explore', 'search', 'album', 'artist', 'library', 'player'];
const SHAPES = { landscape: { width: 1280, height: 800 }, portrait: { width: 620, height: 980 } };

const server = await createServer({ configFile: 'vite.config.ts', logLevel: 'error', server: { port: 5199, strictPort: false } });
await server.listen();
const at = server.resolvedUrls.local[0];
// `--no-sandbox` only because containers run as root. The page is our own.
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])];
let browser;
for (const channel of ['chrome', 'msedge']) browser ??= await chromium.launch({ channel, args }).catch(() => undefined);
if (!browser) { console.error('This test needs Google Chrome or Microsoft Edge.'); await server.close(); process.exit(2); }

const wrong = [], did = {};
const count = (what, n = 1) => { did[what] = (did[what] ?? 0) + n; };
const ok = (yes, what) => { if (!yes) wrong.push(what); };

/** A window with the app in it. `app` and `PROFILES` of the page are the app's own, not copies. */
async function open(service, shape, quiet = false) {
  const page = await (await browser.newContext({ viewport: SHAPES[shape], reducedMotion: quiet ? 'reduce' : 'no-preference' })).newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 160)));
  await page.goto(`${at}?provider=${service}&profile=auto`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('button').length > 8, null, { timeout: 30_000 });
  await page.evaluate(async () => {
    const [{ app }, { PROFILES }] = await Promise.all([import('/src/lib/app.svelte.ts'), import('/src/profiles/index.ts')]);
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    const till = async (yes, ms = 5000) => { for (const end = performance.now() + ms; performance.now() < end; await pause(25)) if (yes()) return true; return false; };
    const seen = (name) => [...document.querySelectorAll('button')].some((b) => name.test(b.getAttribute('aria-label') ?? b.textContent ?? '') && b.getClientRects().length > 0);
    let shell = null;
    /** Chooses a profile and waits until another interface stands. */
    const wear = async (id) => {
      if (app.settings.profile === id && shell === id) return true;
      const before = document.querySelector('#app')?.firstElementChild;
      await app.save({ profile: id });
      const there = shell === null || (await till(() => document.querySelector('#app')?.firstElementChild !== before));
      shell = id;
      await pause(120);
      return there;
    };
    const facts = () => ({ song: app.playback.item?.id, playing: app.playback.status, queue: app.queue.items.map((i) => i.id).join() + '@' + app.queue.index, page: app.page, route: app.route, service: app.core.active, large: app.nowPlaying, at: app.position });
    Object.assign(window, { t: { app, PROFILES, pause, till, seen, wear, facts } });
  });
  return page;
}

async function views(service, shape) {
  const page = await open(service, shape, true);
  const result = await page.evaluate(async (VIEWS) => {
    const { app, PROFILES, pause, till, seen, wear } = window.t, bad = [];
    let n = 0;
    for (const p of PROFILES) {
      await wear(p.id);
      for (const v of VIEWS) {
        if (v === 'explore' && !app.offers('explore')) continue;
        app.nowPlaying = false;
        if (v === 'home' || v === 'explore') app.go({ view: v });
        else if (v === 'search') app.search('night');
        else if (v === 'library') app.go({ view: 'library', section: app.provider.info.library[0] });
        else if (v === 'player') app.nowPlaying = true;
        else app.go({ view: 'open', item: { ...app.playback.item, kind: v, id: `${v}1`, title: 'Something', play: null, open: { x: 1 } } });
        await till(() => app.page.status === 'ready');
        await pause(v === 'player' ? 250 : 80);
        n++;
        const say = (what) => bad.push(`${p.id}, ${v}: ${what}`);
        if (document.body.innerText.length < 40) say('almost empty');
        if (!seen(/^(Play|Pause)$/)) say('no play button');
        // They may be one press away, behind the button for the places on a narrow window.
        if (v !== 'player' && !seen(/settings/i)) {
          const more = [...document.querySelectorAll('button[aria-expanded="false"]')].find((b) => /menu|places|library/i.test(b.getAttribute('aria-label') ?? ''));
          more?.click();
          if (!more || !(await till(() => seen(/settings/i), 600))) say('no way to the settings');
          more?.click();
        }
        if (document.documentElement.scrollWidth > innerWidth + 1) say('wider than the window');
      }
    }
    return { n, bad };
  }, VIEWS);
  count('views', result.n);
  for (const x of [...result.bad, ...page.errors]) wrong.push(`${service}, ${shape}: ${x}`);
  await page.context().close();
}

async function changes(service, shape, large) {
  const page = await open(service, shape), where = `${service}, ${shape}, ${large ? 'large player' : 'page'}`;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  // The browser lets go of the last interface a moment after it is gone.
  const nodes = async () => { await page.waitForTimeout(1200); await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'Nodes').value; };
  const round = (times) => page.evaluate(async ([times, large]) => {
    const { app, PROFILES, wear, facts, pause } = window.t, bad = [], sizes = {};
    app.nowPlaying = large;
    await wear(PROFILES[0].id);
    const first = facts();
    let last = first.at, n = 0;
    for (let k = 0; k < times; k++) for (const p of [...PROFILES.slice(1), PROFILES[0]]) {
      if (!(await wear(p.id))) bad.push(`${p.id} did not appear`);
      await pause(large ? 450 : 60);
      const now = facts();
      for (const key of ['song', 'playing', 'queue', 'page', 'route', 'service', 'large']) if (now[key] !== first[key]) bad.push(`${p.id} changed ${key}`);
      // Small corrections to the clock are normal: it runs ahead between two messages of the player.
      if (now.at < last - 0.5) bad.push(`the song went back ${(last - now.at).toFixed(1)} s at ${p.id}`);
      last = now.at; n++;
      (sizes[p.id] ??= []).push(document.querySelectorAll('body *').length);
    }
    return { n, bad, sizes };
  }, [times, large]);
  // The first round loads code and fonts and draws pictures for the first time.
  await round(1);
  const before = await nodes(), result = await round(2), after = await nodes();
  count('changes', result.n);
  for (const x of [...new Set(result.bad), ...page.errors]) wrong.push(`${where}: ${x}`);
  for (const [id, [a, b]] of Object.entries(result.sizes)) ok(Math.abs(a - b) <= 6, `${where}: ${id} had ${a} elements, then ${b}`);
  ok(after - before < before * 0.05, `${where}: the page kept ${after - before} nodes of interfaces that are gone (${before} before)`);
  await page.context().close();
}

/** A profile that breaks, while its code loads or while it draws. */
async function broken() {
  const page = await open('tidal', 'landscape');
  const result = await page.evaluate(async () => {
    const { app, PROFILES, seen, till, facts, pause } = window.t, bad = [], tidal = PROFILES.find((p) => p.home === 'tidal');
    const ways = { loading: () => Promise.reject(new Error('test: no code')), drawing: async () => ({ default: () => { throw new Error('test: no drawing'); } }) };
    let n = 0;
    for (const [how, load] of Object.entries(ways)) {
      PROFILES.push({ ...tidal, id: `test-${how}`, name: `Test ${how}`, home: undefined, load });
      const before = facts();
      app.say('');
      await app.save({ profile: `test-${how}` });
      if (!(await till(() => app.settings.profile === 'auto'))) bad.push(`${how}: the broken profile is still chosen`);
      await pause(300);
      if (!seen(/^(Play|Pause)$/) || !seen(/settings/i)) bad.push(`${how}: no interface came back`);
      if (!/stopped working/.test(app.notice ?? '')) bad.push(`${how}: nothing was said`);
      if (facts().song !== before.song || facts().playing !== before.playing) bad.push(`${how}: the music noticed`);
      n++;
    }
    return { n, bad };
  });
  count('broken profiles', result.n);
  for (const x of result.bad) wrong.push(`broken, ${x}`);
  await page.context().close();
}

const started = performance.now(), jobs = [broken, ...SERVICES.flatMap((s) => Object.keys(SHAPES).map((shape) => () => views(s, shape))), ...SERVICES.map((s, n) => () => changes(s, n % 2 ? 'portrait' : 'landscape', false)), () => changes('tidal', 'landscape', true)];
const only = process.argv[2];
const next = jobs.values();
await Promise.all([1, 2, 3, 4].map(async () => { for (const job of next) { if (only && !String(job).includes(only)) continue; await job().catch((e) => wrong.push(String(e).slice(0, 300))); } }));
await browser.close();
await server.close();
console.log(`${Object.entries(did).map(([k, n]) => `${n} ${k}`).join(', ')} in ${Math.round((performance.now() - started) / 1000)} s`);
if (wrong.length) { console.error(`${wrong.length} problems:\n  ${wrong.slice(0, 30).join('\n  ')}`); process.exit(1); }
console.log('Nothing got lost.');
