import type { Profile } from '../../lib/profile.svelte';
import { MEDIA } from './media';

export default {
  id: 'liquid-glass', name: 'Liquid Glass', home: null,
  load: () => import('./Shell.svelte'),
  motion: { stiffness: 190, damping: 22 }, settings: 'glass', soft: true, full: true, media: MEDIA,
  preview: ['#eeedeb', '#dfe3ec', '#a9b3c4', '#0b0b0d', '#5b6cff'], colours: 'own',
} satisfies Profile;
