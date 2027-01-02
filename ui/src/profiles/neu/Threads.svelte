<script lang="ts">
  import Ground from './Ground.svelte';
  import type { Hole } from './relief';
  // The threads of a whole page. They are made in pieces as high as the window, and only where somebody looks.
  // Each piece is a little larger than what is seen of it, so the light goes on over the seam.
  let { tall, total, cell, seed, holes, glow }: { tall: number; total: number; cell: number; seed: number; holes: Hole[]; glow: string } = $props();
  const MORE = 90, count = $derived(Math.max(1, Math.ceil(total / tall)));
  let near = $state.raw<ReadonlySet<number>>(new Set([0]));
  const watch = (n: number) => (el: HTMLElement) => { const o = new IntersectionObserver(([e]) => { const next = new Set(near); if (e.isIntersecting) next.add(n); else next.delete(n); near = next; }, { root: el.closest('[data-page]'), rootMargin: '60% 0px' }); o.observe(el); return () => o.disconnect(); };
</script>

<div class="all" aria-hidden="true">{#each { length: count } as _, n (n)}<div class="piece" style:top="{n * tall}px" style:height="{Math.min(tall, total - n * tall)}px" {@attach watch(n)}>{#if near.has(n)}<div style:inset="{-MORE}px 0 auto" style:height="{tall + MORE * 2}px"><Ground shape={() => ({ kind: 'bone', cell, seed, holes, at: n * tall - MORE })} {glow} lit={0.3} /></div>{/if}</div>{/each}</div>

<style>.all { position: absolute; inset: 0; overflow: hidden; pointer-events: none; } .piece { position: absolute; left: 0; right: 0; overflow: hidden; } .piece > div { position: absolute; }</style>
