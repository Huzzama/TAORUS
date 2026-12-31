// The story of an album or a song, from MusicBrainz and Wikipedia. Nothing is
// written here: a page shows rows from MusicBrainz, or paragraphs of an article
// that name their sources, word for word. It is asked only when the listener
// allows it, because both learn which music it is.
import type { Item, ProviderId } from '../../../shared';
import type { Release } from './release';
import { LANGUAGES, query, work, type Article as Entry, type Who } from './who';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Ask = (url: string) => Promise<any>;
export interface Row { role: string; names: string[] }
export interface Page {
  /** The song this is about, or null for the whole release. */
  song: string | null;
  heading: string;
  /** Paragraphs of the article, unchanged apart from being cut at the end of a sentence. */
  text: string;
  rows: Row[];
  /** What the article itself names as its sources for this text. */
  cited: string[];
  /** Printed under the text. */
  from: string;
  url: string;
  /** Written by a model from these pages, and checked against them. Without it the words are the article's own. */
  links?: { title: string; url: string }[];
}
/** The same release in MusicBrainz. */
export interface Identity {
  group: string;
  title: string;
  /** When it first came out, on any label. A remaster keeps its first year. */
  first: string;
  release: any;
  /** The edition with the most scans of its own booklet. */
  scans: string | null;
  /** The artist's name that led here. */
  by: string;
}

export const MB = 'https://musicbrainz.org/ws/2/';
const url = (path: string, p: Record<string, string>) => `${MB}${path}?${new URLSearchParams({ ...p, fmt: 'json' })}`;
export const fold = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[’'`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Without "(Deluxe Edition)", "- 2011 Remaster", "feat. Someone" and the like. */
export const short = (s: string) => {
  const t = s.replace(/\s*[([][^)\]]*\b(deluxe|remaster(ed)?|edition|version|expanded|anniversary|bonus|explicit|mono|stereo|feat\.?|ft\.?|with|from|official|video|audio|lyrics?|soundtrack)\b[^)\]]*[)\]]/gi, '')
    .replace(/\s+-\s+[^-]*\b(remaster(ed)?|edition|version|mono|stereo|mix|ep|single)\b.*$/i, '').replace(/\s+(feat\.?|ft\.?)\s.*$/i, '').trim();
  return fold(t) ? t : s;
};
/** The same, in plain small letters. */
export const bare = (s: string) => fold(short(s));
const quoted = (s: string) => `"${s.replace(/[\\"]/g, ' ').trim()}"`;

/** A service may name several artists as one. The whole name goes first, because of "Tyler, The Creator", and then the first of them. */
export const leads = (name: string): string[] => { const first = name.split(/,\s|\s(?:&|x|y|and|con|with|feat\.?|ft\.?)\s/i)[0].trim(); return first && first !== name ? [name, first] : [name]; };
/** Where a service's own number for an artist is found in MusicBrainz. */
const ARTIST: Record<ProviderId, (id: string) => string> = { tidal: (id) => `https://tidal.com/artist/${id}`, 'youtube-music': (id) => `https://music.youtube.com/channel/${id}`, deezer: (id) => `https://www.deezer.com/artist/${id}`, spotify: (id) => `https://open.spotify.com/artist/${id}`, 'apple-music': (id) => `https://music.apple.com/us/artist/${id}` };
export async function artistOf(provider: ProviderId, id: string | null, ask: Ask): Promise<string | null> {
  if (!id || !/^[\w-]+$/.test(id)) return null;
  // Most artists have no such link, and the answer is then an error.
  const r = await ask(url('url', { resource: ARTIST[provider](id), inc: 'artist-rels' })).catch(() => null);
  const all = new Set<string>((r?.relations ?? []).map((x: any) => x.artist?.id).filter(Boolean));
  return all.size === 1 ? [...all][0] : null;
}

/** How many of our songs are on that release, from 0 to 1. */
function shared(tracks: Item[], release: any): number {
  const there = new Set((release.media ?? []).flatMap((m: any) => (m.tracks ?? []).map((t: any) => bare(t.title))));
  return tracks.filter((t) => there.has(bare(t.title))).length / Math.max(1, tracks.length);
}

