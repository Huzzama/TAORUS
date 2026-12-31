// TIDAL's web player keeps its state in one Redux store and does its work in
// answer to actions sent there. TAORUS finds that store and sends the same
// actions the page's own buttons send, so the page stays in charge of talking
// to TIDAL. Finding the store through React follows tidal-hifi (MIT). Action
// names were checked against tidal-hifi and TidaLuna (Ms-PL). No code is copied.
//
// The store also holds session data. TAORUS reads the parts named in `State`
// and nothing else.
import { BridgeError, until } from '../runtime';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = any;
type Id = string | number;

export interface State {
  content: Record<string, Record<string, Loose>>;
  favorites: Record<string, Id[]>;
  playQueue: { elements: { mediaItemId: Id; uid: string }[]; currentIndex: number; repeatMode: 0 | 1 | 2; shuffleModeEnabled: boolean };
  playbackControls: {
    playbackState: string; volume: number; mediaProduct?: { productId?: Id };
    playbackContext?: { actualAudioQuality?: string; actualDuration?: number; bitDepth?: number | null; sampleRate?: number | null; codec?: string; actualAssetPresentation?: string };
  };
  settings: { quality?: { streaming?: string } };
  session: { userId?: Id };
  search?: { recentSearches?: { kind: string; text: string }[] };
}
interface Store { dispatch(action: { type: string; payload?: unknown }): unknown; getState(): State }

let found: Store | null = null;
let lookedAt = 0;

function search(): Store | null {
  for (const el of document.body?.querySelectorAll('*') ?? []) {
    const key = Object.keys(el).find((k) => k.startsWith('__reactFiber') || k.startsWith('__reactContainer'));
    for (let fiber = key ? (el as Loose)[key] : null; fiber; fiber = fiber.return) {
      const s = fiber.memoizedProps?.store ?? fiber.memoizedProps?.value?.store;
      if (s?.dispatch && s?.getState?.()?.playQueue) return s;
    }
  }
  return null;
}

/** The store, or null when TIDAL has not started or has changed shape. */
export function store(): Store | null {
  if (!found && Date.now() - lookedAt > 1000) {
    lookedAt = Date.now();
    found = search();
  }
  return found;
}

export const state = (): State | null => store()?.getState() ?? null;

export function send(type: string, payload?: unknown): void {
  const s = store();
  if (!s) throw new BridgeError('notReady', 'TIDAL is still starting.');
  s.dispatch({ type, payload });
}

/** What the page's own requests that change something came back with. */
export const writes: { path: string; ok: boolean; at: number }[] = [];

/**
 * Sends an action and waits for proof that it worked: either the page's state
 * shows it, or TIDAL's servers accepted the page's request.
 */
export async function change(type: string, payload: unknown, path: RegExp, done: () => boolean, ms = 8000): Promise<void> {
  const from = Date.now();
  send(type, payload);
  const answer = await until(() => {
    if (done()) return 'done';
    const w = writes.find((x) => x.at >= from && path.test(x.path));
    return w ? (w.ok ? 'done' : 'refused') : null;
  }, ms, 'TIDAL');
  if (answer === 'refused') throw new BridgeError('failed', 'TIDAL refused this change.');
}

/** Lists such as a playlist or saved albums, which the page loads in parts. */
export interface ListRef { group: string; name: string }
const TYPES: Record<string, string> = { trackLists: 'mediaItems', videoLists: 'mediaItems', albumLists: 'album', artistLists: 'artist', mixLists: 'mix', playlistLists: 'playlist' };
const ENTITIES: Record<string, string> = { trackLists: 'mediaItems', albumLists: 'albums', artistLists: 'artists', mixLists: 'mixes', playlistLists: 'playlists' };

export function findList(group: string, test: RegExp): ListRef | null {
  const lists = state()?.content[group] ?? {};
  const name = Object.keys(lists).find((k) => test.test(k) || test.test(lists[k]?.dataApiPath ?? ''));
  return name ? { group, name } : null;
}

export function readList({ group, name }: ListRef): { ids: string[]; entities: Loose[]; count: number; complete: boolean; total: number } | null {
  const content = state()?.content, list = content?.[group]?.[name];
  if (!content || !list) return null;
  type Order = { items?: Id[]; isFullyLoaded?: boolean; loading?: boolean };
  const orders = (list.sorted ?? {}) as Record<string, Order>;
  // The default order is the one whose positions TIDAL uses when a playlist is edited.
  const best = orders.defaultSort?.items?.length ? orders.defaultSort
    : Object.values(orders).sort((a, b) => (b.items?.length ?? 0) - (a.items?.length ?? 0))[0];
  if (!best?.items || (best.loading && !best.items.length)) return null;
  const table = content[ENTITIES[group]] ?? {};
  const ids = best.items.map(String);
  return { ids, entities: ids.map((id) => table[id] ?? null), count: best.items.length, complete: !!best.isFullyLoaded, total: list.totalNumberOfItems ?? best.items.length };
}

export const loadList = (ref: ListRef) => send('content/LOAD_LIST_ITEMS_PAGE', { listName: ref.name, listType: TYPES[ref.group] });

export async function growList(ref: ListRef, beyond: number): Promise<void> {
  loadList(ref);
  await until(() => { const l = readList(ref); return l && (l.count > beyond || l.complete); }, 12_000, 'TIDAL');
}
