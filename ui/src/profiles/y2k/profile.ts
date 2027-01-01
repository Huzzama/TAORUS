import type { Profile } from '../../lib/profile.svelte';
import { MEDIA } from './media';

export default {
  id: 'y2k-chrome', name: 'Y2K Chrome (prototype)', home: null,
  load: () => import('./Shell.svelte'),
  motion: { stiffness: 190, damping: 25 }, settings: 'tabs', soft: true, full: true, media: MEDIA,
  preview: ['#1300cc', '#08080c', '#dfff3a', '#ffffff', '#dfff3a'], colours: 'own',
} satisfies Profile;
