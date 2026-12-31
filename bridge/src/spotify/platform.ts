// Spotify's web page keeps its own services in one register: the player, the
// library, the playlists. Its buttons call them, and TAORUS calls the same
// ones, so the page stays in charge of talking to Spotify.
//
// The register also holds services for sessions and tokens. Only the ones
// named in `Services` are ever asked for. Names and behaviour were read from
// the page itself; Spicetify (LGPL-2.1) documents several of them. No code is
// copied. Spotify does not support this, and may change it at any time.

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Row { uri: string; uid?: string | null }
type Place = { before: 'start' | Row } | { after: 'end' | Row };

export interface Song extends Row {
  type: string; name?: string; provider?: string | null; duration?: { milliseconds: number };
  album?: { uri: string; name: string; images?: Picture[] }; artists?: { uri: string; name: string }[]; images?: Picture[]; metadata?: Record<string, string> | null;
}
export interface Picture { url: string; width?: number | null; height?: number | null }

export interface PlayerState {
  timestamp: number; positionAsOfTimestamp: number; duration: number; isPaused: boolean; isBuffering: boolean;
  item: Song | null; context: { uri: string } | null; shuffle: boolean; smartShuffle?: boolean; repeat: 0 | 1 | 2; speed?: number;
  playbackQuality?: { bitrateLevel: number };
  restrictions?: Record<string, boolean | string[] | unknown>;
}

interface Services {
  PlayerAPI: {
    getCapabilities(): { maxNextTracks: number };
    getState(): PlayerState | null;
    getQueue(): { current: Song | null; queued: Song[]; nextUp: Song[] };
    play(context: { uri: string }, origin: object, options: object): Promise<void>;
    pause(): Promise<void>; resume(): Promise<void>; seekTo(ms: number): Promise<void>;
    skipToNext(row?: Row): Promise<void>; skipToPrevious(): Promise<void>;
    setShuffle(on: boolean): Promise<void>; setRepeat(mode: 0 | 1 | 2): Promise<void>;
    addToQueue(rows: Row[]): Promise<void>; playAsNextInQueue(rows: Row[]): Promise<void>; removeFromQueue(rows: Row[]): Promise<void>;
    reorderQueue(rows: Row[], to: { before: Row } | { after: Row }): Promise<void>;
  };
  PlaybackAPI: { getVolume(): Promise<number>; setVolume(v: number): Promise<void> };
  LibraryAPI: {
    checkIfLoggedIn(): void;
    getContents(how: object): Promise<{ items: any[]; totalLength?: number }>;
    getTracks(how: object): Promise<{ items: any[]; totalLength: number; offset: number }>;
    add(what: { uris: string[] }): Promise<void>; remove(what: { uris: string[] }): Promise<void>;
    contains(...uris: string[]): Promise<boolean[]>;
  };
  PlaylistAPI: {
    getContents(uri: string, how: object): Promise<{ items: any[]; totalLength: number; offset: number }>;
    add(uri: string, songs: string[], to: Place): Promise<void>;
    remove(uri: string, rows: Row[]): Promise<void>;
    move(uri: string, rows: Row[], to: Place): Promise<void>;
    updateDetails(uri: string, to: { name: string; description: string }, how: { rejectOnError: true }): Promise<void>;
  };
  RootlistAPI: { createPlaylist(name: string, to: Place): Promise<string | null>; remove(rows: Row[]): Promise<void> };
  RecentlyPlayedAPI: { getContexts(): Promise<any> };
  History: { push(path: string): void; location: { pathname: string } };
}

interface Register { _map: Map<symbol, unknown>; resolve(key: symbol): any }
let register: Register | null = null;
let lookedAt = 0;

/** What the page hands down to its parts, looked up once in its React tree. */
function search<T>(fits: (props: any) => T | null): T | null {
  for (const el of document.querySelectorAll('body, body > div')) {
    const key = Object.keys(el).find((k) => k.startsWith('__reactContainer'));
    const todo = key ? [(el as any)[key]] : [];
    for (let n = 0; todo.length && n < 20_000; n++) {
      const fiber = todo.pop();
      if (!fiber) continue;
      const v = fiber.memoizedProps && typeof fiber.memoizedProps === 'object' ? fits(fiber.memoizedProps) : null;
      if (v) return v;
      todo.push(fiber.sibling, fiber.child);
    }
  }
  return null;
}

/** One of the page's services, or null while the page starts or when Spotify has changed it. */
export function service<K extends keyof Services>(name: K): Services[K] | null {
  if (!register) {
    if (Date.now() - lookedAt < 500) return null;
    lookedAt = Date.now();
    register = search(({ value: v }) => (typeof v?._map?.keys === 'function' && typeof v.resolve === 'function' ? (v as Register) : null));
  }
  const key = [...(register?._map.keys() ?? [])].find((s) => s.description === name);
  try { return key ? register!.resolve(key) : null; } catch { return null; }
}

/** Answers the page keeps between starts. Without this, a second start shows nothing, because the page does not ask again. */
interface Kept { getQueryCache(): { getAll(): { queryKey: readonly unknown[]; state: { status: string; fetchStatus?: string; dataUpdatedAt: number; data?: any } }[] } }
let store: Kept | null = null;
export function kept(fits: (name: string, asked: any) => boolean): { data: any; at: number } | null {
  store ??= search(({ client: c }) => (typeof c?.getQueryCache === 'function' ? (c as Kept) : null));
  const q = store?.getQueryCache().getAll().find(({ queryKey: [name, asked], state: s }) => typeof name === 'string' && s.status === 'success' && s.fetchStatus !== 'fetching' && s.data?.data && fits(name, asked));
  return q ? { data: q.state.data.data, at: q.state.dataUpdatedAt } : null;
}
