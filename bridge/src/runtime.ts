// Shared by every bridge. It runs inside the official page and is the only
// link between that page and TAORUS. It never reads cookies, tokens or
// passwords, and it does not touch adverts or copy protection.
import { weigh } from '../../shared/weigh';
import type { AlbumInfo, BridgeMessage, ErrorKind, Item, Playback, Queue, Reply, Request } from '../../shared';
import { rest, rests, settle } from './rest';
import { refresh, stage, watch, type Picture } from './stage';

export class BridgeError extends Error {
  constructor(public kind: ErrorKind, message: string) {
    super(message);
  }
}

export interface Adapter {
  handle(request: Request): Promise<Reply>;
  playback(): Playback;
  queue(): Queue;
  /** The moving picture, when there is one. */
  picture(): Picture | null;
  /** The bridge asks the service's own programs and never reads what is laid out, so the page need not be. */
  unseen?: boolean;
  /** Whether the service itself is there yet, and not a page that comes before it. Without this it always is. */
  arrived?(): boolean;
  status(): { account: 'unknown' | 'signedOut' | 'signedIn'; attention: string | null };
}

/** How long a page may take before TAORUS speaks up. Well below the time after which the core calls it silent. */
const PATIENCE_MS = 8_000;

export const DONE: Reply = { type: 'done' };
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Waits until `read` gives a value, or fails after `ms`. */
export async function until<T>(read: () => T | null | undefined | false, ms: number, what: string): Promise<T> {
  const end = Date.now() + ms;
  for (;;) {
    const value = read();
    if (value) return value;
    if (Date.now() > end) throw new BridgeError('timeout', `${what} did not respond in time.`);
    await sleep(100);
  }
}

export function item(part: Partial<Item> & Pick<Item, 'id' | 'kind' | 'title'>): Item {
  return {
    subtitle: '', artists: [], album: null, artwork: null, motion: null, duration: null, explicit: false,
    quality: null, plays: null, tint: null, play: null, open: null, saved: null, save: null, entry: null, editable: false, ...part,
  };
}

/** What a service said about an album. The rest stays empty. */
export const album = (part: Partial<AlbumInfo>): AlbumInfo => ({ form: null, released: null, genre: null, label: null, copyright: null, count: null, duration: null, video: null, ...part });
/** 2013-05-17 or 2013, from any longer form that begins like that. Services write 0000-00-00 when they do not know. */
export const dayOf = (d: unknown): string | null => { const m = /^((?:19|20)\d\d)(?:-(\d\d)-(\d\d))?/.exec(typeof d === 'number' ? String(d) : typeof d === 'string' ? d : ''); return m ? (m[2] && m[2] !== '00' && m[3] !== '00' ? m[0] : m[1]) : null; };

/** Where an item's page is. A link on an artist's name only knows the kind and the id. */
export function pathOf(i: Item): string {
  const path = (i.open as { path?: unknown } | null)?.path;
  if (typeof path === 'string') return path;
  if (!i.open && i.id && ['album', 'artist', 'playlist'].includes(i.kind)) return `/${i.kind}/${i.id}`;
  throw new BridgeError('unsupported', 'This has no page.');
}

/** Rows are named by position and id, so a list that changed in the meantime is never edited by mistake. */
export function guard(items: Item[], index: number, id: string): void {
  if (items[index]?.id !== id) throw new BridgeError('failed', 'The list changed in the meantime. Try again.');
}

/** "3:47" or "1:02:03" to seconds. */
export function seconds(text: string): number | null {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(text.trim());
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}

type Invoke = (command: string, args: unknown) => Promise<unknown>;

export function start(adapter: Adapter): void {
  const invoke = (window as unknown as { __TAURI_INTERNALS__?: { invoke: Invoke } }).__TAURI_INTERNALS__?.invoke;
  if (!invoke) return;
  const send = (message: BridgeMessage) => void invoke('bridge_message', { message }).catch(() => {});

  const last: Record<string, string> = {};
  const sendIfChanged = (message: BridgeMessage, force = false) => {
    const text = JSON.stringify(message);
    if (!force && last[message.type] === text) return;
    last[message.type] = text;
    send(message);
  };

  watch(() => adapter.picture(), (gesture) => send({ type: 'gesture', gesture }));

  // Some services put a page in front that checks the browser and moves on by itself.
  // Nothing is said until the service is there, or until somebody has to help.
  const from = Date.now();
  let here = false;
  const arrive = () => {
    if (!here && (!adapter.arrived || adapter.arrived() || Date.now() - from > PATIENCE_MS)) { here = true; send({ type: 'hello' }); }
    return here;
  };

  let beat = 0;
  const publish = () => {
    if (!arrive()) return;
    try {
      // The status doubles as a heartbeat, so the core can tell when a page dies.
      sendIfChanged({ type: 'status', ...adapter.status() }, beat++ % 5 === 0);
      sendIfChanged({ type: 'playback', playback: adapter.playback() });
      sendIfChanged({ type: 'queue', queue: adapter.queue() });
      refresh();
      settle();
    } catch (e) {
      console.warn('[taorus]', e);
    }
  };

  Object.defineProperty(window, '__taorus', {
    value: async (id: number, request: Request) => {
      try {
        if (request.op === 'stage') await stage(request.on, request.height);
        send({ type: 'reply', id, reply: request.op === 'stage' ? DONE : await adapter.handle(request) });
      } catch (e) {
        const known = e instanceof BridgeError;
        send({
          type: 'failure', id,
          error: { kind: known ? e.kind : 'failed', message: known ? e.message : 'The official page returned something TAORUS did not understand.' },
        });
        if (!known) console.warn('[taorus]', e);
      }
      publish();
    },
  });

  // The core says whether anybody can see this page. It may rest once it has loaded.
  rests(!!adapter.unseen);
  let seen = true, loaded = false;
  const update = () => rest(!seen && loaded);
  Object.defineProperty(window, '__taorusSeen', { value: (yes: boolean) => { seen = yes; update(); } });
  const done = () => setTimeout(() => { loaded = true; update(); }, 4000);
  if (document.readyState === 'complete') done(); else addEventListener('load', done, { once: true });

  for (const type of ['play', 'playing', 'pause', 'waiting', 'seeked', 'ended', 'loadedmetadata', 'volumechange', 'resize']) {
    addEventListener(type, () => queueMicrotask(publish), true);
  }
  // Only the measuring session asks for this.
  Object.defineProperty(window, '__taorusWeigh', { value: () => send({ type: 'weight', weight: weigh() }) });

  // Somebody waits for a page that slept, so everything is said again at once.
  Object.defineProperty(window, '__taorusHere', { value: () => { for (const k in last) delete last[k]; here = false; beat = 0; publish(); } });
  setInterval(publish, 1000);
  publish();
  if (!here) { const soon = setInterval(() => { if (arrive()) { clearInterval(soon); publish(); } }, 50); }
}
