<script lang="ts">
  import { mine } from '../lib/profile.svelte';
  // What the shown profile lets its listener choose, drawn from its list. It knows nothing about any one profile.
  let { compact = false }: { compact?: boolean } = $props();
  const list = $derived(mine.profile?.options ?? []);
</script>

<div class={['options', { compact }]}>
  {#each list as o (o.id)}
    {const v = $derived(mine.values[o.id])}
    <div class={['option', `of-${o.kind}`]} role="group" aria-label={o.label}>
      <span class="words"><span class="name">{o.label}</span>{#if o.detail && !compact}<span class="detail">{o.detail}</span>{/if}</span>
      {#if o.kind === 'choice'}<span class="few">{#each o.from as [value, label] (value)}<button aria-pressed={v === value} onclick={() => mine.set(o.id, value)}>{label}</button>{/each}</span>
      {:else if o.kind === 'switch'}<button class="switch" role="switch" aria-checked={v === true} aria-label={o.label} onclick={() => mine.set(o.id, v !== true)}><i></i></button>
      {:else if o.kind === 'range'}<input type="range" min={o.min} max={o.max} step={o.step} value={Number(v)} aria-label={o.label} onchange={(e) => mine.set(o.id, e.currentTarget.valueAsNumber)} />
      {:else}<span class="dots">
        {#each o.from ?? [] as c (c)}<button class="dot" style:--c={c} aria-label="Colour {c}" aria-pressed={v === c} onclick={() => mine.set(o.id, c)}></button>{/each}
        <label class={['dot', 'own', { on: !(o.from ?? []).includes(String(v)) }]} style:--c={String(v)} title="Any other colour"><input type="color" value={String(v)} aria-label="Any other colour" onchange={(e) => mine.set(o.id, e.currentTarget.value)} /></label>
      </span>{/if}
    </div>
  {/each}
</div>

<style>
  .options { display: grid; gap: 4px; } .option { display: flex; align-items: center; justify-content: space-between; gap: 10px 24px; min-height: 56px; padding: 8px 0; flex-wrap: wrap; }
  .words { display: grid; flex: 1 1 180px; min-width: 0; } .name { font-weight: 620; } .detail { font-size: 0.9em; color: var(--opt-soft, currentColor); }
  .few { display: flex; gap: 3px; } .few button { padding: 10px 16px; background: var(--opt-rest, #8883); border-radius: 8px; font-weight: 600; transition: border-radius 300ms, background-color 200ms; } .few button:first-child { border-start-start-radius: 20px; border-end-start-radius: 20px; } .few button:last-child { border-start-end-radius: 20px; border-end-end-radius: 20px; } .few [aria-pressed='true'] { background: var(--opt-on, #333); color: var(--opt-on-ink, #fff); border-radius: 20px !important; }
  .switch { position: relative; width: 52px; height: 32px; border-radius: 99px; background: var(--opt-rest, #8883); box-shadow: inset 0 0 0 2px var(--opt-line, #888); transition: background-color 200ms; } .switch i { position: absolute; left: 8px; top: 8px; width: 16px; height: 16px; border-radius: 50%; background: var(--opt-line, #888); transition: transform 300ms var(--opt-ease, ease), background-color 200ms; }
  .switch[aria-checked='true'] { background: var(--opt-on, #333); box-shadow: none; } .switch[aria-checked='true'] i { transform: translateX(20px) scale(1.5); background: var(--opt-on-ink, #fff); }
  .dots { display: flex; flex-wrap: wrap; gap: 8px; } .dot { position: relative; width: 40px; height: 40px; border-radius: 50%; background: var(--c); transition: border-radius 300ms var(--opt-ease, ease), scale 300ms var(--opt-ease, ease); } .dot:hover { scale: 1.08; } .dot[aria-pressed='true'], .dot.on { border-radius: 12px; box-shadow: 0 0 0 3px var(--opt-ground, #fff), 0 0 0 6px var(--c); }
  .own:not(.on) { background: conic-gradient(#ff3b5c, #ffc400, #35c759, #1fb6ff, #a24bff, #ff3b5c); } .own { cursor: pointer; } .own input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  button:focus-visible, .own:focus-within { outline: 3px solid currentColor; outline-offset: 2px; } .compact :is(.of-colour, .of-choice) .words { flex-basis: 100%; }
</style>
