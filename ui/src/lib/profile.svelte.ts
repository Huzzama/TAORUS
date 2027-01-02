// The profile that is shown, and what the listener chose for it.
// `App.svelte` says which one it is. A profile only reads `mine` and changes it.
import type { Component } from 'svelte';
import type { OptionValue, ProviderId } from '../../../shared';
import type { MediaStyle } from '../media/objects/common';
import { app } from './app.svelte';
import { changing, resetting, valuesOf, type Optioned, type Values } from './options';
import type { Motion } from './stage';

/** Everything the application has to know about an interface before it is loaded. */
export interface Profile extends Optioned {
  id: string;
  name: string;
  /** Chosen automatically for this service. Any profile works with any service. */
  home: ProviderId | null;
  /** The interface itself. It is only loaded when somebody chooses it. */
  load: () => Promise<{ default: Component }>;
  motion: Motion;
  /** How the shared settings are laid out. */
  settings: 'tabs' | 'rail' | 'panel' | 'column' | 'glass' | 'relief' | 'material';
  /** How records, discs and cassettes look here. */
  media: MediaStyle;
  /** For its small picture: page, side bar, tile, words, accent. */
  preview: [string, string, string, string, string];
  /** Settings and the full screen come and go softly here. Without it they appear at once. */
  soft?: boolean;
  /** It draws its own full screen, whenever `app.fullscreen` is set. Without it the shared one is shown. */
  full?: boolean;
  /** `theme`: wears the shared colour themes. `own`: has its own colours. */
  colours: 'theme' | 'own';
  /** It uses the choice between a blurred cover and one colour behind the player. */
  backdrops?: boolean;
}

class Mine {
  profile = $state.raw<Profile | null>(null);
  #stored = $derived(this.profile ? app.settings.profiles?.[this.profile.id] : undefined);
  /** Every option of this profile with its value now. */
  values: Values = $derived(this.profile ? valuesOf(this.profile, this.#stored) : {});
  /** Sets that the listener gave a name. */
  sets = $derived(this.#stored?.saved ?? []);

  #save(change: object) { return this.profile ? app.save({ profiles: { [this.profile.id]: change } }) : Promise.resolve(); }
  set(id: string, value: OptionValue) { return this.profile ? this.#save(changing(this.profile, this.#stored, { [id]: value })) : Promise.resolve(); }
  reset() { return this.profile ? this.#save(resetting(this.profile, this.#stored)) : Promise.resolve(); }
  /** Keeps what is chosen now under a name. The same name is replaced. */
  keep(name: string) {
    const n = name.trim().slice(0, 60);
    return n && this.profile ? this.#save({ version: this.profile.version ?? 1, saved: [...this.sets.filter((s) => s.name !== n), { name: n, values: this.values }].slice(-20) }) : Promise.resolve();
  }
  use(name: string) {
    const s = this.sets.find((x) => x.name === name);
    return s && this.profile ? this.#save(changing(this.profile, this.#stored, { ...Object.fromEntries((this.profile.options ?? []).map((o) => [o.id, o.value])), ...(s.values as Values) })) : Promise.resolve();
  }
  drop(name: string) { return this.#save({ saved: this.sets.filter((s) => s.name !== name) }); }
}
export const mine = new Mine();
