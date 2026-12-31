// Listens to the answers the official page asks for itself. Only the kinds
// named here are kept. Addresses, headers and tokens are never stored.

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Kind = 'home' | 'section' | 'browse' | 'genre' | 'album' | 'artist' | 'playlist' | 'track' | 'search' | 'lyrics';
/** What the page asked about: an address inside Spotify, or the words of a search. */
export interface Answer { kind: Kind; about: string; data: any }

const KINDS: Record<string, Kind> = {
  home: 'home', homeSection: 'section', browseAll: 'browse', browsePage: 'genre', getAlbum: 'album', queryArtistOverview: 'artist', fetchPlaylist: 'playlist', getTrack: 'track',
  searchDesktop: 'search', searchTracks: 'search', searchAlbums: 'search', searchArtists: 'search', searchPlaylists: 'search',
};
const WORDS = /\/color-lyrics\/v2\/track\/([0-9A-Za-z]{22})(?:\/|$)/;

export const kindOf = (name: string): Kind | null => (Object.hasOwn(KINDS, name) ? KINDS[name] : null);

/** The name and subject of the question, without anything else that is in it. */
export function nameOf(address: string, body: unknown): { name: string; kind: Kind; about: string } | null {
  let url: URL;
  try { url = new URL(address, 'https://open.spotify.com'); } catch { return null; }
  if (!url.hostname.endsWith('.spotify.com')) return null;
  const song = WORDS.exec(url.pathname)?.[1];
  if (song) return { name: 'lyrics', kind: 'lyrics', about: song };
  if (!url.pathname.startsWith('/pathfinder/') || typeof body !== 'string') return null;
  try {
    const { operationName: name, variables: v } = JSON.parse(body);
    const kind = kindOf(name);
    // A later part of a list is not the page itself.
    if (!kind || (v?.offset ?? 0) > 0) return null;
    return { name, kind, about: String(v?.searchTerm ?? v?.uri ?? '') };
  } catch { return null; }
}

/**
 * The same question, asked for in English like the rest of TAORUS. Spotify sends the names of its own
 * shelves in the language that the browser asks for. The account's language stays as it is.
 */
export function inEnglish(address: string, how: RequestInit | undefined): RequestInit | undefined {
  try {
    const url = new URL(address, 'https://open.spotify.com');
    if (!how || !url.hostname.endsWith('.spotify.com') || !url.pathname.startsWith('/pathfinder/')) return how;
    const headers = new Headers(how.headers);
    headers.set('accept-language', 'en');
    return { ...how, headers };
  } catch { return how; }
}

export class Answers {
  #waiting = new Set<(a: Answer) => void>();

  listen(hear: (a: Answer) => void): () => void {
    this.#waiting.add(hear);
    return () => this.#waiting.delete(hear);
  }

  take(asked: { kind: Kind; about: string }, json: any): void {
    const data = asked.kind === 'lyrics' ? json?.lyrics : json?.data;
    if (data) for (const hear of [...this.#waiting]) hear({ kind: asked.kind, about: asked.about, data });
  }

  /** Reads a copy, so the page gets its answer untouched and at once. */
  attach(on: { fetch: typeof fetch }): void {
    const real = on.fetch;
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const self = this;
    on.fetch = function (this: unknown, ...args: Parameters<typeof fetch>) {
      const [to, how] = args, address = to instanceof Request ? to.url : String(to);
      const reply = real.call(on, to, inEnglish(address, how));
      const asked = nameOf(address, how?.body);
      if (asked) reply.then((r) => (r.ok ? r.clone().json() : null)).then((json) => self.take(asked, json)).catch(() => {});
      return reply;
    } as typeof fetch;
  }
}
