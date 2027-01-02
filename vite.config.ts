import { readFileSync } from 'node:fs';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'ui',
  plugins: [svelte()],
  define: { __VERSION__: JSON.stringify(readFileSync(new URL('./VERSION', import.meta.url), 'utf8').trim()) },
  clearScreen: false,
  server: { port: 5173, strictPort: true },
  build: {
    // Small typefaces must stay files. Packed into the styles they are refused by the app's own security rule, and then
    // every word with a letter or a space from such a file waits for ever.
    assetsInlineLimit: (file: string) => (/\.woff2?$/.test(file) ? false : undefined), outDir: 'dist', emptyOutDir: true, target: 'es2022' },
  // The colour library leaves out the endings of its files, which only a bundler forgives.
  test: { root: '.', server: { deps: { inline: ['@material/material-color-utilities'] } }, include: ['bridge/test/**/*.test.ts', 'ui/test/**/*.test.ts'] },
} as never);
