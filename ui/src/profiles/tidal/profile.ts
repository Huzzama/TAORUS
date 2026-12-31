import type { Profile } from '../../lib/profile.svelte';
import { MEDIA } from './media';

export default {
  id: 'tidal-default', name: 'TIDAL Default', home: 'tidal',
  load: () => import('./Shell.svelte'),
  motion: { stiffness: 190, damping: 25 }, settings: 'tabs', media: MEDIA,
  preview: ['#050505', '#121211', '#333331', '#f5f4f0', '#f5f4f0'], colours: 'theme', backdrops: true,
} satisfies Profile;
