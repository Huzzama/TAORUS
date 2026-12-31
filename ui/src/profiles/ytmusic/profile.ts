import type { Profile } from '../../lib/profile.svelte';
import { MEDIA } from './media';

export default {
  id: 'ytmusic-default', name: 'YouTube Music Default', home: 'youtube-music',
  load: () => import('./Shell.svelte'),
  motion: { stiffness: 260, damping: 27 }, settings: 'rail', media: MEDIA,
  preview: ['#0a0909', '#1f1d1d', '#383434', '#f4f1ef', '#ff7a59'], colours: 'theme',
} satisfies Profile;
