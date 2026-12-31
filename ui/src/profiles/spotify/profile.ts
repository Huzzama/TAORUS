import type { Profile } from '../../lib/profile.svelte';
import { MEDIA } from './media';

export default {
  id: 'spotify-default', name: 'Spotify Default', home: 'spotify',
  load: () => import('./Shell.svelte'),
  motion: { stiffness: 250, damping: 28 }, settings: 'column', media: MEDIA,
  preview: ['#121212', '#000000', '#323232', '#ffffff', '#3fd46f'], colours: 'theme',
} satisfies Profile;
