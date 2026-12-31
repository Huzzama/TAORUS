import { expect, it } from 'vitest';
import type { ProfileOptions } from '../../shared';
import { merged } from '../src/lib/backend';
import { changing, resetting, styleOf, valuesOf, type Optioned } from '../src/lib/options';
import { PROFILES, profileFor } from '../src/profiles';

const P: Optioned = { options: [
  { id: 'paper', kind: 'colour', label: 'Paper', value: '#ffffff' },
  { id: 'grain', kind: 'switch', label: 'Grain', value: true },
  { id: 'cover', kind: 'choice', label: 'Cover', value: 'large', from: [['large', 'Large'], ['small', 'Small']] },
  { id: 'space', kind: 'range', label: 'Space', value: 2, min: 1, max: 4, step: 1 },
] };
const stored = (now: object, version = 1) => ({ version, now, saved: [] }) as unknown as ProfileOptions;

it('gives every option a value it can have', () => {
  expect(valuesOf(P, undefined)).toEqual({ paper: '#ffffff', grain: true, cover: 'large', space: 2 });
  expect(valuesOf(P, stored({ paper: 'red', grain: 'yes', cover: 'huge', space: 99, gone: 1 }))).toEqual({ paper: '#ffffff', grain: true, cover: 'large', space: 4 });
});
it('stores only what differs from the profile', () => {
  expect(changing(P, undefined, { paper: '#FF0000', space: 2, unknown: 1 })).toEqual({ version: 1, now: { paper: '#ff0000', space: null } });
  expect(resetting(P, stored({ cover: 'small' })).now).toEqual({ paper: null, grain: null, cover: null, space: null });
});
it('brings the options of an older version along', () => {
  const next: Optioned = { ...P, version: 2, upgrade: ({ big, ...rest }) => ({ ...rest, cover: big ? 'large' : 'small' }) };
  const old = stored({ big: false, space: 3 });
  expect(valuesOf(next, old)).toMatchObject({ cover: 'small', space: 3 });
  expect(changing(next, old, { grain: false })).toEqual({ version: 2, now: { big: null, paper: null, grain: false, cover: 'small', space: 3 } });
});
it('hands the values to the style sheet', () => expect(styleOf({ paper: '#000000', grain: false, space: 3 })).toEqual({ '--opt-paper': '#000000', '--opt-grain': '0', '--opt-space': '3' }));

it('puts a change into the settings without touching the rest', () => {
  const now = { profile: 'a', media: { colour: '#111111', scans: true }, profiles: { a: { now: { x: 1, y: 2 } }, b: { now: {} } } };
  expect(merged(now, { media: { scans: false }, profiles: { a: { now: { x: null } } } } as never)).toEqual({ profile: 'a', media: { colour: '#111111', scans: false }, profiles: { a: { now: { y: 2 } }, b: { now: {} } } });
  expect(merged(now, { media: { colour: null } } as never)).toMatchObject({ media: { colour: null } });
  expect(now.media.scans).toBe(true);
});

it('finds the chosen interface, and another one when it cannot be shown', () => {
  expect(profileFor('auto', 'spotify')?.id).toBe('spotify-default');
  expect(profileFor('deezer-default', 'spotify')?.id).toBe('deezer-default');
  expect(profileFor('from-a-newer-taorus', 'tidal')?.id).toBe('tidal-default');
  expect(profileFor('auto', 'tidal', new Set(['tidal-default']))?.id).not.toBe('tidal-default');
  expect(profileFor('auto', 'tidal', new Set(PROFILES.map((p) => p.id)))).toBeNull();
  expect(new Set(PROFILES.map((p) => p.id)).size).toBe(PROFILES.length);
});
