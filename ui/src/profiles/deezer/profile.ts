import type { Profile } from '../../lib/profile.svelte';
import { MEDIA } from './media';

export default {
  id: 'deezer-default', name: 'Deezer Default', home: 'deezer',
  load: () => import('./Shell.svelte'),
  motion: { stiffness: 230, damping: 27 }, settings: 'panel', media: MEDIA,
  preview: ['#ffffff', '#f4f2f7', '#d5d0dc', '#121015', '#963ff6'], colours: 'theme',
} satisfies Profile;
