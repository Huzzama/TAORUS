// Asks Deezer through the page's own services: its client for the newer
// interface, and its caller for the older one. The page adds whatever proves
// who is asking. TAORUS neither sees nor needs it.
import { BridgeError } from '../runtime';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any;
interface Client { query(o: Json): Promise<Json>; mutate(o: Json): Promise<Json> }
type Tag = (parts: string[]) => { kind: string };
interface Caller { callAsync(o: { method: string; data: Json }): Promise<Json>; getRequest: unknown }

const CHANGED = new BridgeError('failed', 'Deezer changed its page, so TAORUS cannot ask this right now.');
let need: Json = null, tag: Tag | null = null, client: Client | null = null, caller: Caller | null = null;

/** Names inside the page change with every version of it, so its parts are found by what they do. */
function parts(mark: (source: string) => boolean): Json[] {
  if (!need) (window as Json).webpackJsonpDeezer?.push([['taorus'], {}, (r: Json) => { need = r; }]);
  if (!need?.m) return [];
  return Object.keys(need.m).filter((k) => mark(Function.prototype.toString.call(need.m[k]))).flatMap((k) => { try { return Object.values(need(k) ?? {}); } catch { return []; } });
}
function findTag(): Tag | null {
  return (parts((s) => s.includes('fragment with name')).find((v) => { try { return typeof v === 'function' && v(['query T{a}'])?.kind === 'Document'; } catch { return false; } }) as Tag) ?? null;
}
function findClient(): Client | null {
  const root = document.getElementById('dzr-app') as Json, key = root && Object.keys(root).find((k) => k.startsWith('__reactContainer'));
  const todo: Json[] = [key && root[key]];
  for (let n = 0; todo.length && n < 5000; n++) {
    const f = todo.pop();
    if (!f) continue;
    const c = f.memoizedProps?.client;
    if (typeof c?.query === 'function' && typeof c.mutate === 'function') return c;
    todo.push(f.sibling, f.child);
  }
  return null;
}

/** The page drops the reasons for a refusal, so often only an empty answer is left. */
function checked(r: Json): Json {
  // One album that is gone, or an owner who hides their name, must not take the rest of a list along.
  if (r?.data && Object.values(r.data).some((v) => v !== null && v !== undefined)) return r.data;
  const said = (r?.error?.errors ?? r?.errors ?? [r?.error]).map((e: Json) => `${e?.message ?? ''} ${e?.type ?? ''}`).join(' ').trim();
  if (/unlogged|jwt/i.test(said)) throw new BridgeError('signInRequired', 'Sign in to Deezer first.');
  if (r?.data && !said) return r.data;
  throw new BridgeError('failed', 'Deezer refused this.');
}

const docs = new Map<string, { kind: string }>();
async function send(how: 'query' | 'mutate', text: string, variables: Json): Promise<Json> {
  tag ??= findTag();
  client ??= findClient();
  if (!tag || !client) throw CHANGED;
  const doc = docs.get(text) ?? tag([text]);
  docs.set(text, doc);
  const late = new Promise<never>((_, no) => setTimeout(() => no(new BridgeError('timeout', 'Deezer did not respond in time.')), 12_000));
  // Always fresh, and kept out of the page's own store.
  return checked(await Promise.race([late, client[how]({ [how === 'query' ? 'query' : 'mutation']: doc, variables, fetchPolicy: 'no-cache', errorPolicy: 'all' }).catch((error: Json) => ({ error }))]));
}
export const ask = (text: string, variables: Json = {}) => send('query', text, variables);
export async function change(text: string, variables: Json = {}): Promise<Json> {
  const data = await send('mutate', text, variables);
  if (!Object.values(data).some(Boolean)) throw new BridgeError('failed', 'Deezer refused this.');
  return data;
}

/** The older interface. Only for what the newer one does not tell. */
export async function old(method: string, data: Json): Promise<Json> {
  caller ??= (parts((s) => s.includes('gw-light') && s.includes('getRequest(')).find((v) => typeof v?.callAsync === 'function' && typeof v.getRequest === 'function') as Caller) ?? null;
  if (!caller) throw CHANGED;
  return caller.callAsync({ method, data }).catch(() => { throw new BridgeError('failed', 'Deezer refused this.'); });
}
