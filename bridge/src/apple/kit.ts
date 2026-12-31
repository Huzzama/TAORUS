// The part of Apple's own player library, MusicKit, that TAORUS uses. The
// official page carries it as `window.MusicKit`. Its functions are described at
// js-cdn.music.apple.com/musickit/v3/docs. The queue's own two functions are not
// described there, so they are checked before use.

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Media { id: string; type: string; attributes?: any; playbackType?: number; flavor?: string; container?: any }
export interface MusicQueue {
  items: Media[]; position: number; length: number;
  spliceQueueItems?(at: number, count: number, add?: any[]): any[];
  clearAfterCurrent?(): void;
}
export interface Kit {
  api: { music(path: string, query?: Record<string, unknown>, how?: { fetchOptions: { method: string; body?: string } }): Promise<{ data: any }> };
  isAuthorized: boolean; storefrontId: string; storefrontCountryCode?: string;
  nowPlayingItem: Media | null; playbackState: number; currentPlaybackTime: number; currentPlaybackDuration: number;
  volume: number; shuffleMode: 0 | 1; repeatMode: 0 | 1 | 2; autoplayEnabled: boolean; bitrate: number;
  queue: MusicQueue | null; videoContainerElement: HTMLElement | null;
  play(): Promise<void>; pause(): Promise<void>; stop(): Promise<void>; seekToTime(s: number): Promise<void>;
  skipToNextItem(): Promise<void>; skipToPreviousItem(): Promise<void>; changeToMediaAtIndex(n: number): Promise<void>;
  setQueue(what: Record<string, unknown>): Promise<unknown>; playNext(what: Record<string, unknown>): Promise<unknown>; playLater(what: Record<string, unknown>): Promise<unknown>;
  addEventListener(name: string, hear: (e: any) => void): void;
}

let found: Kit | null = null;
export function kit(): Kit | null {
  if (found) return found;
  try {
    const k = (window as any).MusicKit?.getInstance?.();
    if (typeof k?.api?.music === 'function' && typeof k.setQueue === 'function') found = k;
  } catch { /* The page has not set it up yet. */ }
  return found;
}

export const STATES = ['none', 'loading', 'playing', 'paused', 'stopped', 'ended', 'seeking', '', 'waiting', 'stalled', 'completed'];
/** MusicKit marks samples itself. */
export const SAMPLE = 1;
