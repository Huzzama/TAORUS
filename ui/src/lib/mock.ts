// Invented music for working on the interface in a browser. Never shipped:
// the production build removes this file.
import type { AppState, Capability, Feature, Item, Page, Playback, ProviderId, Queue, Request } from '../../../shared';
import { merged, type Backend } from './backend';

const NAMES = ['Harbour Lights', 'Slow Meridian', 'Paper Weather', 'North Window', 'Copper Season', 'Everything Nearby', 'Low Tide Radio', 'Glass Orchard', 'Second Shadow', 'The Long Room'];
const PEOPLE = ['Ines Calloway', 'The Velour Hours', 'Tomas Reyes', 'Oda Lindqvist', 'Marble Kin'];
const HUES = [18, 42, 96, 172, 208, 262, 330, 8, 60, 130];

const art = (n: number) => {
  const h = HUES[n % 10], r = 60 + (n * 37) % 90;
  // `?far`: covers that only the core can read, as on TIDAL.
  if (new URLSearchParams(location.search).has('far')) return `https://resources.tidal.com/images/${n}/640x640.jpg`;
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><rect width="300" height="300" fill="hsl(${h} 38% 24%)"/><circle cx="${90 + (n * 53) % 140}" cy="${100 + (n * 31) % 110}" r="${r}" fill="hsl(${(h + 30) % 360} 60% 62%)"/><rect y="${190 + (n * 17) % 60}" width="300" height="120" fill="hsl(${h} 30% 13%)"/></svg>`);
};
const base = (n: number): Item => ({ id: 'm' + n, kind: 'track', title: NAMES[n % 10], subtitle: PEOPLE[n % 5], artists: [{ name: PEOPLE[n % 5], id: 'a' + (n % 5) }], album: { name: NAMES[(n + 3) % 10], id: 'b' + n }, artwork: art(n), motion: new URLSearchParams(globalThis.location?.search).get('moving'), duration: 150 + (n * 47) % 200, explicit: n % 4 === 1, quality: null, plays: null, tint: null, play: {}, open: null, saved: n % 5 === 0, save: {}, entry: 'e' + n, editable: false });
const track = (n: number, q: string | null): Item => ({ ...base(n), quality: q });
/** `?covers` leaves playlists without a picture of their own, as TIDAL often does. */
const bare = new URLSearchParams(location.search).has('covers');
const album = (n: number, kind: Item['kind'] = 'album'): Item => ({ ...base(n), ...(bare && kind === 'playlist' && n % 6 ? { artwork: null } : {}), id: kind + n, kind, subtitle: kind === 'album' ? `${PEOPLE[n % 5]} • 20${10 + n}` : kind === 'artist' ? 'Artist' : `${10 + n} tracks`, title: kind === 'artist' ? PEOPLE[n % 5] : NAMES[(n + 2) % 10], open: { n }, saved: false, editable: kind === 'playlist' && n % 2 === 0 });
const list = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const empty = { description: '', facts: [], filters: [], more: null, message: null, header: null, banner: null, album: null };

/** Every request, for the checks. */
const asked: string[] = ((window as unknown as Record<string, unknown>).taorusAsked = []);

export function mock(): Backend {
  const params = new URLSearchParams(location.search);
  let active: ProviderId = (['tidal', 'deezer', 'spotify', 'apple-music'] as const).find((p) => p === params.get('provider')) ?? 'youtube-music';
  let hung = 0;
  const noted: string[] = [];
  let settings = { profiles: {}, provider: active, profile: params.get('profile') ?? 'auto', volume: 0.7, acceptedNotice: !params.has('welcome'), reduceMotion: false, movingCovers: true, timedLyrics: false, quality: {}, backdrop: 'blur' as const, artistPages: params.has('artists'), themes: params.has('theme') ? Object.fromEntries(['tidal-default', 'ytmusic-default', 'deezer-default', 'spotify-default', 'apple-default'].map((p) => [p, { id: params.get('theme')!, background: params.get('bg'), accent: params.get('ac') }])) : {}, media: { enabled: params.has('media') || !params.has('flat'), format: (params.get('format') ?? 'auto') as 'auto', finish: (['black', 'artwork'].includes(params.get('finish') ?? '') ? params.get('finish') : params.has('finish') ? 'artwork' : 'black') as 'black', custom: params.has('custom'), colour: params.get('custom') ? '#' + params.get('custom') : null, finishes: params.has('only') ? params.get('only')!.split(',').filter(Boolean) as never : ['solid', 'translucent', 'smoke', 'marble', 'splatter', 'split', 'pinwheel', 'picture', 'glitter', 'tricolor'] as never, always: params.get('always') as never, consistent: params.has('keep'), photos: params.has('photos') ? true : null, facts: params.has('facts') ? true : params.has('askfacts') ? null : false, scans: params.has('scans'), research: params.has('research'), webPhotos: params.has('web') ? true : null, photoLimit: 5, candidateLimit: 100 }, trialServices: false };
  const q = () => (active === 'tidal' ? 'High' : null);
  /** `?odd` plays things that are not a song on an album, or that lack something. */
  const odd = (): Item[] => [
    track(2, q()), { ...track(4, q()), id: 'z4', album: null }, { ...track(5, q()), id: 'z5', album: null, artwork: null }, { ...track(6, q()), id: 'z6', album: null, duration: 5400, title: 'Two hours before sunrise', artists: [], subtitle: 'A long broadcast' },
    { ...track(7, q()), album: { name: 'An album that does not open', id: 'fail' } }, { ...track(8, q()), artwork: 'https://example.invalid/none.jpg' }, { ...track(9, q()), title: 'A song with an extraordinarily long name that goes on well past the edge of anything it could be printed on (2011 Remaster)', artists: [{ name: '\u6771\u4eac\u4e8b\u5909', id: null }], album: { name: '\u6559\u80b2 \u5b8c\u5168\u7248 \u8a18\u5ff5\u76e4', id: 'b9' } },
  ];
  /** `?mix` plays a long video: with parts, or with `=bare` without any. */
  const mix = (): Item => ({ ...track(4, null), id: 'invented-01', kind: 'video', album: null, title: 'NIGHT FERRY 2004 (invented jungle mix)', subtitle: 'Harbour Tapes', artists: [{ name: 'Harbour Tapes', id: 'a9' }], duration: 5076,
    artwork: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720"><rect width="1280" height="720" fill="#24505c"/><rect y="470" width="1280" height="250" fill="#c98350"/><circle cx="930" cy="250" r="150" fill="#f1e6d0"/><circle cx="300" cy="560" r="60" fill="#2b4a6f"/></svg>') });
  /** `?same` plays one album in order. */
  const same = (): Item[] => list(11, (i) => ({ ...track(3 + i, q()), album: { name: 'Copper Season', id: 'b3' }, artwork: art(3) }));
  let queue: Queue = params.has('mix') ? { items: [mix(), ...list(5, (i) => track(i, q()))], index: 0 } : params.has('odd') ? { items: odd(), index: 0 } : params.has('same') ? { items: same(), index: 0 } : { items: list(12, (i) => track(i, q())), index: 2 };
  let playback: Playback = { status: 'playing', item: queue.items[queue.index!], position: 63, duration: queue.items[queue.index!].duration!, volume: 0.7, shuffle: false, repeat: 'off', advert: params.has('ad'), preview: params.has('preview'), picture: params.has('video'), modes: params.has('switch') ? ['song', 'video'] : [], mode: params.has('switch') ? (params.has('video') ? 'video' : 'song') : null, quality: q() ? 'High, 16-bit 44.1 kHz' : 'Opus 136 kbps', qualities: active !== 'youtube-music' || params.has('in') ? [{ value: 'a', label: 'Low, 320 kbps' }, { value: 'b', label: 'High, lossless' }] : [], qualityChoice: 'b', error: null };
  let on: Parameters<Backend['listen']>[0];

  const caps = (): Record<string, Capability> => {
    const all: Feature[] = ['playback', 'seek', 'volume', 'shuffle', 'repeat', 'queue', 'home', 'explore', 'search', 'library', 'save', 'playlists', 'queueEdit', 'radio', 'lyrics', 'syncedLyrics', 'credits', 'chapters', 'audioQuality', 'video', 'preferences'];
    return Object.fromEntries(all.map((f) => [f, { status: 'available' }]));
  };
  const state = (): AppState => ({
    active, settings: { ...settings, provider: active }, playback, queue,
    providers: (['youtube-music', 'tidal', ...(active === 'youtube-music' || active === 'tidal' ? [] : [active])] as const).map((id) => ({
      info: { id, name: { tidal: 'TIDAL', deezer: 'Deezer', spotify: 'Spotify', 'apple-music': 'Apple Music', 'youtube-music': 'YouTube Music' }[id], library: id === 'apple-music' ? ['recent', 'artists', 'albums', 'tracks', 'videos', 'playlists'] : ['playlists', 'tracks', 'albums', 'artists', id === 'tidal' ? 'mixes' : 'recent'], capabilities: caps() as never, policy: { audioReactive: { status: 'available' }, attribution: '' }, elsewhere: ['Language', 'Your subscription'] },
      connection: params.has('down') ? 'unreachable' : 'ready', account: params.has('in') ? 'signedIn' : 'signedOut', attention: params.has('attention') ? 'TIDAL wants to check that you are a person. Open the TIDAL page to continue.' : null,
    })),
  });
  /** `?twice`: services do name one entry twice in a list now and then. The page must survive it. */
  const twice = (p: Page): Page => (params.has('twice') ? { ...p, sections: p.sections.map((x) => ({ ...x, items: x.items.flatMap((i) => [i, i]) })) } : p);
  const page = (r: Request): Page => {
    if ((active === 'spotify' || active === 'apple-music') && r.op === 'explore') return { ...empty, sections: [...(active === 'apple-music' ? [{ title: 'Highlights', layout: 'shelf' as const, items: list(6, (i) => album(i + 2, 'playlist')), all: null }, { title: 'Best new songs', layout: 'list' as const, items: list(16, (i) => track(i, null)), all: album(1) }] : []), { title: 'Browse all', layout: 'links', all: null, items: ['Music', 'Made for you', 'New releases', 'Pop', 'Folk and acoustic', 'Late night', 'Harbour songs', 'Focus', 'Rock', 'Jazz', 'Classical', 'In the car'].map((title, n) => ({ ...album(n), kind: 'other' as const, title, tint: ['#dc148c', '#1e3264', '#608108', '#477d95', '#bc5900', '#503750', '#0d73ec'][n % 7], play: null, save: null })) }] };
    if ((active === 'spotify' || active === 'apple-music') && r.op === 'open' && r.item.kind === 'artist') return { ...empty, header: { ...r.item, play: {} }, banner: params.has('nobanner') ? null : art(6), facts: ['4,214,300 monthly listeners', '1,120,455 followers'], description: 'Four friends from a harbour town.\n\nThey recorded their first songs in a boathouse.', sections: [
      { title: 'Popular', layout: 'list', items: list(10, (i) => ({ ...track(i, null), plays: Math.round(3455751983 / (i + 1) ** 2) })), all: null }, { title: 'Popular releases', layout: 'shelf', items: list(10, (i) => album(i)), all: null }, { title: 'Albums', layout: 'shelf', items: list(4, (i) => album(i + 3)), all: null }, { title: 'Fans also like', layout: 'shelf', items: list(9, (i) => album(i, 'artist')), all: null }] };
    if (r.op === 'open') {
      if (active === 'deezer' && r.item.kind === 'artist') return { ...empty, header: { ...r.item, play: {} }, facts: ['214,300 fans'], description: 'Four friends from a harbour town.\n\nThey recorded their first songs in a boathouse.', sections: [
        { title: 'Top tracks', layout: 'list', items: list(10, (i) => track(i, q())), all: album(1) }, { title: 'Latest release', layout: 'shelf', items: [album(3)], all: null },
        { title: 'Discography', layout: 'shelf', items: list(12, (i) => ({ ...album(i), explicit: i % 4 === 1 })), all: album(1) }, { title: 'Playlists', layout: 'shelf', items: list(4, (i) => album(i, 'playlist')), all: null }, { title: 'Similar artists', layout: 'shelf', items: list(9, (i) => album(i, 'artist')), all: album(1) }] };
      return { ...empty, header: { ...r.item, title: r.item.title, artwork: r.item.artwork ?? (bare && r.item.kind === 'playlist' ? null : art(4)), play: {}, artists: r.item.artists.length ? r.item.artists : base(1).artists, quality: q() }, facts: ['11 tracks, 42 min', String(1978 + (Number(/\d+/.exec(r.item.id)?.[0] ?? 0) * 11) % 47), '\u2117 Invented Records Ltd, under exclusive licence to Nobody'], album: r.item.kind !== 'album' ? null : { form: 'Album', released: `${1978 + (Number(/\d+/.exec(r.item.id)?.[0] ?? 0) * 11) % 47}-05-17`, genre: active === 'apple-music' ? 'Alternative' : null, label: 'Invented Records', copyright: '(P) Invented Records Ltd, under exclusive licence to Nobody', count: 11, duration: 2520, video: null }, description: 'Recorded over two winters in a disused boathouse, mostly at night.', sections: [{ title: '', layout: 'list', items: list(11, (i) => { const n = Number(/\d+/.exec(r.item.id)?.[0] ?? 4); return { ...track(n + i, q()), album: { name: r.item.title, id: r.item.id } }; }), all: null }, { title: 'More like this', layout: 'shelf', items: list(8, (i) => album(i)), all: album(1) }] };
    }
    if (r.op === 'library') {
      const tracks = r.section === 'tracks' || r.section === 'recent', kind = ({ playlists: 'playlist', albums: 'album', artists: 'artist', mixes: 'mix' } as const)[r.section as 'albums'];
      return { ...empty, sections: [{ title: '', layout: tracks ? 'list' : 'shelf', all: null, items: list(params.has('many') ? 500 : 14, (i) => (tracks ? track(i, q()) : album(i, kind))) }] };
    }
    if (r.op === 'search') return { ...empty, filters: ['Top results', 'Songs', 'Albums', 'Artists', 'Playlists'].slice(active === 'tidal' ? 0 : 1).map((label) => ({ label, selected: label === 'Top results', token: label })), sections: [{ title: active === 'tidal' ? 'Top results' : 'Top result', layout: 'list', items: [album(1, active === 'tidal' ? 'artist' : 'playlist'), track(1, q()), album(3), track(6, q())], all: null }, { title: 'Tracks', layout: 'list', items: list(8, (i) => track(i, q())), all: null }] };
    return { ...empty, filters: ['Focus', 'Commute', 'Relax', 'Energise', 'Sleep'].map((label) => ({ label, selected: false, token: label })), sections: [
      ...(active !== 'youtube-music' ? [{ title: '', layout: 'shortcuts' as const, items: [track(2, q()), album(1, 'playlist'), album(2, 'mix'), album(4), track(7, q()), album(6, 'playlist')], all: null }, { title: 'Recently played', layout: 'grid' as const, items: list(9, (i) => (i % 2 ? album(i) : track(i, q()))), all: album(2) }] : []),
      { title: 'Videos', layout: 'shelf', items: list(7, (i) => ({ ...track(i + 1, null), id: 'v' + i, kind: 'video' as const, album: null })), all: null },
      { title: 'New this week', layout: 'shelf', items: list(9, (i) => album(i)), all: album(2) }, { title: 'Quick picks', layout: 'list', items: list(6, (i) => track(i + 2, q())), all: null },
      { title: 'Playlists for tonight', layout: 'shelf', items: list(8, (i) => album(i + 3, 'playlist')), all: null }, { title: 'Artists', layout: 'shelf', items: list(5, (i) => album(i, 'artist')), all: null }] };
  };
  const emit = (p: Partial<Playback>) => { playback = { ...playback, ...p }; on.playback(playback); };
  // A busy page calls late. Real players go on meanwhile, so the time that really passed counts.
  let then = performance.now();
  setInterval(() => { const now = performance.now(), by = (now - then) / 1000; then = now; if (playback.status === 'playing' && on) { const at = playback.position + by; emit({ position: playback.repeat === 'one' && at > playback.duration ? at - playback.duration : Math.min(playback.duration, at) }); } }, 1000);

  let prefs = [{ title: 'Playback', items: [{ id: 'autoplay', label: 'Autoplay', detail: 'Keeps playing similar music when your queue ends.', on: true }, { id: 'normalize', label: 'Normalize volume', detail: 'Sets the same volume level for all tracks.', on: false }] }];
  return {
    getState: async () => state(),
    async request(_p, r) {
      asked.push(r.op);
      if (r.op === 'open' && r.item.id === 'fail') throw { kind: 'failed', message: 'x' };
      await new Promise((f) => setTimeout(f, 60));
      // The first answer never comes.
      if (params.has('hang') && r.op === 'home' && !hung++) await new Promise(() => {});
      const set = (index: number) => { queue = { ...queue, index }; on.queue(queue); emit({ item: queue.items[index], position: 0, duration: queue.items[index].duration!, status: 'playing' }); };
      switch (r.op) {
        case 'play': emit({ status: 'playing' }); break;
        case 'pause': emit({ status: 'paused' }); break;
        case 'next': set(((queue.index ?? 0) + 1) % queue.items.length); break;
        case 'previous': set(((queue.index ?? 0) + queue.items.length - 1) % queue.items.length); break;
        case 'queueJump': set(r.index); break;
        case 'seek': emit({ position: r.seconds }); break;
        case 'setVolume': emit({ volume: r.volume }); break;
        case 'setShuffle': emit({ shuffle: r.on }); break;
        case 'setRepeat': emit({ repeat: r.mode }); break;
        case 'playItem': emit({ item: r.item, picture: r.item.kind === 'video' && !params.has('slow'), position: 0, duration: r.item.duration ?? 200, status: 'playing' }); break;
        case 'lyrics': return { type: 'lyrics', lyrics: { source: 'Invented for testing', lines: ['Streetlight on the water', 'Nobody asked you to stay', 'Harbour going quiet', 'Count the boats till morning', 'Count them all away', 'Leave the window open', 'I will hear you on the tide', 'Streetlight on the water'].map((text, n) => ({ at: params.has('ask') ? null : 45 + n * 6, text })) } };
        case 'compilation': {
          const all = params.get('mix') === 'bare' ? [] : list(17, (i) => ({ title: NAMES[(i * 3) % 10] + (i > 9 ? ' (dub)' : ''), artist: i % 6 === 5 ? null : PEOPLE[i % 5], start: i * 296, end: Math.min(5076, (i + 1) * 296) }));
          return { type: 'compilation', compilation: { video: r.item.id, title: r.item.title, channel: { name: 'Harbour Tapes', id: 'a9' }, description: `Recorded in one evening on two old tape machines.\nEvery song was bought at the same harbour market.\n\n${all.map((c) => `${Math.floor(c.start / 60)}:${String(c.start % 60).padStart(2, '0')} ${c.title}`).join('\n')}`, published: 'Apr 20, 2025', artwork: r.item.artwork, duration: 5076, source: all.length ? 'chapters' : 'none', chapters: all } };
        }
        case 'credits': return { type: 'credits', credits: [{ role: 'Performer', names: ['Ines Calloway'] }, { role: 'Producer', names: ['Tomas Reyes', 'Oda Lindqvist'] }] };
        case 'queueRemove': queue = { index: queue.index! - (r.index < queue.index! ? 1 : 0), items: queue.items.filter((_, i) => i !== r.index) }; on.queue(queue); break;
        case 'queueMove': { const now = queue.items[queue.index!], items = [...queue.items]; items.splice(r.to, 0, ...items.splice(r.from, 1)); queue = { items, index: items.indexOf(now) }; on.queue(queue); break; }
        case 'queueAdd': { const items = [...queue.items]; items.splice(r.next ? queue.index! + 1 : items.length, 0, r.item); queue = { ...queue, items }; on.queue(queue); break; }
        case 'queueClear': queue = { ...queue, items: queue.items.slice(0, queue.index! + 1) }; on.queue(queue); break;
        case 'suggest': {
          await new Promise((f) => setTimeout(f, 250));
          if (r.query === 'fail') throw { kind: 'failed', message: 'x' };
          if (r.query === 'none') return { type: 'suggestions', suggestions: { searches: [], items: [] } };
          const words = r.query ? [' lights', ' lights live', ' remix', ' essentials'].map((t) => ({ text: r.query + t, past: false, forget: null })) : [];
          return { type: 'suggestions', suggestions: { searches: [{ text: r.query || 'harbour', past: true, forget: active === 'tidal' ? null : 'x' }, ...words], items: r.query ? [album(1, 'artist'), album(3, 'playlist'), track(1, q()), track(4, q()), album(5)] : [] } };
        }
        case 'setMode': emit({ mode: r.mode, picture: r.mode === 'video' }); break;
        // 0 to 4 covers, and one address that does not load.
        case 'covers': { const n = Number(r.item.id.replace(/\D/g, '')); return { type: 'covers', images: [...(n % 5 === 3 ? ['data:image/png;base64,broken'] : []), ...list(n % 5, (i) => art(n + i * 3))] }; }
        case 'setQuality': emit({ qualityChoice: r.value }); break;
        case 'preferences': return { type: 'preferences', groups: prefs };
        case 'setPreference': prefs = prefs.map((g) => ({ ...g, items: g.items.map((p) => (p.id === r.id ? { ...p, on: r.on } : p)) })); break;
        case 'inspect': return { type: 'report', lines: ['invented data'] };
        case 'editablePlaylists': return { type: 'page', page: { ...empty, sections: [{ title: '', layout: 'list', all: null, items: list(5, (i) => ({ ...album(i, 'playlist'), editable: true })) }] } };
        case 'createPlaylist': return { type: 'created', item: { ...album(9, 'playlist'), title: r.title, editable: true } };
        case 'more': case 'home': case 'explore': case 'library': case 'search': case 'open': return { type: 'page', page: twice(page(r)) };
      }
      return { type: 'done' };
    },
    async selectProvider(id) { active = id; on.state(state()); },
    // A coloured sheet stands in for the official player's picture.
    async placeVideo(s) {
      document.querySelector('#mock-video')?.remove();
      if (!s) return;
      const el = Object.assign(document.createElement('div'), { id: 'mock-video' });
      el.style.cssText = `position:fixed;z-index:999;pointer-events:none;overflow:hidden;left:${s.x}px;top:${s.y}px;width:${s.width}px;height:${s.height}px`;
      el.innerHTML = `<div style="height:${s.fullHeight}px;background:linear-gradient(120deg,#24505c,#c98350);display:grid;place-items:center;font:600 20px sans-serif;color:#fff">picture</div>`;
      document.body.append(el);
    },
    async fullscreen() {},
    async forgetFacts() {},
    async facts(url) {
      // `?facts` answers with an invented album. Otherwise it asks for real.
      const { stories } = await import('./mockstory');
      if (params.has('facts')) { await new Promise((r) => setTimeout(r, 250)); return JSON.stringify(stories(url, params.get('facts') === 'busy')); }
      const r = await fetch(url);
      if (!r.ok) throw 'The source is busy.';
      return r.text();
    },
    measure: {
      async start() { noted.length = 0; return '/invented'; }, async note(l) { noted.push(...l.map((x) => `{"t":${Math.round(performance.now())},"e":${x}}`)); }, async save(_d, text) { Object.assign(window, { taorusReport: text }); return '/invented/REPORT.md'; },
      async stop() { return { dir: '/invented', seconds: 60, samples: '', events: noted.join('\n'), system: { os: 'test', arch: 'x', version: '0', build: 'debug', cores: 4, web_view: '1' } }; },
    },
    async research(q) {
      if (!params.has('research')) throw 'No key for the writer.';
      await new Promise((r) => setTimeout(r, 900));
      const sources = [{ title: 'Invented Press: A winter by the water', url: 'https://example.org/a' }];
      return q.subject === 'album'
        ? [{ heading: 'A borrowed harmonium', text: 'Most of the songs were written on a harmonium that belonged to a neighbour, whose generator can still be heard on three of them.', sources }, { heading: 'Slow tape', text: 'The band recorded at night, on an eight-track machine that ran a little slow. The tapes were later raised by a quarter tone, which gives the piano its colour.', sources }]
        : [{ heading: 'Where it came from', text: `“${q.song}” began as a letter that was never sent. Its first line stood on a ferry ticket for a year before the harmonium gave it a tune, and the words of the second verse were changed on the evening of the recording.`, sources }];
    },
    // `?web` finds twelve invented photographs, of which one is gone, one is small and two are nearly the same. `=none`, `=busy` and `=keys` find none.
    async photos(q) {
      const how = params.get('web');
      if (how === null || how === 'keys') throw 'No key for the search.';
      await new Promise((r) => setTimeout(r, 900));
      if (how === 'busy') throw 'Tavily: The research service answered 500.';
      return how === 'none' ? [] : list(12, (n) => ({ url: `https://example.org/${n}.jpg`, page: `https://example.org/story-${n}`, host: ['press.example', 'label.example', 'concerts.example'][n % 3], title: `${q.artist}, invented`, text: '', relation: (['album', 'era', 'artist'] as const)[Math.floor(n / 4)], kind: 'photoshoot' }));
    },
    async photograph(url) {
      const n = Number(/(\d+)\.jpg$/.exec(url)?.[1]);
      Object.assign(window, { taorusFetched: [...((window as any).taorusFetched ?? []), n] }); // eslint-disable-line @typescript-eslint/no-explicit-any
      if (n === 1) throw 'The photograph did not load.';
      const [w, h] = n === 2 ? [200, 200] : n % 2 ? [2400, 1500] : [900, 1200], c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d')!, k = n === 4 ? 3 : n;
      x.fillStyle = `hsl(${k * 47} 30% 28%)`; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) { x.fillStyle = `hsl(${k * 47 + i * 30} 45% ${30 + ((i * 17 + k * 13) % 45)}%)`; x.beginPath(); x.arc(w * ((k * 0.37 + i * 0.29) % 1), h * ((k * 0.61 + i * 0.41) % 1), w * 0.17, 0, 7); x.fill(); }
      return (await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/jpeg'))).arrayBuffer();
    },
    keys: { async ready() { return { search: params.has('research'), writer: params.has('research') }; }, async set() {} },
    async openPage(url) { console.info('opens', url); },
    async cover(url) {
      if (!params.has('far')) throw 'The cover did not load.';
      const c = Object.assign(document.createElement('canvas'), { width: 640, height: 640 }), x = c.getContext('2d')!;
      ['#2b4a6f', '#e2a33b', '#c8452f', '#f1e6d0'].forEach((col, i) => { x.fillStyle = col; x.fillRect(i * 90, i * 120, 640, 640); });
      return (await new Promise<Blob>((r) => c.toBlob((b) => r(b!)))).arrayBuffer();
    },
    async reloadPlayer() {}, async showPlayer() {}, async saveReport() { return '(not saved in the browser)'; },
    async changeSettings(c) { settings = merged(settings, c) as typeof settings; on.state(state()); },
    async listen(l) { on = l; },
  };
}
