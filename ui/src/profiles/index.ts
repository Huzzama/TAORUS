// The list of visual profiles. A profile is a complete interface: its own
// layout, navigation, type, materials and motion. All of them share the state
// and actions in `lib/app.svelte.ts`, and none of them know about providers'
// websites. To add one, make a folder with a `profile.ts` and list it here.
// How it all works: docs/PROFILE_ARCHITECTURE.md.
import type { ProviderId } from '../../../shared';
import type { Profile } from '../lib/profile.svelte';
import apple from './apple/profile';
import deezer from './deezer/profile';
import editorial from './editorial/profile';
import experimental from './experimental/profile';
import glass from './glass/profile';
import material from './material/profile';
import neumorphism from './neu/profile';
import spotify from './spotify/profile';
import tidal from './tidal/profile';
import y2k from './y2k/profile';
import ytmusic from './ytmusic/profile';

export const PROFILES: Profile[] = [tidal, ytmusic, deezer, spotify, apple, editorial, y2k, experimental, glass, neumorphism, material];

/** The one that is chosen, or the one that belongs to the service. `failed`: do not show these on our own account. */
export const profileFor = (setting: string, provider: ProviderId, failed: ReadonlySet<string> = new Set()): Profile | null => {
  const well = PROFILES.filter((p) => p.home && !failed.has(p.id));
  return PROFILES.find((p) => p.id === setting) ?? well.find((p) => p.home === provider) ?? well[0] ?? null;
};
