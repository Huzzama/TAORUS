// What each playback control is called, when it can be used and what it does. How it looks and
// where it stands is each profile's own matter. Spread one on a button or a slider:
//   <button {...c.next()}><Icon name="next" /></button>
//   <Slider {...c.position()} />
// They are functions, so a profile asks for them where it draws them and Svelte follows the values.
import type { Feature, Playback } from '../../../shared';
import { clock } from './format';

/** The part of the app's state that the controls need. */
export interface Deck {
  playback: Playback; current: unknown; playing: boolean; position: number; held: number | null;
  offers(feature: Feature): boolean;
  toggle(): void; next(): void; previous(): void; shuffle(): void; repeat(): void; mute(): void;
  seek(seconds: number): void; setVolume(volume: number): void;
}

export function controls(a: Deck) {
  const idle = () => !a.current;
  return {
    /** Nothing has been chosen yet. */
    idle,
    play: () => ({ 'aria-label': a.playing ? 'Pause' : 'Play', disabled: idle(), onclick: () => a.toggle() }),
    next: () => ({ 'aria-label': 'Next', disabled: idle(), onclick: () => a.next() }),
    previous: () => ({ 'aria-label': 'Previous', disabled: idle(), onclick: () => a.previous() }),
    /** Only where the service has it: `null` means there is no such button. */
    shuffle: () => (a.offers('shuffle') ? { 'aria-label': 'Shuffle', 'aria-pressed': !!a.playback.shuffle, disabled: idle(), onclick: () => a.shuffle() } : null),
    repeat: () => {
      const mode = a.playback.repeat ?? 'off';
      return a.offers('repeat') ? { 'aria-label': `Repeat: ${mode}`, 'aria-pressed': mode !== 'off', disabled: idle(), onclick: () => a.repeat() } : null;
    },
    mute: () => ({ 'aria-label': a.playback.volume > 0 ? 'Mute' : 'Unmute', onclick: () => a.mute() }),
    /** An advertisement belongs to the service, so nobody moves within it. */
    position: () => ({ label: 'Position', value: a.position, max: a.playback.duration || 1, text: `${clock(a.position)} of ${clock(a.playback.duration)}`, disabled: idle() || a.playback.advert || !a.offers('seek'), onhold: (v: number | null) => { a.held = v; }, tip: clock, onchange: (v: number) => a.seek(v) }),
    volume: () => ({ label: 'Volume', value: a.playback.volume, max: 1, live: true, text: `${Math.round(a.playback.volume * 100)}%`, onchange: (v: number) => a.setVolume(v) }),
    playIcon: () => (a.playing ? 'pause' : 'play') as 'pause' | 'play',
    repeatIcon: () => (a.playback.repeat === 'one' ? 'repeatOne' : 'repeat') as 'repeatOne' | 'repeat',
    muteIcon: () => (a.playback.volume > 0 ? 'volume' : 'mute') as 'volume' | 'mute',
  };
}
