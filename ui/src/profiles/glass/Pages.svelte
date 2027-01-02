<script lang="ts">
  import { untrack } from 'svelte';
  import type { TransitionConfig } from 'svelte/transition';
  import { app, type Route } from '../../lib/app.svelte';
  import { look, still } from './look.svelte';
  import Page from './Page.svelte';
  // A page opens through a drop: it begins where somebody pressed and grows until it is the window. On the way back
  // the same drop closes.
  const places = new WeakMap<object, number>(), doors = new WeakMap<Route, { x: number; y: number }>();
  let last = app.route, at = app.at, back = false, door = { x: 0, y: 0 };
  $effect.pre(() => {
    const next = app.route;
    untrack(() => {
      if (next === last) return;
      back = app.at < at;
      door = back ? (doors.get(last) ?? { x: innerWidth / 2, y: innerHeight }) : performance.now() - look.pressed.when < 1500 ? { x: look.pressed.x, y: look.pressed.y } : { x: innerWidth / 2, y: innerHeight };
      if (!back) doors.set(next, door);
      last = next; at = app.at; look.focus = null;
    });
  });
  const MS = 620, ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  function drop(shrinks: boolean): TransitionConfig {
    const { x, y } = door, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 90, begun = performance.now();
    look.opening = () => { const t = (performance.now() - begun) / MS, u = Math.min(1, Math.max(0, t)); return t >= 1 ? null : { x, y, r: Math.max(1, far * ease(shrinks ? 1 - u : u)) }; };
    look.soil(MS + 100);
    return { duration: MS, easing: ease, css: (t) => `clip-path: circle(${Math.max(1, far * t)}px at ${x}px ${y}px); z-index: 1` };
  }
  const comes = (_: HTMLElement): TransitionConfig => (still() || !look.stands || back ? { duration: 0 } : drop(false));
  const goes = (el: HTMLElement) => (): TransitionConfig => { el.inert = true; return still() ? { duration: 0 } : back ? drop(true) : { duration: MS }; };
</script>

<div class="host">{#key app.route}<div class="page" in:comes out:goes><Page {places} /></div>{/key}</div>

<style>.host, .page { position: absolute; inset: 0; } .host { overflow: hidden; }</style>
