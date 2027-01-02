// The options of a profile, as plain data. A profile lists what can be chosen, and
// everything here works for any list. What is stored is only what differs from the
// profile's own value, so a better default reaches everybody who never changed it.
import type { OptionValue, ProfileOptions } from '../../../shared';

interface Base<K extends string, V> { id: string; kind: K; label: string; detail?: string; /** The profile's own choice. */ value: V }
export type ProfileOption =
  | (Base<'colour', string> & { /** Some to choose from. Any other is fine too. */ from?: string[] })
  | Base<'switch', boolean>
  | (Base<'choice', string> & { from: [value: string, label: string][] })
  | (Base<'range', number> & { min: number; max: number; step: number });
export type Values = Record<string, OptionValue>;
export interface Optioned {
  /** Goes up when an option changes its meaning. */
  version?: number;
  options?: ProfileOption[];
  /** Turns values that were stored for an older version into ones for this version. */
  upgrade?: (values: Values, from: number) => Values;
}

/** The value if the option can have it, or null. */
export function fits(o: ProfileOption, v: OptionValue | undefined): OptionValue | null {
  if (o.kind === 'colour') return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null;
  if (o.kind === 'switch') return typeof v === 'boolean' ? v : null;
  if (o.kind === 'choice') return typeof v === 'string' && o.from.some(([x]) => x === v) ? v : null;
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(o.max, Math.max(o.min, v)) : null;
}

const current = (p: Optioned, stored: Values, from: number) => (from < (p.version ?? 1) && p.upgrade ? p.upgrade({ ...stored }, from) : stored);
/** What a profile sees: every option with a value that it can have. */
export function valuesOf(p: Optioned, stored: ProfileOptions | undefined): Values {
  const mine = current(p, (stored?.now ?? {}) as Values, stored?.version || 1);
  return Object.fromEntries((p.options ?? []).map((o) => [o.id, fits(o, mine[o.id]) ?? o.value]));
}

/** A change to send: these values, and `null` for each that is the profile's own again. */
type Change = { version: number; now: Record<string, OptionValue | null>; saved?: { name: string; values: Values }[] };
export function changing(p: Optioned, stored: ProfileOptions | undefined, to: Values): Change {
  const version = p.version ?? 1, before = (stored?.now ?? {}) as Values, now: Change['now'] = {};
  // Stored for an older version: all of it is written again, once.
  const base = stored && (stored.version || 1) < version ? { ...valuesOf(p, stored), ...to } : to;
  if (base !== to) for (const k of Object.keys(before)) now[k] = null;
  for (const o of p.options ?? []) {
    if (!(o.id in base)) continue;
    const v = fits(o, base[o.id]);
    if (v !== null) now[o.id] = v === o.value ? null : v;
  }
  return { version, now };
}
/** Everything as the profile was drawn. What another version stored under other names stays. */
export const resetting = (p: Optioned, stored: ProfileOptions | undefined): Change => changing(p, stored, Object.fromEntries((p.options ?? []).map((o) => [o.id, o.value])));

/** The same as style names: `paper` is `--opt-paper`. */
export const styleOf = (values: Values): Record<string, string> => Object.fromEntries(Object.entries(values).map(([k, v]) => [`--opt-${k}`, typeof v === 'boolean' ? (v ? '1' : '0') : String(v)]));
