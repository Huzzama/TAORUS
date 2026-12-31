<script lang="ts">
  // What records are made of: one plain colour, or any of the ten finishes that the listener leaves on.
  import type { MediaSettings, VinylFinish } from '../../../shared';
  import { design } from '../media/design';
  import { coloursFor, dress, EVERY, FINISHES, labelFor, modeOf, pigments, type Mode } from '../media/finishes';
  import { likeness } from '../media/pressing';
  import { shelf } from '../media/shelf.svelte';
  import Icon from './Icon.svelte';
  let { media, set }: { media: MediaSettings; set: (change: Partial<MediaSettings>) => void } = $props();

  const MODES: [Mode, string, string][] = [
    ['custom', 'Custom Color', 'One plain color for every record: the cover’s own, or one that you pick.'],
    ['album', 'Album Color', 'TAORUS chooses one of the finishes below, in the colors of the cover.'],
    ['black', 'Black', 'Plain black vinyl.'],
  ];
  const mode = $derived(modeOf(media)), on = $derived(media.finishes), entry = $derived(shelf.entry);
  const go = (to: Mode) => set({ custom: to === 'custom', ...(to === 'custom' ? {} : { finish: to === 'black' ? 'black' as const : 'artwork' as const }) });
  const toggle = (f: VinylFinish) => set({ finishes: EVERY.filter((x) => (x === f ? !on.includes(f) : on.includes(x))) });
  const pin = (f: VinylFinish) => set({ always: media.always === f ? null : f });

  /** The album that is on lends its colours and cover. Without one there is a stand-in. */
  const sample = $derived(entry?.design ?? design(4021, ['#d9573f', '#f0c24b', '#2c6e8f', '#f3ede0']));
  const plain = $derived(dress(sample, { ...media, custom: true }, false)!);
  /** What the record on the player is made of right now. */
  const worn = $derived(entry && mode === 'album' ? dress(entry.design, media, !!entry.cover) : null);
  function paint(canvas: HTMLCanvasElement, f: VinylFinish) {
    $effect(() => {
      const d = { finish: f, colours: coloursFor(f, pigments(sample), sample.seed), seed: sample.seed };
      const drawn = likeness(d, entry?.cover ?? stand(sample.colours), labelFor(sample, d).ground);
      canvas.width = canvas.height = drawn.width;
      canvas.getContext('2d')!.drawImage(drawn, 0, 0);
      drawn.width = 1;
    });
  }
  /** A small made-up cover, so that a picture disc has a picture. */
  function stand(c: string[]): HTMLCanvasElement {
    const e = Object.assign(document.createElement('canvas'), { width: 176, height: 176 }), x = e.getContext('2d')!;
    x.fillStyle = c[3]; x.fillRect(0, 0, 176, 176); x.fillStyle = c[0]; x.beginPath(); x.arc(118, 62, 44, 0, 7); x.fill();
    x.fillStyle = c[2]; x.beginPath(); x.moveTo(0, 176); x.lineTo(62, 84); x.lineTo(130, 176); x.fill(); x.fillStyle = c[1]; x.beginPath(); x.moveTo(66, 176); x.lineTo(126, 112); x.lineTo(176, 176); x.fill();
    return e;
  }
</script>

