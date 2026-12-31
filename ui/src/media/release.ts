// What a record, disc or cassette stands for, whatever service it comes from.
// Everything here was said by the service. What it did not say stays empty.
import type { Compilation, Item, Page, ProviderId } from '../../../shared';
import { mayBeVirtual, partsOf, plainly } from '../lib/virtual';

export type ReleaseKind = 'album' | 'single' | 'mix';
export interface Release {
  /** The same album on the same service always has the same key. */
  key: string;
  kind: ReleaseKind;
  title: string;
  artist: string;
  artistId: string | null;
  year: number | null;
  /** The company named in the copyright line. */
  label: string | null;
  copyright: string | null;
  /** The service's own text about the release. */
  about: string;
  cover: string | null;
  tracks: Item[];
  /** The service has answered, so what is missing now is really missing. */
  complete: boolean;
  /** Not a release at all: a long video, shown like one. */
  virtual: Compilation | null;
}

/** Longer than this is a mix or a broadcast, not a song. */
const LONG = 20 * 60;

export function releaseOf(provider: ProviderId, i: Item): Release {
  const album = i.album?.id ? i.album : null;
  return {
    key: `${provider}:${album ? `album:${album.id}` : `${i.kind}:${i.id}`}`,
    kind: album ? 'album' : (i.duration ?? 0) > LONG ? 'mix' : 'single',
    title: album?.name ?? i.title,
    artist: i.artists.map((a) => a.name).join(', ') || (i.kind === 'track' ? '' : i.subtitle),
    artistId: i.artists[0]?.id ?? null,
    year: null, label: null, copyright: null, about: '',
    cover: i.artwork, tracks: [i], complete: !album && !mayBeVirtual(i), virtual: null,
  };
}
/** The virtual album of a long video. Without parts it holds the video itself, as one track. */
export function virtually(r: Release, c: Compilation): Release {
  const tracks = partsOf(c, r.tracks[0]);
  return { ...r, kind: 'mix', title: c.title, artist: c.channel.name, year: yearIn(c.published ?? undefined), about: plainly(c), cover: c.artwork ?? r.cover, tracks: tracks.length ? tracks : r.tracks, complete: true, virtual: c };
}

/** Notes that one service adds to a title and another does not. "Deluxe" is another release, and stays. */
const NOTE = /\s*[([](?:explicit|clean|album|ep|single|(?:\d{4} )?remaster(?:ed)?(?: \d{4})?|(?:feat|ft|with)\b[^)\]]*)[)\]]|\s+-\s+(?:single|ep)$/gi;
/** A name for a release that every service agrees on: its title and its first artist. */
export const kin = (r: Pick<Release, 'title' | 'artist'>) => {
  const plain = (t: string) => bare(t.normalize('NFKD').replace(/\p{M}/gu, '').replace(/&/g, ' and '));
  return `album ${plain(r.title.replace(NOTE, '')) || r.title}|${plain(r.artist.split(/,|;| & | feat\.? | x /i)[0]) || r.artist}`;
};

const YEAR = /(?:^|[^\d])((?:19|20)\d{2})(?!\d)/;
export function yearIn(...texts: (string | undefined)[]): number | null {
  for (const t of texts) {
    const y = Number(YEAR.exec(t ?? '')?.[1]);
    if (y >= 1900 && y <= new Date().getFullYear() + 1) return y;
  }
  return null;
}
const isCopyright = (t: string) => /[©℗]|\((?:c|p)\)|copyright|under (?:exclusive )?licen[cs]e/i.test(t);
/** "℗ 1997 Some Records Ltd, under licence to Others" names Some Records Ltd. */
export function labelIn(copyright: string | null): string | null {
  const name = (copyright ?? '').replace(/[©℗]|\((?:c|p)\)|copyright/gi, ' ').replace(/\b(19|20)\d{2}\b/g, ' ')
    .split(/,?\s+(?:under|a division|distributed|marketed|manufactured|exclusively)\b|[;/]/i)[0].replace(/\s+/g, ' ').replace(/^[\s,.-]+|[\s,-]+$/g, '');
  return name.length > 1 && name.length <= 60 ? name : null;
}

