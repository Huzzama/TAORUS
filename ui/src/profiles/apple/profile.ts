import type { Profile } from '../../lib/profile.svelte';
import { MEDIA } from './media';

export default {
  id: 'apple-default', name: 'Apple Music Default', home: 'apple-music',
  load: () => import('./Shell.svelte'),
  motion: { stiffness: 210, damping: 28 }, settings: 'glass', media: MEDIA,
  preview: ['#1f1f1f', '#2f2f2f', '#4b4b4b', '#ffffff', '#7cc3ee'], colours: 'theme',
} satisfies Profile;
