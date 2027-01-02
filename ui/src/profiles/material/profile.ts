import type { Profile } from '../../lib/profile.svelte';
import { MEDIA } from './media';

export default {
  id: 'material', name: 'Material 3 with a twist', home: null,
  load: () => import('./Shell.svelte'),
  motion: { stiffness: 200, damping: 23 }, settings: 'material', soft: true, full: true, media: MEDIA,
  preview: ['#fff0f0', '#ffd9dc', '#e5124f', '#2b0b12', '#00c2a8'], colours: 'own',
  options: [
    { id: 'mode', kind: 'choice', label: 'Light or dark', value: 'system', from: [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']] },
    { id: 'accent', kind: 'colour', label: 'Accent', detail: 'Every colour of the frame is made from this one.', value: '#e5124f', from: ['#e5124f', '#a98bff', '#ff8a1f', '#1f49ff', '#9fc400', '#00a58e', '#ff5fb0', '#77747a'] },
    { id: 'follow', kind: 'switch', label: 'Follow the music', detail: 'The frame takes the colours of each song. When off, only the player does.', value: false },
  ],
} satisfies Profile;
