// Listens to the answers the official page asks for itself. Only the kinds
// named here are kept. Addresses, headers, tokens and the account's own data
// are never stored: of the account, only "signed in, yes or no" is read.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;
export type Kind = 'album' | 'artist' | 'playlist' | 'feed' | 'search' | 'discography' | 'lyrics';

const KINDS: Record<string, Kind> = {
  'deezer.pageAlbum': 'album', 'deezer.pageArtist': 'artist', 'deezer.pagePlaylist': 'playlist', 'page.get': 'feed', 'song.getLyrics': 'lyrics',
  SearchFull: 'search', SearchTracksTab: 'search', SearchAlbumsTab: 'search', SearchArtistsTab: 'search', SearchPlaylistsTab: 'search', ArtistDiscographyByType: 'discography',
};

/** The name of the question, without anything else that is in it. */
export function nameOf(address: string, body: unknown): string | null {
  let url: URL;
  try { url = new URL(address, 'https://www.deezer.com'); } catch { return null; }
  if (url.pathname === '/ajax/gw-light.php') return url.searchParams.get('method');
  if (url.host !== 'pipe.deezer.com' || typeof body !== 'string') return null;
  return /"operationName"\s*:\s*"(\w+)"/.exec(body)?.[1] ?? null;
}

export class Answers {
  signedIn: boolean | null = null;
  #waiting = new Set<(kind: Kind, data: Json) => void>();

  /** Calls `hear` for each answer until the returned function is called. */
  listen(hear: (kind: Kind, data: Json) => void): () => void {
    this.#waiting.add(hear);
    return () => this.#waiting.delete(hear);
  }

  take(name: string | null, json: Json): void {
    if (name === 'Me') {
      if (json?.data && 'me' in json.data) this.signedIn = !!json.data.me;
      return;
    }
    const kind = name && KINDS[name];
    const data = json?.results ?? json?.data;
    if (kind && data) for (const hear of [...this.#waiting]) hear(kind, data);
  }

  /** Reads a copy, so the page gets its answer untouched and at once. */
  attach(on: { fetch: typeof fetch }): void {
    const real = on.fetch;
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const self = this;
    on.fetch = function (this: unknown, ...args: Parameters<typeof fetch>) {
      const reply = real.apply(on, args);
      const [to, how] = args;
      const name = nameOf(to instanceof Request ? to.url : String(to), how?.body);
      if (name === 'Me' || (name && name in KINDS)) {
        reply.then((r) => r.clone().json()).then((json) => self.take(name, json)).catch(() => {});
      }
      return reply;
    } as typeof fetch;
  }
}
