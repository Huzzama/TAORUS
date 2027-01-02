import type { Profile } from '../../lib/profile.svelte';
import { MEDIA } from './media';

export default {
  id: 'experimental', name: 'Experimental', home: null,
  load: () => import('./Shell.svelte'),
  motion: { stiffness: 320, damping: 36 }, settings: 'tabs', soft: true, full: true, media: MEDIA,
  preview: ['#bfff33', '#09090a', '#f75026', '#2e1246', '#f75026'], colours: 'own',
  options: [{ id: 'wall', kind: 'choice', label: 'Library', value: 'signs', from: [['signs', 'Signs'], ['covers', 'Covers'], ['list', 'List']] }],
} satisfies Profile;
