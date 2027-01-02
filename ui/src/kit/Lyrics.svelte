<script lang="ts">
  import type { Lyrics } from '../../../shared';
  import { untrack } from 'svelte';
  import { app } from '../lib/app.svelte';
  import { asError } from '../lib/backend';
  import { Follow } from '../lib/follow';
  import Icon from './Icon.svelte';

  /** `sung`: the look of Apple Music's words, which rise and light up as they are sung. */
  let { sung = false }: { sung?: boolean } = $props();

  const support = $derived(app.can('lyrics'));
  const id = $derived(app.current?.id);
  const allowed = $derived(app.settings.timedLyrics);
  let words = $state.raw<Lyrics | null>(null), problem = $state<string | null>(null);

  $effect(() => {
    // Only a different song, or a changed setting for LRCLIB, starts a lookup.
    const item = untrack(() => app.current);
    void id;
    void allowed;
    words = null;
    problem = null;
    if (!item || support.status === 'unavailable') return;
    let stale = false;
    app.lyrics(item).then((l) => { if (!stale) { words = l; app.nextLyrics(l); } }, (e) => { if (!stale) problem = asError(e).message; });
    return () => { stale = true; };
  });

  // A sample starts somewhere inside the song, and nobody says where. Its position would point at the wrong line.
  const timed = $derived(!app.playback.preview && !!words?.lines.some((l) => l.at !== null));
  const now = $derived(timed ? words!.lines.filter((l) => l.at !== null && l.at <= app.position + 0.25).length - 1 : -1);

  // The line follows the song, until someone scrolls to read ahead.
  let box = $state<HTMLElement>(), follow = $state.raw<Follow | null>(null), following = $state(true);
  $effect(() => {
    const pane = box?.closest<HTMLElement>('.scroll'), at = box;
    if (!pane || !at) return;
    following = true;
    const f = new Follow(pane, () => at.querySelector<HTMLElement>('[aria-current="true"]'), () => { following = false; }, () => app.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches);
    // A view that opens or changes its size is simply at the right place.
    const size = new ResizeObserver(() => { if (following) f.go(true); });
    size.observe(pane); size.observe(at);
    follow = f;
    return () => { size.disconnect(); f.dispose(); follow = null; };
  });
  $effect(() => { const before = now < 0 && timed; if (!follow) return; follow.start = before; if (untrack(() => following)) follow.go(); });
  // The song began again. Its words do too, also for somebody who had scrolled away, and also without times.
  let heard = app.round;
  $effect(() => { if (app.round === heard) return; heard = app.round; untrack(() => { following = true; if (follow) { follow.start = true; follow.go(); } }); });
  const back = () => { following = true; follow?.go(); };

  // Words light up by the times the service gives for each of them. The view that opened knows the exact
  // place in the song, and the animation runs from there by itself. It is started anew when the song jumps.
  let from = $state.raw({ at: 0, when: 0, n: 0 });
  $effect(() => {
    const at = app.position, on = app.playing;
    void now;
    if (!sung || !words?.lines[now]?.words) return;
    untrack(() => {
      const should = from.at + (on ? (performance.now() - from.when) / 1000 : 0);
      if (from.n !== now + 1 || Math.abs(should - at) > 0.3) from = { at, when: performance.now(), n: now + 1 };
    });
  });
</script>