/** Adds what the album's own page says. */
export function completed(r: Release, p: Page): Release {
  const h = p.header, facts = p.facts, copyright = p.album?.copyright?.split('\n')[0] ?? facts.find(isCopyright) ?? null;
  const tracks = (p.sections.find((s) => s.layout === 'list')?.items ?? []).filter((i) => i.kind === 'track' || i.kind === 'video');
  return {
    ...r,
    kind: tracks.length > 0 && tracks.length <= 3 ? 'single' : 'album',
    title: h?.title || r.title,
    artist: h?.artists.map((a) => a.name).join(', ') || r.artist,
    artistId: h?.artists[0]?.id ?? r.artistId,
    year: yearIn(p.album?.released ?? undefined, h?.subtitle, ...facts.filter((f) => !isCopyright(f)), copyright ?? undefined),
    label: p.album?.label ?? labelIn(copyright), copyright, about: p.description.trim(),
    cover: r.cover ?? h?.artwork ?? null,
    tracks: tracks.length ? tracks.map((t) => ({ ...t, artwork: t.artwork ?? h?.artwork ?? r.cover })) : r.tracks,
    complete: true,
  };
}

export type Format = 'vinyl' | 'cd' | 'cassette';
/** The first rule that has an opinion wins. New rules go in front of the last one. */
const RULES: ((r: Release) => Format | null)[] = [
  (r) => (r.kind === 'mix' ? 'cassette' : null),
  (r) => (r.year !== null && r.year >= 1985 && r.year <= 2007 ? 'cd' : null),
  () => 'vinyl',
];
export const formatFor = (r: Release, wanted: Format | 'auto'): Format =>
  wanted !== 'auto' ? wanted : RULES.reduce<Format | null>((f, rule) => f ?? rule(r), null)!;

/** Splits a track list over two sides of about the same length. */
export function sides(tracks: Item[]): [Item[], Item[]] {
  const total = tracks.reduce((s, t) => s + (t.duration ?? 200), 0);
  let sum = 0, at = 0;
  while (at < tracks.length && (at === 0 || sum + (tracks[at].duration ?? 200) / 2 < total / 2)) sum += tracks[at++].duration ?? 200;
  return [tracks.slice(0, at), tracks.slice(at)];
}

/** Where the needle or tape is: which side, and how far through it, from 0 to 1. */
export function progress(tracks: Item[], id: string, position: number, duration: number): { side: 0 | 1; at: number; index: number } {
  const both = sides(tracks), index = tracks.findIndex((t) => t.id === id);
  const side = index >= both[0].length ? 1 : 0, own = both[side];
  if (index < 0) return { side: 0, at: duration ? Math.min(1, position / duration) : 0, index };
  const length = own.reduce((s, t) => s + (t.duration ?? 200), 0);
  const before = own.slice(0, side ? index - both[0].length : index).reduce((s, t) => s + (t.duration ?? 200), 0);
  return { side, at: Math.min(1, (before + position) / Math.max(1, length)), index };
}

/** The same song in a track list: by its number, or else the only one of that name. */
export function trackOf(tracks: Item[], i: Item): Item | null {
  const same = tracks.find((t) => t.id === i.id);
  if (same) return same;
  const named = tracks.filter((t) => fold(t.title) === fold(i.title));
  if (named.length) return named.length === 1 ? named[0] : null;
  // "Song (feat. Somebody)" in one place is "Song" in another. The length must fit too, or it could be another version.
  const near = tracks.filter((t) => bare(t.title) && bare(t.title) === bare(i.title) && !!t.duration && !!i.duration && Math.abs(t.duration - i.duration) <= 2);
  return near.length === 1 ? near[0] : null;
}
const bare = (s: string) => fold(s).replace(/[([](feat|ft|with)\b.*?[)\]]/g, ' ').replace(/ (feat|ft)\b.*$/, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const fold = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
