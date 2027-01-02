<script lang="ts">
  import { look, type Tint } from './look.svelte';
  // A field of liquid in the colours of a record. It is poured once and then stands.
  let { tint, seed }: { tint: Tint; seed: number } = $props();
  let el = $state<HTMLCanvasElement>();
  $effect(() => {
    const g = look.glass, c = el;
    if (!g || !c) return;
    c.width = 720; c.height = 450;
    c.getContext('2d')!.putImageData(g.pour(tint.liquid, seed, 720, 450), 0, 0);
    look.soil(300);
  });
</script>

<canvas bind:this={el} data-lens="canvas" aria-hidden="true" style:background="linear-gradient(135deg, {tint.liquid[0]}, {tint.liquid[1]} 55%, {tint.liquid[2]})"></canvas>

<style>canvas { position: absolute; inset: 0; width: 100%; height: 100%; }</style>
