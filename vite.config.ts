import { readFileSync } from 'node:fs';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'ui',
  plugins: [svelte()],
  define: { __VERSION__: JSON.stringify(readFileSync(new URL('./VERSION', import.meta.url), 'utf8').trim()) },
  clearScreen: false,
  server: { port: 5173, strictPort: true },
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022' },
  test: { root: '.', include: ['bridge/test/**/*.test.ts', 'ui/test/**/*.test.ts'] },
} as never);
