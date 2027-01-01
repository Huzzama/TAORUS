<script lang="ts">
  // The drawn globe and the crosses of old posters. Only a pattern: it shows no place.
  const R = 400, W = [0, 0.26, 0.52, 0.76, 1], H = [-0.86, -0.62, -0.32, 0, 0.32, 0.62, 0.86];
</script>

<div aria-hidden="true"><svg viewBox="-470 -470 940 940">
  <g transform="rotate(-9)">{#each W as w}<ellipse rx={R * w} ry={R} />{/each}{#each H as h}<ellipse cy={R * h} rx={R * Math.sqrt(1 - h * h)} ry={R * 0.07 * Math.sqrt(1 - h * h)} />{/each}</g>
  {#each [[-440, -300], [440, 300], [-440, 120], [300, -420]] as [x, y]}<path d="M{x - 13} {y}h26M{x} {y - 13}v26" stroke-width="2.4" />{/each}
</svg></div>

<style>
  div { position: absolute; z-index: -1; left: -4cqw; top: 2cqh; width: min(58cqw, 100cqh); pointer-events: none; }
  svg { display: block; width: 100%; fill: none; stroke: currentColor; stroke-width: 1.5; opacity: 0.3; animation: drawn 900ms; } @keyframes drawn { from { opacity: 0; } }
  div::before { content: ''; position: absolute; inset: 6%; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in srgb, #fff 15%, transparent), transparent); }
</style>
