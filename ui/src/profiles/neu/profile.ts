import type { Profile } from '../../lib/profile.svelte';
import { MEDIA } from './media';

export default {
  id: 'neumorphism', name: 'Neumorphism', home: null,
  load: () => import('./Shell.svelte'),
  motion: { stiffness: 210, damping: 26 }, settings: 'relief', soft: true, full: true, media: MEDIA,
  preview: ['#e4e7ee', '#f3f5f9', '#cdd3df', '#222a37', '#ff7a1a'], colours: 'own',
} satisfies Profile;