/** Finds exactly this release. When in doubt, nothing. */
export async function identify(provider: ProviderId, r: Release, ask: Ask): Promise<Identity | null> {
  if (r.kind === 'mix' || !r.tracks.length || !r.title) return null;
  const artist = await artistOf(provider, r.artistId, ask);
  for (const name of leads(r.tracks[0].artists[0]?.name ?? r.artist)) {
    const i = await identifyBy(artist, name, r, ask);
    if (i || artist) return i;
  }
  return null;
}
async function identifyBy(artist: string | null, name: string, r: Release, ask: Ask): Promise<Identity | null> {
  if (!artist && !name) return null;
  const plain = r.title.replace(/\s*[([].*$/, '').replace(/\s+-\s+.*$/, '') || r.title;
  const found = await ask(url('release-group', { query: `releasegroup:${quoted(plain)} AND ${artist ? `arid:${artist}` : `artistname:${quoted(name)}`}`, limit: '25' }));
  const credit = (g: any) => (g['artist-credit'] ?? []).map((c: any) => c.artist);
  const same = (found['release-groups'] ?? []).filter((g: any) => bare(g.title) === bare(r.title) && credit(g).some((a: any) => (artist ? a.id === artist : fold(a.name) === fold(name))));
  // Two artists of one name: without a link we cannot tell which one this is.
  if (!artist && new Set(same.map((g: any) => credit(g)[0]?.id)).size !== 1) return null;
  const year = (g: any) => Number(String(g['first-release-date'] ?? '').slice(0, 4)) || 0;
  const rank = (g: any) => (r.kind === 'album' ? g['primary-type'] !== 'Single' : g['primary-type'] === 'Single' || r.tracks.length > 1 ? 1 : 0) as unknown as number * 100
    - (g['secondary-types']?.length ?? 0) * 40 - (r.year && year(g) ? Math.min(30, Math.max(0, year(g) - r.year) * 10) : 0);
  for (const g of same.sort((a: any, b: any) => rank(b) - rank(a)).slice(0, 2)) {
    const list = (await ask(url('release', { 'release-group': g.id, status: 'official', inc: 'media', limit: '100' }))).releases ?? [];
    const count = (x: any) => (x.media ?? []).reduce((s: number, m: any) => s + (m['track-count'] ?? 0), 0), off = (x: any) => Math.abs(count(x) - r.tracks.length);
    const best = [...list].sort((a: any, b: any) => off(a) - off(b) || String(a.date || '9999').localeCompare(String(b.date || '9999')))[0];
    if (!best) continue;
    const release = await ask(url(`release/${best.id}`, { inc: 'recordings+labels+artist-rels+place-rels+recording-level-rels+work-rels+work-level-rels' }));
    // The same name is not enough. The songs must be the same too.
    if (shared(r.tracks, release) < 0.6) continue;
    const scanned = list.filter((x: any) => (x['cover-art-archive']?.count ?? 0) > 1).sort((a: any, b: any) => off(a) - off(b) || b['cover-art-archive'].count - a['cover-art-archive'].count)[0];
    return { group: g.id, title: g.title, first: g['first-release-date'] ?? '', release, scans: scanned?.id ?? null, by: name };
  }
  return null;
}

// Rows from MusicBrainz

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function day(d: string | null | undefined): string {
  const m = /^(\d{4})(?:-(\d\d))?(?:-(\d\d))?$/.exec(d ?? '');
  return m ? [m[3] && String(Number(m[3])), m[2] && MONTHS[Number(m[2]) - 1], m[1]].filter(Boolean).join(' ') : '';
}
const span = (a: string | null, b: string | null) => { const x = day(a), y = day(b); return x && y && x !== y ? `${x} to ${y}` : x || y; };
/** MusicBrainz's word for a job, and ours. The order is the order on the page. */
const JOBS: [string, string][] = [['writer', 'Written by'], ['composer', 'Composed by'], ['lyricist', 'Words by'], ['producer', 'Produced by'], ['recording', 'Recorded by'], ['engineer', 'Engineers'], ['mix', 'Mixed by'], ['mastering', 'Mastered by'], ['arranger', 'Arranged by'], ['photography', 'Photography'], ['design/illustration', 'Design and illustration'], ['art direction', 'Art direction'], ['liner notes', 'Liner notes']];
function people(rels: any[]): Row[] {
  return JOBS.flatMap(([type, role]) => {
    const names = [...new Set(rels.filter((x) => x.type === type && x.artist?.name).map((x) => (x['target-credit'] || x.artist.name) as string))];
    return names.length ? [{ role, names }] : [];
  });
}
/** Where it was recorded. A place that is known for a few songs only says which. */
function places(songs: any[]): Row[] {
  const seen = new Map<string, { when: string; of: Set<string> }>();
  for (const s of songs) for (const x of s.relations ?? []) if (x.type === 'recorded at' && x.place?.name) {
    const when = span(x.begin, x.end), key = [x.place.name, x.place.area?.name].filter(Boolean).join(', '), had = seen.get(key) ?? { when, of: new Set<string>() };
    if (had.when !== when) had.when = '';
    seen.set(key, { when: had.when, of: had.of.add(s.title) });
  }
  const which = (of: Set<string>) => (of.size === songs.length ? '' : of.size > 2 ? `${of.size} of ${songs.length} songs` : [...of].map((t) => `“${t}”`).join(' and '));
  return seen.size ? [{ role: 'Recorded at', names: [...seen].map(([p, { when, of }]) => { const more = [which(of), when].filter(Boolean).join(', '); return more ? `${p} (${more})` : p; }) }] : [];
}
const recordings = (release: any): any[] => (release.media ?? []).flatMap((m: any) => (m.tracks ?? []).map((t: any) => ({ ...t.recording, title: t.title })));

export function albumRows(i: Identity): Row[] {
  const l = (i.release['label-info'] ?? []).find((x: any) => x.label?.name && x.label.name !== '[no label]'), songs = recordings(i.release), all = songs.flatMap((x) => x.relations ?? []);
  const top = people(i.release.relations ?? []), has = new Set(top.map((x) => x.role));
  return [
    ...(day(i.first) ? [{ role: 'First released', names: [day(i.first)] }] : []),
    ...(l ? [{ role: `Label of the ${day(i.release.date) ? `${day(i.release.date)} ` : ''}edition`, names: [[l.label.name, l['catalog-number']].filter((x) => x && x !== '[none]').join(', ')] }] : []),
    ...places(songs), ...top,
    // Said of songs only, so it counts for the album when most of them agree.
    ...['producer', 'mix'].flatMap((type) => {
      const on = (n: string) => songs.filter((x) => (x.relations ?? []).some((y: any) => y.type === type && y.artist?.name === n)).length;
      const most = all.filter((x) => x.type === type && x.artist?.name && on(x.artist.name) * 2 > songs.length);
      return people(most).filter((x) => !has.has(x.role));
    }),
  ];
}
export function songRows(rec: any): Row[] {
  const rels: any[] = rec.relations ?? [], works = rels.filter((x) => x.work).flatMap((x) => x.work.relations ?? []);
  const plays = new Map<string, string[]>();
  for (const x of rels) if ((x.type === 'instrument' || x.type === 'vocal') && x.artist?.name) {
    const what = x.attributes?.length ? x.attributes.map((a: string) => a.replace(/ \(.*\)/, '')) : [x.type === 'vocal' ? 'vocals' : 'instruments'], had = plays.get(x.artist.name) ?? [];
    plays.set(x.artist.name, [...new Set([...had, ...what])]);
  }
  return [...places([rec]), ...people([...works, ...rels]), ...(plays.size ? [{ role: 'Played by', names: [...plays].map(([n, w]) => `${n} (${w.join(', ')})`) }] : [])];
}

// Paragraphs from Wikipedia

/** Sections that tell how music was made, in the order of a booklet. Reviews, charts and tours are left out. */
const TOPICS = [/background|conception|history|development|origin/i, /record|production|session|making/i, /writing|inspiration|lyric|theme|content/i, /composition|music(al)? (style|structure)|^music$|style/i, /artwork|title|packag|cover art/i, /^release|legacy|impact/i];
const LESS = /reception|review|chart|accolade|award|tour|personnel|credits|track listing|sales|certification|reference|see also|external|notes|video|live|cover version|promotion|marketing/i;
const LONGEST = 780;

/** Cuts at the end of a sentence. */
/** The start of a source's name, cut between two words. */
const brief = (t: string) => (t.length <= 160 ? t : `${t.slice(0, 160).replace(/\s+\S*$/, '').replace(/[\s,.;:([“"]+$/, '')}…`);
export function shorten(text: string, most: number): string {
  if (text.length <= most) return text;
  let end = 0;
  for (const m of text.matchAll(/[.!?]["”’)]*(?:\u0001[^\u0002]*\u0002)*(?=\s+["“‘(]?[\p{Lu}\p{N}])/gu)) { if (m.index + m[0].length > most) break; end = m.index + m[0].length; }
  return text.slice(0, end);
}

/** Endings that look like the end of a sentence and are not. */
const NOT_END = /(?:^|[\s(“"])(?:Mr|Mrs|Ms|Dr|St|No|Vol|vs|feat|ft|Jr|Sr|Inc|etc|[A-Z])\.$/;
/** The sentences of a text, each with the marks of its sources. */
export function sentences(raw: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (const m of raw.matchAll(/[.!?]["”’)]*(?:\u0001[^\u0002]*\u0002)*(?=\s+["“‘(]?[\p{Lu}\p{N}]|$)/gu)) {
    const end = m.index + m[0].length;
    if (NOT_END.test(raw.slice(from, m.index + 1))) continue;
    out.push(raw.slice(from, end).trim());
    from = end;
  }
  return out;
}
const MARK = /\u0001([^\u0002]*)\u0002/g;
const unmarked = (s: string) => s.replace(MARK, '').replace(/\s+/g, ' ').trim();
/** Words that point back at a sentence we would not print. */
const LEANS = /^["“‘(]?(?:He|She|They|It|This|These|That|Those|Its|His|Her|Their|However|Also|But|Both|Another|Similarly|Additionally|Furthermore|Meanwhile|Instead|Thus|Therefore|The (?:latter|former|two|same))\b/;
const TELLS = /\b(because|inspired|idea|originally|instead|after|before|while|first|only|named|refused|discovered|found|borrowed|sampled?|dream|accident|overnight|studio|recorded|wrote|written|demo|painted|photograph\w*|designed|improvised|secret|abandoned|insisted|wanted)\b/gi;
const DULL = /\b(critic\w*|acclaim\w*|sold|sales|chart\w*|million|award\w*|nominat\w*|billboard|certified|reviewers?|tour dates?|instagram|twitter|tweet\w*|teas\w+|posted|announced|singles?|radio|icon|phenomenon|significance|influential|common time|tempo|beats per minute|natural minor|[A-G][♯♭]? (?:major|minor)|phrygian|microgenre)\b/gi;
/**
 * The most telling few sentences of a paragraph, word for word. They must stand on their own, and the last of
 * them must name its source. Null when nothing does.
 */
export function gem(raw: string, least: number, most: number): { text: string; marks: string[]; score: number } | null {
  let best: { text: string; marks: string[]; score: number } | null = null;
  for (const [p, paragraph] of raw.split('\n').entries()) {
    const all = sentences(paragraph);
    for (let i = 0; i < all.length; i++) for (let n = 1; n <= 5 && i + n <= all.length; n++) {
      const part = all.slice(i, i + n), joined = part.join(' '), text = unmarked(joined);
      if (text.length > most) break;
      if (text.length < least || LEANS.test(text) || !/\u0002$/.test(part[n - 1])) continue;
      const count = (r: RegExp) => new Set((text.match(r) ?? []).map((w) => w.toLowerCase())).size;
      const score = Math.min(3, count(TELLS)) * 1.4 + (/[“"]/.test(text) ? 1.5 : 0) + (/\d/.test(text) ? 0.6 : 0) - count(DULL) * 2.2 - (/\b[Tt]he (?:song|track)\b/.test(text) && i ? 1.5 : 0) + (i ? 0 : 0.8) + (p ? 0 : 0.3) + Math.min(1, text.length / most) * 1.6;
      if (!best || score > best.score) best = { text, marks: [...new Set([...joined.matchAll(MARK)].map((m) => m[1]))], score };
    }
  }
  return best;
}

export interface Article { lead: string; parts: { heading: string; text: string; cited: string[]; gem: { text: string; cited: string[]; score: number } | null }[] }
/** Takes the paragraphs of an article that name a source. The rest is not used. */
export function article(html: string, most: number, room: [number, number] = [110, 430]): Article {
  const doc = new DOMParser().parseFromString(html, 'text/html'), root = doc.querySelector('.mw-parser-output') ?? doc.body;
  const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
  const source = (id: string) => { const li = doc.getElementById(id); li?.querySelectorAll('style, script, [class*="cs1-maint"], [class*="cs1-hidden"], [class*="cs1-visible-error"]').forEach((s) => s.remove()); return li ? brief(tidy((li.querySelector('.reference-text') ?? li).textContent ?? '').replace(/^\^\s*/, '').replace(/\s*(?:Archived from the original on [^.]*\.|Retrieved [^.]*\d{4}\.)/g, '')) : ''; };
  const parts = new Map<string, { heading: string; text: string; topic: number }>();
  let section = '', sub = '', lead = '';
  for (const el of Array.from(root.children)) {
    const h = el.matches('h2, h3, h4') ? el : el.querySelector(':scope > h2, :scope > h3, :scope > h4');
    if (h) { const t = tidy(h.textContent ?? '').replace(/\[edit\]$/, ''); if (h.tagName === 'H2') { section = t; sub = ''; } else sub = t; continue; }
    if (el.tagName !== 'P') continue;
    // Someone doubts this paragraph, so we do not print it.
    if (el.querySelector('.Inline-Template')) continue;
    el.querySelectorAll('sup.reference').forEach((s) => { const id = s.querySelector('a')?.getAttribute('href')?.split('#')[1]; s.replaceWith(id ? `\u0001${id}\u0002` : ''); });
    el.querySelectorAll('style, script, sup, .noprint, .mw-editsection').forEach((s) => s.remove());
    const text = tidy(el.textContent ?? '');
    if (!text) continue;
    if (!section) { lead += ` ${text}`; continue; }
    if (LESS.test(section) || LESS.test(sub)) continue;
    let topic = TOPICS.findIndex((t) => t.test(sub));
    if (topic < 0) topic = TOPICS.findIndex((t) => t.test(section));
    if (topic < 0) continue;
    const key = String(topic), had = parts.get(key);
    if (!had) parts.set(key, { heading: TOPICS[topic].test(sub) ? sub : section, text, topic });
    else if (had.text.replace(/\u0001[^\u0002]*\u0002/g, '').length < 420) had.text += `\n${text}`;
  }
  const out = [...parts.values()].sort((a, b) => a.topic - b.topic).flatMap(({ heading, text, topic }) => {
    // The marks of the sources take no room on the page, so they do not count.
    const marks = text.length - text.replace(/\u0001[^\u0002]*\u0002/g, '').length, cut = shorten(text, LONGEST + marks);
    // Whatever follows the last named source has none, so the text ends there.
    const last = cut.lastIndexOf('\u0002'), sourced = last < 0 ? '' : cut.slice(0, last + 1);
    const cited = [...new Set([...sourced.matchAll(/\u0001([^\u0002]*)\u0002/g)].map((m) => source(m[1])).filter(Boolean))];
    const clean = sourced.replace(/\u0001[^\u0002]*\u0002/g, '').trim();
    const g = gem(sourced, ...room), named = g ? [...new Set(g.marks.map(source).filter(Boolean))] : [];
    return clean.length > 80 && cited.length ? [{ heading, text: clean, cited, gem: g && named.length ? { text: g.text, cited: named, score: g.score - (topic === TOPICS.length - 1 ? 4 : 0) } : null }] : [];
  });
  return { lead: lead.replace(/\u0001[^\u0002]*\u0002/g, '').trim(), parts: out.slice(0, most) };
}

/** What the article says, short enough for a booklet, and the longer passages that a writer may use. */
export interface Told { pages: Page[]; texts: Text[] }
export interface Text { title: string; url: string; text: string }
export const NOTHING: Told = { pages: [], texts: [] };
async function told(relations: any[], artist: string, song: string | null, ask: Ask): Promise<Told> {
  const q = /\/(Q\d+)$/.exec(relations.find((x) => x.type === 'wikidata')?.url?.resource ?? '')?.[1];
  if (!q) return NOTHING;
  const e = await ask(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: 'wbgetentities', ids: q, props: 'sitelinks', sitefilter: 'enwiki', format: 'json', formatversion: '2', origin: '*' })}`);
  const title = e.entities?.[q]?.sitelinks?.enwiki?.title;
  return title ? read(title, artist, song, ask) : NOTHING;
}
/** The best passages of one English article. */
async function read(title: string, artist: string, song: string | null, ask: Ask): Promise<Told> {
  const p = await ask(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'parse', page: title, prop: 'text', redirects: '1', disableeditsection: '1', format: 'json', formatversion: '2', origin: '*' })}`);
  const a = article(p.parse?.text ?? '', 6, song ? [160, 760] : [110, 430]);
  // An article about something else of that name would not mention the artist.
  if (!fold(a.lead).includes(fold(artist))) return NOTHING;
  const at = `https://en.wikipedia.org/wiki/${encodeURIComponent(p.parse.title.replace(/ /g, '_'))}`, from = `From the Wikipedia article “${p.parse.title}”, CC BY-SA 4.0, shortened`;
  // An album gets its two best facts, a song its best passage. They stay in the order of the article's topics.
  const best = a.parts.filter((x) => x.gem).sort((x, y) => y.gem!.score - x.gem!.score).slice(0, song ? 1 : 2), kept = a.parts.filter((x) => best.includes(x));
  return {
    pages: kept.map((x) => ({ song, heading: x.heading, text: x.gem!.text, rows: [], cited: x.gem!.cited, from, url: at })),
    texts: a.parts.length ? [{ title: `Wikipedia: ${p.parse.title}`, url: at, text: a.parts.map((x) => `${x.heading}: ${x.text}`).join('\n').slice(0, 5000) }] : [],
  };
}
const made = (heading: string, rows: Row[], song: string | null, page: string): Page[] => (rows.length > 1 || rows.some((r) => r.names.length > 1) ? [{ song, heading, text: '', rows, cited: [], from: 'From MusicBrainz, free to use', url: `https://musicbrainz.org/${page}` }] : []);

/** What was found. Not `whole`: a source did not answer, so it is worth asking again. */
export interface Story { pages: Page[]; whole: boolean; texts: Text[] }

/** The beginning of an article, which says who or what it is about. Its words are the encyclopedia's own. */
async function opening(heading: string, a: Entry, song: string | null, ask: Ask): Promise<Told> {
  const p = await ask(query(`https://${a.language}.wikipedia.org/w/api.php`, { action: 'query', prop: 'extracts', exintro: '1', explaintext: '1', redirects: '1', titles: a.title }));
  const raw = String(p.query?.pages?.[0]?.extract ?? '').replace(/\s*\((?:[^()]|\([^()]*\))*\)/, '').replace(/\s+/g, ' ').trim(), text = shorten(raw, 620);
  if (text.length < 60) return NOTHING;
  const at = `https://${a.language}.wikipedia.org/wiki/${encodeURIComponent(a.title.replace(/ /g, '_'))}`, tongue = LANGUAGES[a.language];
  return { pages: [{ song, heading, text, rows: [], cited: [], from: `From the ${tongue ? `${tongue} ` : ''}Wikipedia article “${a.title}”, CC BY-SA 4.0, shortened`, url: at }], texts: [{ title: `Wikipedia: ${a.title}`, url: at, text: raw.slice(0, 5000) }] };
}
/** What to look for when MusicBrainz has no article, does not know the release, or does not answer. */
export interface Wider { title: string; song: string | null; who: () => Promise<Who | null>; /** Tell about the artist when nothing is written about the music. */ life: boolean }
/** The article about this music by way of its artist, or else a page about the artist, which says that it is one. */
export async function wider(w: Wider, ask: Ask): Promise<Told> {
  const artist = await w.who();
  if (!artist) return NOTHING;
  const own = await work(artist, w.title, !!w.song, ask);
  if (own) {
    const t = own[0].language === 'en' ? await read(own[0].title, artist.name, w.song, ask) : NOTHING, x = t.pages.length ? t : await opening(w.song ? 'About this song' : 'About this album', own[0], w.song, ask);
    if (x.pages.length) return x;
  }
  return w.life && artist.articles[0] ? opening(`About ${artist.name}`, artist.articles[0], w.song, ask) : NOTHING;
}
/** The people who made it, as one more source for a writer. */
const makers = (rows: Page[]): Text[] => rows.map((p) => ({ title: 'MusicBrainz', url: p.url, text: p.rows.map((r) => `${r.role}: ${r.names.join(', ')}.`).join(' ') }));
/** The makers are known before the article is read, so `first` can show them already. */
const both = (text: Promise<Told>, rows: Page[], first?: First): Promise<Story> => (rows.length && first?.(rows), text.then((t) => ({ pages: [...t.pages, ...rows], whole: true, texts: [...t.texts, ...makers(rows)] }), () => ({ pages: rows, whole: false, texts: makers(rows) })));
export type First = (rows: Page[]) => void;

/** What is known about the whole release. One source that fails does not hide the other. */
export function albumStory(i: Identity, artist: string, ask: Ask, first?: First): Promise<Story> {
  const rows = made('How it was made', albumRows(i), null, `release-group/${i.group}`);
  return both(ask(url(`release-group/${i.group}`, { inc: 'url-rels' })).then((g) => told(g.relations ?? [], artist, null, ask)), rows, first);
}
/** What is known about one song on it. */
export async function songStory(i: Identity, song: Item, artist: string, ask: Ask, first?: First): Promise<Story> {
  const rec = recordings(i.release).find((x) => bare(x.title) === bare(song.title));
  if (!rec) return { pages: [], whole: true, texts: [] };
  const rows = made('Who made this song', songRows(rec), song.id, `recording/${rec.id}`);
  const work = (rec.relations ?? []).find((x: any) => x.work)?.work?.id;
  return both(work ? ask(url(`work/${work}`, { inc: 'url-rels' })).then((w) => told(w.relations ?? [], artist, song.id, ask)) : Promise.resolve(NOTHING), rows, first);
}

/** What the core's writer returns: a text, and the pages that it was checked against. */
export interface Piece { heading: string; text: string; sources: { title: string; url: string }[] }
export const written = (pieces: Piece[], song: string | null): Page[] => pieces.map((p) => ({ song, heading: p.heading, text: p.text, rows: [], cited: p.sources.map((s) => s.title), from: 'Written by Gemini from these pages and checked against them', url: p.sources[0]?.url ?? '', links: p.sources }));
/** A writer's texts take the place of the article's own passages. The rows with the makers stay. */
export const merged = (own: Page[], by: Page[]): Page[] => (by.length ? [...by, ...own.filter((p) => !p.text)] : own);