<div class="card">
  {#each MODES as [id, name, detail] (id)}
    <label class="row"><span class="words"><span class="name">{name}</span><span class="detail">{detail}</span></span><input type="radio" name="vinyl" checked={mode === id} onchange={() => go(id)} /></label>
  {/each}
  {#if mode === 'custom'}
    <div class="row"><span class="words"><span class="name">Color of the record</span><span class="detail">{media.colour ? 'The same for every album.' : 'Taken from the cover of each album.'}</span></span>
      <span class="pick">
        <button aria-pressed={!media.colour} onclick={() => set({ colour: null })}>From the cover</button>
        <input type="color" class={{ mine: !!media.colour }} value={plain.colours[0]} aria-label="Pick a color" oninput={(e) => set({ colour: e.currentTarget.value })} />
      </span></div>
  {/if}
</div>

{#if mode === 'album'}
  <h3 id="finishes">Vinyl finishes</h3>
  <p class="sum" aria-live="polite">
    {#if media.always}Every album gets {FINISHES.find((f) => f.id === media.always)!.name}. <button class="link" onclick={() => set({ always: null })}>Choose automatically again</button>
    {:else if !on.length}Every finish is off, so records use Custom Color.
    {:else}{on.length === EVERY.length ? 'All ten' : `${on.length} of ten`} can be chosen for an album.{/if}
    {#if on.length < EVERY.length}<button class="link" onclick={() => set({ finishes: [...EVERY] })}>Turn all on</button>{/if}
  </p>
  <ul class="finishes" aria-labelledby="finishes">
    {#each FINISHES as f (f.id)}
      <li class={{ off: media.always ? media.always !== f.id : !on.includes(f.id) }}>
        <button class="sort" role="switch" aria-checked={on.includes(f.id)} aria-label="{f.name}. {f.about}" onclick={() => toggle(f.id)}>
          <canvas {@attach (c) => paint(c as HTMLCanvasElement, f.id)}></canvas>
          <span class="tick" aria-hidden="true">{#if on.includes(f.id)}<Icon name="check" size={14} />{/if}</span>
          <span class="name">{f.name}</span><span class="about">{f.about}</span>
        </button>
        <span class="foot">
          <button class="always" aria-pressed={media.always === f.id} title={media.always === f.id ? 'Choose automatically again' : `Use ${f.name} for every album`} onclick={() => pin(f.id)}>{media.always === f.id ? 'For every album' : 'Use for every album'}</button>
          {#if worn?.finish === f.id}<span class="now">On this record</span>{/if}
        </span>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .pick { display: flex; gap: 10px; align-items: center; flex: none; }
  .pick button { padding: 8px 14px; border-radius: 8px; background: var(--control, var(--t4, #2a2928)); font-weight: 600; }
  .pick [aria-pressed='true'] { background: var(--chosen, var(--t-ink, #f3f1ec)); color: var(--on-chosen, var(--t0, #111)); }
  input[type='color'] { width: 44px; height: 36px; padding: 0; border: 0; border-radius: 8px; background: none; cursor: pointer; outline-offset: 3px; }
  input[type='color']::-webkit-color-swatch-wrapper { padding: 0; } input[type='color']::-webkit-color-swatch { border: 1px solid #0003; border-radius: 8px; }
  input[type='color'].mine { outline: 2px solid var(--pick, var(--t-ink, #f3f1ec)); }
  input[type='radio'] { accent-color: var(--pick); width: 18px; height: 18px; margin: 0; flex: none; }
  h3 { font-size: 16px; font-weight: 700; margin: 30px 0 4px; }
  .sum { color: var(--soft, var(--t-soft, #aeaba6)); font-size: 14px; line-height: 1.5; margin: 0 0 14px; }
  .link { font-weight: 640; text-decoration: underline; text-underline-offset: 3px; color: var(--t-ink, inherit); margin-left: 6px; }
  .finishes { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)); gap: 12px; }
  li { background: var(--card); border-radius: 14px; display: flex; flex-direction: column; min-width: 0; }
  .sort { position: relative; display: grid; justify-items: start; text-align: left; gap: 2px; padding: 14px 14px 6px; border-radius: 14px; width: 100%; }
  canvas { width: 100%; aspect-ratio: 1; margin-bottom: 10px; border-radius: 50%; transition: opacity 160ms, filter 160ms; }
  .off canvas { opacity: 0.32; filter: grayscale(0.7); }
  .off .name { color: var(--soft, var(--t-soft, #aeaba6)); }
  .sort:hover canvas { rotate: 14deg; } .sort canvas { transition: opacity 160ms, filter 160ms, rotate 420ms cubic-bezier(0.2, 0.8, 0.2, 1); }
  .name { font-weight: 660; } .about { color: var(--soft, var(--t-soft, #aeaba6)); font-size: 12.5px; line-height: 1.35; min-height: 2.7em; }
  .tick { position: absolute; top: 10px; right: 10px; width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; background: var(--control, var(--t4, #2a2928)); box-shadow: inset 0 0 0 1.5px var(--soft, #8a8782); }
  [aria-checked='true'] .tick { background: var(--chosen, var(--t-ink, #f3f1ec)); color: var(--on-chosen, var(--t0, #111)); box-shadow: none; }
  .foot { display: grid; gap: 4px; padding: 0 14px 12px; margin-top: auto; justify-items: start; }
  .always { font-size: 12.5px; font-weight: 640; color: var(--soft, var(--t-soft, #aeaba6)); padding: 5px 0; }
  .always:hover { color: var(--t-ink, inherit); text-decoration: underline; text-underline-offset: 3px; }
  .always[aria-pressed='true'] { color: var(--on-chosen, var(--t0, #111)); background: var(--chosen, var(--t-ink, #f3f1ec)); padding: 5px 10px; border-radius: 7px; text-decoration: none; }
  .now { font-size: 12px; font-weight: 640; }
  @media (prefers-reduced-motion: reduce) { canvas, .sort canvas { transition: none; } .sort:hover canvas { rotate: none; } }
</style>
