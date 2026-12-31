<script lang="ts">
  import { untrack } from 'svelte';
  import type { ThemeChoice } from '../../../shared';
  import { app } from '../lib/app.svelte';
  import { advice, custom, paletteOf, THEMES, type Colours } from '../lib/theme';
  import type { Profile } from '../lib/profile.svelte';
  // The colour themes of one interface, as small drawings of a page. Plain boxes only: no pictures, no second interface.
  let { profile }: { profile: Profile } = $props();

  const name = $derived(profile.name), choice = $derived(app.settings.themes[profile.id]);
  const chosen = $derived(choice?.id ?? 'own');
  let mine = $state<Colours>(untrack(() => custom(app.settings.themes[profile.id]))), later: ReturnType<typeof setTimeout> | undefined;
  $effect(() => { mine = custom(choice); });
  const hint = $derived(chosen === 'custom' ? advice(mine) : null);

  const keep = (next: Partial<ThemeChoice>) => app.save({ themes: { [profile.id]: { background: choice?.background ?? null, accent: choice?.accent ?? null, id: chosen, ...next } } });
  const pick = (id: string) => { clearTimeout(later); app.trying = null; void keep({ id, ...(id === 'custom' ? mine : {}) }); };
  // While a colour is dragged the interface follows at once, and the last one is saved.
  function mix(part: keyof Colours, value: string) {
    if (!/^#[0-9a-f]{6}$/i.test(value)) return;
    mine = { ...mine, [part]: value.toLowerCase() };
    app.trying = mine;
    clearTimeout(later);
    later = setTimeout(() => { void keep({ id: 'custom', ...mine }).then(() => { app.trying = null; }); }, 350);
  }
</script>

{#snippet drawing(c: Colours | null)}
  {const p = $derived(c && paletteOf(c))}
  {const [page, side, tile, words, accent] = $derived(p ? [p.steps[0], p.steps[2], p.steps[5], p.ink, p.fill] : profile.preview)}
  <span class="drawing" aria-hidden="true" style="--a:{page};--b:{side};--c:{tile};--d:{words};--e:{accent}">
    <i class="side"><u></u><u></u><u></u></i>
    <i class="page"><s></s><i class="covers"><b></b><b></b><b></b></i><i class="lines"></i></i>
    <i class="foot"><u></u><em></em><u></u></i>
  </span>
{/snippet}

<h3>Color theme for {name}</h3>
<div class="themes" role="radiogroup" aria-label="Color theme for {name}">
  <label><input type="radio" name="theme" class="visually-hidden" checked={chosen === 'own'} onchange={() => pick('own')} />{@render drawing(null)}<span>Original</span></label>
  {#each THEMES as t (t.id)}
    <label><input type="radio" name="theme" class="visually-hidden" checked={chosen === t.id} onchange={() => pick(t.id)} />{@render drawing(t.colours)}<span>{t.name}</span></label>
  {/each}
  <label><input type="radio" name="theme" class="visually-hidden" checked={chosen === 'custom'} onchange={() => pick('custom')} />{@render drawing(mine)}<span>Custom</span></label>
</div>
{#if chosen === 'custom'}
  <div class="mix">
    {#each [['background', 'Background'], ['accent', 'Accent']] as const as [part, label]}
      <div><span id="mix-{part}">{label}</span>
        <input type="color" value={mine[part]} aria-labelledby="mix-{part}" oninput={(e) => mix(part, e.currentTarget.value)} />
        <input type="text" value={mine[part]} aria-label="{label} as a code" maxlength="7" spellcheck="false" autocomplete="off" oninput={(e) => mix(part, e.currentTarget.value.trim())} /></div>
    {/each}
  </div>
  {#if hint}<p role="status">{hint}</p>{/if}
{/if}
<p>Every interface keeps its own theme. Layout, type and movement stay the same.</p>

<style>
  h3 { font-size: 16px; font-weight: 650; margin: 4px 0 14px; }
  p { margin: 12px 0 0; font-size: 14px; line-height: 1.5; color: var(--soft, var(--t-soft, #aeaba6)); }
  .themes { display: grid; grid-template-columns: repeat(auto-fill, minmax(124px, 1fr)); gap: 16px 14px; }
  label { display: grid; gap: 8px; cursor: pointer; font-size: 14px; text-align: center; min-width: 0; }
  .drawing { display: grid; grid-template: minmax(0, 1fr) 13px / 26px minmax(0, 1fr); aspect-ratio: 1.55; border-radius: 9px; overflow: hidden; background: var(--a); box-shadow: 0 0 0 1px color-mix(in srgb, currentColor 22%, transparent); transition: box-shadow 140ms; }
  label:hover .drawing { box-shadow: 0 0 0 2px color-mix(in srgb, currentColor 45%, transparent); }
  :checked + .drawing { box-shadow: 0 0 0 2px var(--pick, currentColor), 0 0 0 5px color-mix(in srgb, var(--pick, currentColor) 28%, transparent); }
  :checked ~ span:last-child { font-weight: 700; }
  :focus-visible + .drawing { outline: 2px solid var(--focus, currentColor); outline-offset: 6px; }
  i, b, u, s, em { display: block; text-decoration: none; }
  .side { background: var(--b); padding: 8px 5px; }
  .side u { height: 3px; margin-bottom: 5px; border-radius: 2px; background: var(--d); opacity: 0.5; } .side u:first-child { background: var(--e); opacity: 1; }
  .page { padding: 8px 8px 0; min-width: 0; }
  .page s { width: 46%; height: 5px; border-radius: 2px; background: var(--d); }
  .covers { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin: 7px 0 6px; } .covers b { aspect-ratio: 1; border-radius: 3px; background: var(--c); } .covers b:first-child { background: color-mix(in srgb, var(--e) 55%, var(--c)); }
  .lines { height: 3px; border-radius: 2px; background: var(--d); opacity: 0.35; }
  .foot { grid-column: 1 / -1; display: flex; align-items: center; justify-content: center; gap: 6px; background: var(--b); } .foot u { width: 24px; height: 2px; border-radius: 2px; background: var(--d); opacity: 0.45; } .foot em { width: 7px; height: 7px; border-radius: 50%; background: var(--e); }
  .mix { display: flex; flex-wrap: wrap; gap: 14px 28px; margin-top: 20px; }
  .mix div { display: flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 600; }
  input[type='color'] { width: 44px; height: 34px; padding: 0; border: 0; border-radius: 8px; background: none; cursor: pointer; }
  input[type='color']::-webkit-color-swatch-wrapper { padding: 0; } input[type='color']::-webkit-color-swatch { border: 1px solid color-mix(in srgb, currentColor 30%, transparent); border-radius: 8px; }
  input[type='text'] { width: 92px; padding: 7px 10px; border: 0; border-radius: 8px; background: var(--control, var(--t4, #2a2928)); font: 550 14px ui-monospace, monospace; user-select: text; }
</style>
