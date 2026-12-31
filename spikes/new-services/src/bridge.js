// Runs inside the official page. Reads state and uses the page's own controls.
// It does not touch adverts, copy protection, downloads, cookies or tokens.
(() => {
  if (window.top !== window || window.__taorus) return;
  const site = [['spotify', /^open\.spotify\.com$/], ['apple', /^(music|beta\.music)\.apple\.com$/], ['deezer', /^www\.deezer\.com$/]].find(([, r]) => r.test(location.hostname))?.[0];
  if (!site) return;
  // These players keep their sound element out of the page, so it is remembered when it starts.
  const seen = new Set(), play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a) { seen.add(this); return play.apply(this, a); };
  // The page tells the system how to pause, skip and seek. The same functions work here.
  const can = {}, set = MediaSession.prototype.setActionHandler;
  MediaSession.prototype.setActionHandler = function (name, f) { can[name] = f; return set.call(this, name, f); };

  let encrypted = [], waits = 0;
  const watch = new WeakSet();
  const media = () => {
    const all = [...new Set([...seen, ...document.querySelectorAll('audio, video')])];
    for (const m of all) if (!watch.has(m)) { watch.add(m); m.addEventListener('encrypted', (e) => { if (!encrypted.includes(e.initDataType)) encrypted.push(e.initDataType); }); m.addEventListener('waiting', () => { waits++; }); }
    return all.find((m) => !m.paused && !m.muted) || all.find((m) => m.currentTime > 0) || all[0];
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const now = () => { const m = media(); return { playing: !!m && !m.paused && !m.ended, at: m ? +m.currentTime.toFixed(1) : null, length: m && isFinite(m.duration) ? Math.round(m.duration) : null, error: m?.error ? `${m.error.code} ${m.error.message}` : null }; };
  const title = () => navigator.mediaSession.metadata?.title ?? null;
  const advert = () => site === 'spotify' && (/advert|spotify/i.test(title() ?? '') || !!document.querySelector('[data-testid="context-item-info-ad-subtitle"], [data-testid="ad-link"]'));
  const send = (kind, data) => window.__TAURI__?.core.invoke('report', { state: { kind, ...data } }).catch(() => {});

  async function systems() {
    const out = {};
    for (const ks of ['com.widevine.alpha', 'com.microsoft.playready.recommendation', 'com.apple.fps', 'com.apple.fps.1_0', 'com.apple.fps.2_0']) for (const type of ['cenc', 'sinf']) {
      try { const a = await navigator.requestMediaKeySystemAccess(ks, [{ initDataTypes: [type], audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"' }] }]); await a.createMediaKeys(); out[ks] = 'available'; break; } catch (e) { out[ks] ??= `no, ${e.name}`; }
    }
    return out;
  }
  /** Whether a drawing may use the cover, which the records need. */
  async function cover() {
    const src = [...(navigator.mediaSession.metadata?.artwork ?? [])].at(-1)?.src;
    if (!src) return 'no cover given';
    const img = Object.assign(new Image(), { crossOrigin: 'anonymous', src });
    try { await img.decode(); const c = document.createElement('canvas').getContext('2d'); c.drawImage(img, 0, 0, 8, 8); c.getImageData(0, 0, 1, 1); return `readable, ${new URL(src).hostname}`; } catch { return `not readable, ${new URL(src).hostname}`; }
  }
  /** Whether levels of the sound can be read for a visualizer. Runs last, because it changes the sound's path. */
  async function levels() {
    const m = media();
    if (!m || m.paused) return 'nothing played';
    try {
      const ctx = new AudioContext(), an = ctx.createAnalyser(), buf = new Uint8Array(an.frequencyBinCount);
      ctx.createMediaElementSource(m).connect(an); an.connect(ctx.destination);
      await ctx.resume();
      let peak = 0;
      for (let i = 0; i < 20; i++) { await sleep(100); an.getByteFrequencyData(buf); peak = Math.max(peak, ...buf); }
      return peak ? `readable, peak ${peak}` : 'silent, probably blocked';
    } catch (e) { return `failed, ${e.name}`; }
  }
  const use = async (name, detail = {}) => { const f = can[name]; if (!f) return false; await f({ action: name, ...detail }); return true; };
  const until = async (ok, s) => { for (let i = 0; i < s * 4; i++) { if (ok()) return true; await sleep(250); } return false; };

  let busy = false;
  async function test() {
    if (busy) return;
    busy = true;
    const say = (step, result) => send('step', { step, result });
    try {
      say('System', { hidden: document.hidden, browser: navigator.userAgent, protection: await systems(), controls: Object.keys(can).filter((k) => can[k]) });
      if (!now().playing) { say('Stopped', 'Start a song on the official page first, then run the test again.'); return; }
      if (advert()) { say('Advert', 'waiting for it to end'); await until(() => !advert() && now().playing, 120); }
      // Previews end at 30 seconds, so a song has to get past that.
      const a = now(), began = Date.now();
      say('Song', a);
      await until(() => now().at > 45 || !now().playing || title() === null, 50);
      const b = now();
      say('Played', { ...b, seconds: Math.round((Date.now() - began) / 1000), waits, encrypted });
      say('Cover', await cover());
      if (b.length > 90) { const to = Math.round(b.length / 2), did = (await use('seekto', { seekTime: to })); await sleep(4000); say('Seek', { asked: to, offered: did, ...now() }); } else say('Seek', 'song too short to tell');
      say('Pause', { offered: await use('pause'), ...(await sleep(1500), now()) });
      say('Play', { offered: await use('play'), ...(await sleep(2500), now()) });
      const t = title();
      say('Next', { offered: await use('nexttrack'), changed: await until(() => title() !== t && now().playing, 12), advert: advert(), ...now() });
      if (!advert()) say('Sound levels', await levels());
      say('Done', document.hidden ? 'the page was hidden all the way' : 'the page counted as visible');
    } catch (e) { say('Failed', String(e).slice(0, 200)); } finally { busy = false; }
  }
  Object.defineProperty(window, '__taorus', { value: (action) => { if (action === 'test') void test(); else void use(action); } });
  setInterval(() => send('state', { page: location.hostname, title: title(), advert: advert(), hidden: document.hidden, ...now() }), 1000);
})();