{#if support.status === 'unavailable'}
  <p class="quiet">{support.reason}</p>
{:else if !app.current}
  <p class="quiet">Play a song to see its lyrics.</p>
{:else if problem}
  <p class="quiet">{problem}</p>
{:else if !words}
  <p class="quiet">Loading lyrics</p>
{:else if timed}
  <div class="view">
  <div class={['words', 'timed', { sung, still: app.settings.reduceMotion }]} role="group" aria-label="Timed lyrics" bind:this={box}>
    {#each words.lines as line, n}
      <button data-line={n} class={{ now: n === now, past: n < now }} aria-current={n === now ? 'true' : undefined} disabled={app.playback.advert} onclick={() => { app.seek(line.at!); following = true; }}>
        {#if sung && n === now && line.words}
          {#key from}{#each line.words as w}<span class={['word', { rest: !app.playing }]} style:--at={`${w.at - from.at}s`} style:--long={`${Math.max(0.12, w.end - w.at)}s`}>{w.text}</span>{/each}{/key}
        {:else}{line.text || '\u2022'}{/if}
      </button>
    {/each}
    {#if words.source}<p class="source">{words.source}</p>{/if}
  </div>
    {#if !following}<div class="return"><button onclick={back} title="Return to the current line" aria-label="Return to the current line"><Icon name="follow" /></button></div>{/if}
  </div>
{:else}
  <div class="words">
    {#if app.playback.preview && words.lines.some((l) => l.at !== null)}<p class="source">The words do not follow along in a short sample.</p>{/if}
    {#each words.lines as line}<p>{line.text || '\u00a0'}</p>{/each}
    {#if words.source}<p class="source">{words.source}</p>{/if}
  </div>
{/if}

<style>
  .quiet { color: var(--muted); padding: 16px 12px; }
  .words { padding: 12px 12px 48px; font-size: var(--lyrics-size, 20px); line-height: 1.55; font-weight: 550; max-width: 36em; }
  .words:not(.timed) { user-select: text; }
  .timed { padding-bottom: 40vh; line-height: 1.32; font-weight: var(--lyrics-weight, 680); }
  .timed button { display: block; width: 100%; padding: var(--lyrics-gap, 0.32em) 0; text-align: var(--lyrics-align, left); opacity: 0.42; transition: opacity 220ms ease-out; text-wrap: balance; }
  .timed .past { opacity: 0.6; }
  .timed .now { opacity: 1; }
  .timed button:not(:disabled):hover { opacity: 0.85; }
  /* The words of the line, one after the other: each fills with light from its left and rises a little. */
  .sung button { transform-origin: var(--lyrics-align, left) center; scale: 0.965; transition: opacity 260ms, filter 260ms, scale 620ms cubic-bezier(0.3, 1.5, 0.5, 1); }
  .sung .now { scale: 1; }
  .word { display: inline-block; white-space: pre-wrap; color: transparent; background: linear-gradient(90deg, currentColor 0 0); background: linear-gradient(90deg, var(--lyrics-lit, #fff) 42%, var(--lyrics-dim, #ffffff66) 58%) 100% 0 / 240% 100% no-repeat; -webkit-background-clip: text; background-clip: text;
    animation: fill var(--long) linear var(--at) both, lift calc(var(--long) + 380ms) cubic-bezier(0.25, 1.4, 0.45, 1) var(--at) both; }
  .word.rest { animation-play-state: paused; }
  @keyframes fill { from { background-position: 100% 0; } to { background-position: 0 0; } }
  @keyframes lift { from { translate: 0 0; } to { translate: 0 -0.055em; } }
  @media (prefers-reduced-motion: reduce) { .word { animation-name: fill, none; } .sung button { scale: none; } }
  .still .word { animation-name: fill, none; } .still button { scale: none; }

  .return { position: sticky; bottom: var(--return-up, 20px); z-index: 2; display: flex; justify-content: var(--return-side, flex-end); height: 0; pointer-events: none; }
  .return button { pointer-events: auto; display: grid; place-items: center; width: 44px; height: 44px; flex: none; margin-top: -44px; padding: 0; border-radius: 50%; opacity: 1; filter: none; scale: none;
    color: var(--return-ink, var(--text)); background: var(--return-ground, var(--field, #80808040)); box-shadow: 0 6px 20px #00000040; animation: come 180ms ease-out; --icon: 22px; }
  .return button:hover { filter: brightness(1.12); }
  @keyframes come { from { opacity: 0; scale: 0.8; } }
  .source { color: var(--muted); font-size: 13px; margin-top: 24px; font-weight: 400; }
</style>
