import type { Item } from '../../../shared';

export function clock(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '';
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), rest = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${rest}` : `${m}:${rest}`;
}

/** Asks the image host for roughly the size that will be drawn, `px` points wide. `fill`: a wide picture is cut to a square, so its height counts. */
export function sized(url: string | null, px: number, fill = false): string | null {
  if (!url) return null;
  if (/googleusercontent\.com|ggpht\.com/.test(url)) return url.replace(/=w\d+-h\d+/, `=w${px}-h${px}`);
  if (url.startsWith('https://cdn-images.dzcdn.net/')) {
    const step = [250, 500, 1000].find((s) => s >= px) ?? 1000;
    return url.replace('/1000x1000-', `/${step}x${step}-`);
  }
  if (url.startsWith('https://resources.tidal.com/images/') && url.endsWith('/640x640.jpg')) {
    const step = [80, 160, 320, 640, 1280].find((s) => s >= px) ?? 1280;
    return url.replace('/640x640.jpg', `/${step}x${step}.jpg`);
  }
  // Spotify writes the size into the first half of a picture's name.
  const cover = /^(https:\/\/i\.scdn\.co\/image\/)ab67616d0000b273([0-9a-f]{24})$/.exec(url), face = /^(https:\/\/i\.scdn\.co\/image\/)ab6761610000e5eb([0-9a-f]{24})$/.exec(url);
  if (cover) return `${cover[1]}${px <= 64 ? 'ab67616d00004851' : px <= 300 ? 'ab67616d00001e02' : 'ab67616d0000b273'}${cover[2]}`;
  if (face) return `${face[1]}${px <= 160 ? 'ab6761610000f178' : px <= 320 ? 'ab67616100005174' : 'ab6761610000e5eb'}${face[2]}`;
  // Apple draws any size that is asked for. A wide picture keeps its shape.
  const apple = /^(https:\/\/is\d(?:-ssl)?\.mzstatic\.com\/image\/thumb\/.+\/)(\d+)x(\d+)([a-zA-Z]{2}[^/]*)$/.exec(url);
  if (apple) {
    const [w, h] = [Number(apple[2]), Number(apple[3])], step = [60, 120, 160, 300, 400, 500, 600, 800, 1200].find((s) => s >= px) ?? 1200, k = Math.min(step / Math.max(fill ? Math.min(w, h) : w, 1), w < 600 ? 1 : 2);
    return `${apple[1]}${Math.round(w * k)}x${Math.round(h * k)}${apple[4]}`;
  }
  // Playlists and videos on TIDAL come in sizes of their own.
  if (url.startsWith('https://resources.tidal.com/images/') && url.endsWith('/750x750.jpg')) {
    const step = [160, 320, 480, 640, 750, 1080].find((s) => s >= px) ?? 1080;
    return url.replace('/750x750.jpg', `/${step}x${step}.jpg`);
  }
  if (url.startsWith('https://resources.tidal.com/images/') && url.endsWith('/1080x720.jpg')) {
    if (fill) px *= 1.5;
    return url.replace('1080x720', px <= 160 ? '160x107' : px <= 480 ? '480x320' : px <= 750 ? '750x500' : '1080x720');
  }
  return url;
}

/** A section of videos is drawn wide, as both services do. */
export const isVideos = (items: Item[]) => items.length > 0 && items.every((i) => i.kind === 'video');

export const isTrack = (i: Item) => i.kind === 'track' || i.kind === 'video';

const KINDS: Record<Item['kind'], string> = {
  track: 'Song', video: 'Video', album: 'Album', artist: 'Artist', playlist: 'Playlist', mix: 'Mix', other: '',
};
export const kindName = (i: Item) => KINDS[i.kind];

/** Each service has its own words for keeping something. */
export function saveLabel(provider: string, i: Item, on: boolean): string {
  if (provider === 'tidal') return on ? 'Remove from collection' : 'Save to collection';
  if (provider === 'spotify') return i.kind === 'artist' ? (on ? 'Unfollow' : 'Follow') : isTrack(i) ? (on ? 'Remove from Liked Songs' : 'Add to Liked Songs') : on ? 'Remove from Your Library' : 'Add to Your Library';
  if (provider === 'apple-music') return i.kind === 'artist' ? (on ? 'Unfollow' : 'Follow') : on ? 'Delete from Library' : 'Add to Library';
  if (i.kind === 'artist') return on ? 'Unsubscribe' : 'Subscribe';
  if (i.kind === 'track' || i.kind === 'video') return on ? 'Remove like' : 'Like';
  return on ? 'Remove from library' : 'Save to library';
}

/** One line under a title in search: what it is, then what the service says about it. */
export function detail(i: Item): string {
  const kind = kindName(i), about = i.subtitle || i.artists.map((a) => a.name).join(', ');
  return !kind || about.startsWith(kind) || i.kind === 'artist' ? about || kind : [kind, about].filter(Boolean).join(' \u2022 ');
}
