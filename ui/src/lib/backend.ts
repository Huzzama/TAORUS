// The only file that knows how the interface reaches the core.
import type { AppState, Gesture, Playback, ProviderError, ProviderId, Queue, Reply, Request, Settings } from '../../../shared';
import type { PhotoQuestion, WebPhoto } from '../media/photos';
import type { Piece, Text } from '../media/story';
import type { Raw } from './report';

/** Where the moving picture goes, in our own pixels. `fullHeight` keeps its size while controls cover its lower edge. */
export interface Spot { x: number; y: number; width: number; height: number; fullHeight: number }

/** Only what is named changes, also inside. `null` is the default again. */
export type Change<T> = { [K in keyof T]?: T[K] extends readonly unknown[] | string | number | boolean | null ? T[K] | null : Change<T[K]> | null };
/** The same as the core does it, for the browser without one. */
export function merged(all: unknown, by: unknown): unknown {
  const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
  if (!plain(by)) return by;
  const out: Record<string, unknown> = plain(all) ? { ...all } : {};
  // A value that may be nothing stays as nothing. The core fills in the default.
  for (const [k, v] of Object.entries(by)) { if (v === null && !NULLABLE.has(k)) delete out[k]; else out[k] = v === null ? null : merged(out[k], v); }
  return out;
}
const NULLABLE = new Set(['colour', 'always', 'photos', 'webPhotos', 'facts', 'background', 'accent']);

export type KeyFor = 'search' | 'writer';
/** What the core is asked to look for and write about. */
export interface Question { subject: 'album' | 'song'; artist: string; album: string; song: string; year: number | null; texts: Text[] }
export interface Backend {
  getState(): Promise<AppState>;
  request(provider: ProviderId, request: Request): Promise<Reply>;
  selectProvider(provider: ProviderId): Promise<void>;
  reloadPlayer(provider: ProviderId): Promise<void>;
  showPlayer(provider: ProviderId, visible: boolean): Promise<void>;
  changeSettings(change: Change<Settings>): Promise<void>;
  /** Writes a check's result to this computer and returns the file's path. */
  saveReport(provider: ProviderId, text: string): Promise<string>;
  placeVideo(spot: Spot | null): Promise<void>;
  fullscreen(on: boolean): Promise<void>;
  /** The bytes of a cover whose host does not let a page draw with it. */
  cover(url: string): Promise<ArrayBuffer>;
  /** An answer from an open database, as text. */
  facts(url: string): Promise<string>;
  /** Deletes the answers of the open databases that are kept on this computer. */
  forgetFacts(): Promise<void>;
  /** Short texts written from sources and checked against them. It fails without a key. */
  research(q: Question): Promise<Piece[]>;
  /** At most ten photographs from the time of an album, each with the page it is on. It fails without keys. */
  photos(q: PhotoQuestion): Promise<WebPhoto[]>;
  /** The bytes of one of them. */
  photograph(url: string): Promise<ArrayBuffer>;
  /** Which keys for that are in the system's vault. The keys themselves never come back. */
  keys: { ready(): Promise<Record<KeyFor, boolean>>; set(which: KeyFor, key: string | null): Promise<void> };
  /** Opens a source in the person's own browser. */
  openPage(url: string): Promise<void>;
  /** A measuring session, on this computer only. */
  measure: { start(): Promise<string>; note(lines: string[]): Promise<void>; stop(): Promise<Raw>; save(dir: string, text: string): Promise<string> };
  listen(on: { state(s: AppState): void; playback(p: Playback): void; queue(q: Queue): void; gesture(g: Gesture): void }): Promise<void>;
}

export const asError = (e: unknown): ProviderError =>
  e && typeof e === 'object' && 'kind' in e && 'message' in e
    ? (e as ProviderError)
    : { kind: 'failed', message: typeof e === 'string' ? e : 'Something went wrong inside TAORUS.' };

async function tauri(): Promise<Backend> {
  const { invoke } = await import('@tauri-apps/api/core');
  const { listen } = await import('@tauri-apps/api/event');
  return {
    getState: () => invoke('get_state'),
    request: (provider, request) => invoke('request', { provider, request }),
    selectProvider: (provider) => invoke('select_provider', { provider }),
    reloadPlayer: (provider) => invoke('reload_player', { provider }),
    showPlayer: (provider, visible) => invoke('show_player', { provider, visible }),
    changeSettings: (change) => invoke('change_settings', { change }),
    saveReport: (provider, text) => invoke('save_report', { provider, text }),
    placeVideo: (spot) => invoke('place_video', { spot }),
    fullscreen: (on) => invoke('fullscreen', { on }),
    cover: (url) => invoke<ArrayBuffer>('cover', { url }),
    facts: (url) => invoke<string>('facts', { url }),
    forgetFacts: () => invoke('forget_facts'),
    research: (question) => invoke('research', { question }),
    photos: (question) => invoke('photos', { question }),
    photograph: (url) => invoke<ArrayBuffer>('photograph', { url }),
    keys: { ready: () => invoke('research_ready'), set: (which, key) => invoke('research_key', { which, key }) },
    openPage: (url) => invoke('open_page', { url }),
    measure: {
      start: () => invoke('measure_start'),
      note: (lines) => invoke('measure_note', { lines }),
      stop: () => invoke('measure_stop'),
      save: (dir, text) => invoke('measure_save', { dir, text }),
    },
    async listen(on) {
      await Promise.all([
        listen<AppState>('state', (e) => on.state(e.payload)),
        listen<Playback>('playback', (e) => on.playback(e.payload)),
        listen<Queue>('queue', (e) => on.queue(e.payload)),
        listen<Gesture>('gesture', (e) => on.gesture(e.payload)),
      ]);
    },
  };
}

export async function connect(): Promise<Backend> {
  // In a plain browser during development, invented data stands in for the core.
  if (import.meta.env.DEV && !('__TAURI_INTERNALS__' in window)) return (await import('./mock')).mock();
  return tauri();
}
