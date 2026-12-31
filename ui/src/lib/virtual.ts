// A virtual album: a long video that is on no album, shown the way an album is
// shown. It says so everywhere, has no number of a release, and holds only what
// the service said about the video. No service is named here: whichever one can
// say what is in a long video gets this view.
import type { AlbumInfo, Compilation, Item, Page } from '../../../shared';
import { span } from './album';
import { isTrack } from './format';

/** Shorter than this and on no album is a single. Longer may have parts, so the service is asked. */
export const LONG_ENOUGH = 8 * 60;
export const mayBeVirtual = (i: Item | null): i is Item => !!i && isTrack(i) && !i.album?.id && (i.duration ?? 0) >= LONG_ENOUGH && !partOf(i);

/** What plays one part: the video, and where in it the part begins. No adapter ever sees this. */
export interface Part { video: Item; start: number }
export const partOf = (i: Item | null | undefined): Part | null => (i?.play as { part?: Part } | null)?.part ?? null;

/** One of its tracks, and not the virtual album as a whole. */
export const partIs = (i: Item): boolean => !!partOf(i) && i.kind === 'track';

const blank: Item = { id: '', kind: 'track', title: '', subtitle: '', artists: [], album: null, artwork: null, motion: null, duration: null, explicit: false, quality: null, plays: null, tint: null, play: null, open: null, saved: null, save: null, entry: null, editable: false };

/** The parts as rows of a track list. Their artists lead nowhere, because a text only names them. */
export const partsOf = (c: Compilation, video: Item): Item[] => c.chapters.map((p) => ({
  ...blank, id: `${c.video}@${p.start}`, title: p.title, subtitle: p.artist ?? '', artists: p.artist ? [{ name: p.artist, id: null }] : [],
  artwork: c.artwork, duration: Math.max(0, p.end - p.start), play: { part: { video, start: p.start } },
}));

/** Which part is on at this moment: the last that has begun. -1 before the first one. */
export function partAt(c: Compilation | null, position: number): number {
  let at = -1;
  for (const p of c?.chapters ?? []) { if (p.start > position + 0.25) break; at++; }
  return at;
}

const isTime = /(^|[\s([])(\d{1,2}:)?\d{1,2}:\d{2}($|[\s)\]\-–—:|])/;
/** The description for the booklet: without the track list, which is printed elsewhere, and without rows of links and tags. */
export const plainly = (c: Compilation): string => c.description.split('\n')
  .filter((l) => !(c.chapters.length && isTime.test(l)) && !/https?:\/\/|www\.|\S@\S+\.\w|^\s*(#\S+\s*)+$/.test(l)).join('\n').replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*(\n\s*)+/g, '\n\n').trim();

export const VIRTUAL = 'Virtual Album';
export function pageOf(c: Compilation, video: Item): Page {
  const items = partsOf(c, video);
  const album: AlbumInfo = { form: VIRTUAL, released: null, genre: null, label: null, copyright: null, count: items.length || null, duration: c.duration, video: c.video };
  return {
    header: { ...blank, id: `video:${c.video}`, kind: 'album', title: c.title, subtitle: c.channel.name, artists: c.channel.name ? [c.channel] : [], artwork: c.artwork, duration: c.duration, play: { part: { video, start: 0 } } },
    banner: null, description: plainly(c), facts: [VIRTUAL, [items.length ? `${items.length} ${items.length === 1 ? 'song' : 'songs'}` : '', span(c.duration)].filter(Boolean).join(', '), c.published ? `Published ${c.published}` : ''].filter(Boolean), filters: [], more: null, album,
    message: items.length ? null : 'This video names no tracks. It plays as one long recording.',
    sections: items.length ? [{ title: '', layout: 'list', items, all: null }] : [],
  };
}
