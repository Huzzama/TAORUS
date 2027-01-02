<script lang="ts">
  import type { Item } from '../../../../shared';
  import { detail, kindName } from '../../lib/format';
  import { parts } from '../../lib/title';
  import Panel from './Panel.svelte';
  // The first view: a row of slanted panels, each printed in two colours of its own cover. The one that is pointed at
  // takes room from the others and shows its picture as it is.
  let { items, tall, wide }: { items: Item[]; tall: number; wide: number } = $props();
  const many = $derived(wide < 620 ? 3 : wide < 900 ? 4 : items.length), shown = $derived(items.slice(0, many));
  let at = $state(0), timer = 0;
  // Crossing the row quickly opens nothing.
  const aim = (n: number) => { clearTimeout(timer); timer = window.setTimeout(() => (at = n), 90); };
  $effect(() => () => clearTimeout(timer));
  const high = $derived(Math.round(Math.max(330, Math.min(wide * 0.5, tall * 0.62)))), under = (i: Item) => i.subtitle || detail(i) || kindName(i);
</script>

<ul class="front" style:height="{high}px" style:--high="{high}px" onpointerleave={() => clearTimeout(timer)}>
  {#each shown as i, n (i.id)}<Panel item={i} title={parts(i.title).main} under={under(i)} open={n === at} aim={() => aim(n)} focus={() => (at = n)} {high} room={Math.max(140, Math.min(high * 0.72, ((wide - 24 - high * 0.14 - many * 10) * 4.3 * 0.92) / (3.3 + shown.length) - 140))} />{/each}
</ul>

<style>.front { --k: calc(var(--high) * 0.07); display: flex; gap: 10px; margin: 12px 0 8px; padding: 0 calc(12px + var(--k)); overflow: clip; }</style>
