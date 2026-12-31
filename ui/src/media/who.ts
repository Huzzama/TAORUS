// Which artist this is in Wikidata, and what hangs on that entry: pictures on
// Wikimedia Commons, articles in several languages, and the artist's records and songs.
// It is a second way to a story and the first one to photographs, and does not need MusicBrainz.
import type { ProviderId } from '../../../shared';
import { bare, fold, leads, type Ask } from './story';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Wikidata's own fields for an artist's number on each service. */
const PROPERTY: Record<ProviderId, string> = { tidal: 'P4576', 'youtube-music': 'P2397', deezer: 'P2722', spotify: 'P1902', 'apple-music': 'P2850' };
const WIKIDATA = 'https://www.wikidata.org/w/api.php';
export const query = (base: string, p: Record<string, string>) => `${base}?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...p })}`;
/** The encyclopedias that are read, the first one that has an article wins. The interface is in English. */
export const LANGUAGES = { en: '', es: 'Spanish', pt: 'Portuguese', fr: 'French' } as const;
export type Language = keyof typeof LANGUAGES;
export interface Article { language: Language; title: string }
export interface Who { id: string; name: string; category: string | null; picture: string | null; articles: Article[] }

const search = async (q: string, most: number, ask: Ask): Promise<string[]> => ((await ask(query(WIKIDATA, { action: 'query', list: 'search', srsearch: q, srlimit: String(most) }))).query?.search ?? []).map((s: any) => s.title);
const entities = async (ids: string[], ask: Ask): Promise<Record<string, any>> => (await ask(query(WIKIDATA, { action: 'wbgetentities', ids: ids.join('|'), props: 'claims|labels|aliases|sitelinks', languages: 'en|es|pt|fr|mul', sitefilter: ['commonswiki', ...Object.keys(LANGUAGES).map((l) => `${l}wiki`)].join('|') }))).entities ?? {};
const value = (e: any, p: string) => { const v = e?.claims?.[p]?.[0]?.mainsnak?.datavalue?.value; return typeof v === 'string' ? v : null; };
const articles = (e: any): Article[] => (Object.keys(LANGUAGES) as Language[]).flatMap((language) => { const title = e?.sitelinks?.[`${language}wiki`]?.title; return title ? [{ language, title }] : []; });
const names = (e: any): string[] => [...Object.values(e?.labels ?? {}), ...Object.values(e?.aliases ?? {}).flat()].map((l: any) => l.value);

/** Exactly this artist, or null. A shared name is not enough. */
export async function who(provider: ProviderId, id: string | null, name: string, ask: Ask): Promise<Who | null> {
  if (!name) return null;
  const own = id && /^[\w-]+$/.test(id) ? await search(`haswbstatement:${PROPERTY[provider]}=${id}`, 3, ask) : [];
  if (own.length === 1) return entry(own, null, name, ask);
  // Whoever has a number at MusicBrainz or a music service is a musician. A YouTube channel alone does not say so. The name must match exactly, once.
  // "Simon & Garfunkel" must not become somebody called Simon. Only a plain list of names is taken apart here, for no album proves the guess.
  for (const n of / (?:&|and|y) |, the /i.test(name) ? [name] : leads(name)) {
    const found = await search(`"${n.replace(/"/g, '')}" haswbstatement:P434|P4576|P2722|P1902|P2850`, 5, ask), one = found.length ? await entry(found, n, n, ask) : null;
    if (one) return one;
  }
  return null;
}
async function entry(found: string[], wanted: string | null, name: string, ask: Ask): Promise<Who | null> {
  const all = await entities(found, ask), fits = found.filter((q) => wanted === null || names(all[q]).some((l) => fold(l) === fold(wanted)));
  if (fits.length !== 1) return null;
  const e = all[fits[0]], link: unknown = e?.sitelinks?.commonswiki?.title;
  // The collection of pictures is named in one of two places, and often only in the second.
  const linked = typeof link === 'string' && link.startsWith('Category:') ? link.slice(9) : null;
  // A number leads to one artist, even where the service names several in one.
  const called = leads(name).find((n) => names(e).some((l) => fold(l) === fold(n))) ?? name;
  return { id: fits[0], name: called, category: value(e, 'P373') ?? linked, picture: value(e, 'P18'), articles: articles(e) };
}

/** What an entry is, so that a record is not taken for the song of the same name: singles and songs, and then records. */
const SONGS = ['Q134556', 'Q7366', 'Q105543609', 'Q55850593', 'Q207628', 'Q2188189'], RECORDS = ['Q482994', 'Q208569', 'Q169930', 'Q209939', 'Q222910', 'Q4176708', 'Q10590726', 'Q963099'];
/** The article about a record or song of this artist. Null when there is none, or more than one could be meant. */
export async function work(artist: Who, title: string, song: boolean, ask: Ask): Promise<Article[] | null> {
  const found = await search(`"${title.replace(/\s*[([].*$/, '').replace(/"/g, '') || title}" haswbstatement:P175=${artist.id}`, 5, ask);
  if (!found.length) return null;
  const all = await entities(found, ask), other = song ? RECORDS : SONGS, own = song ? SONGS : RECORDS;
  const fits = found.filter((q) => {
    const kinds: string[] = (all[q]?.claims?.P31 ?? []).map((c: any) => c.mainsnak?.datavalue?.value?.id);
    return names(all[q]).some((l) => bare(l) === bare(title)) && !(kinds.some((k) => other.includes(k)) && !kinds.some((k) => own.includes(k)));
  });
  // An anniversary edition has an entry of its own. The one with exactly our title goes first.
  const exact = fits.filter((q) => names(all[q]).some((l) => fold(l) === fold(title))), one = exact.length ? exact : fits;
  return one.length === 1 && articles(all[one[0]]).length ? articles(all[one[0]]) : null;
}
