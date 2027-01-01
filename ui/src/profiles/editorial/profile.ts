import type { Profile } from '../../lib/profile.svelte';
import { MEDIA } from './media';

export default {
  id: 'editorial', name: 'Editorial', home: null,
  load: () => import('./Shell.svelte'),
  motion: { stiffness: 170, damping: 27 }, settings: 'tabs', soft: true, full: true, media: MEDIA,
  preview: ['#ecebe7', '#141312', '#b02e1e', '#141312', '#e2331b'], colours: 'own',
} satisfies Profile;
