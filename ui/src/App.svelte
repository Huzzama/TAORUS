<script lang="ts">
  import { onMount, tick, untrack, type Component } from 'svelte';
  import { app } from './lib/app.svelte';
  import { restage } from './lib/stage';
  import { wholeRows } from './lib/rows';
  import { coloursOf, wear } from './lib/theme';
  import { styleOf } from './lib/options';
  import { mine, type Profile } from './lib/profile.svelte';
  import { profileFor } from './profiles';
  import Fullscreen from './kit/Fullscreen.svelte';
  import Measuring from './kit/Measuring.svelte';
  import Settings from './kit/Settings.svelte';
  import Welcome from './kit/Welcome.svelte';

  onMount(() => { void app.start(); return wholeRows(); });

  // Which interface is wanted, and which one stands. Between the two its code is loaded, and
  // the old one can be used until then. There is never more than one.
  let failed = $state.raw<ReadonlySet<string>>(new Set()), refused = $state<string | null>(null);
  const wanted = $derived(app.ready ? profileFor(app.settings.profile === refused ? 'auto' : app.settings.profile, app.core.active, failed) : null);
  let shown = $state.raw<{ profile: Profile; Shell: Component } | null>(null), turn = 0;
  $effect(() => {
    const next = wanted;
    untrack(() => {
      const mineNow = ++turn;
      if (!next || next === shown?.profile) return;
      void next.load().then(({ default: Shell }) => {
        // Somebody has chosen another one meanwhile.
        if (mineNow !== turn) return;
        const show = () => { mine.profile = next; shown = { profile: next, Shell }; };
        if (shown) void restage(show, next.motion, app.settings.reduceMotion); else show();
      }, (e) => { if (mineNow === turn) fell(next, e); });
    });
  });
  // An interface that breaks must not take the window with it. TAORUS goes back to the service's
  // own one and also starts with that. The music does not notice.
  function fell(p: Profile, e: unknown) {
    console.error(`${p.name} failed:`, e);
    if (app.settings.profile === p.id && refused !== p.id) {
      refused = p.id;
      void app.save({ profile: 'auto' });
    } else failed = new Set([...failed, p.id]);
    app.say(`${p.name} stopped working, so TAORUS shows another interface.`);
  }
  $effect(() => { if (refused && app.settings.profile !== refused) refused = null; });

  // Each interface wears its own theme. A colour that is being picked shows at once.
  $effect(() => { if (shown) wear(shown.profile.colours === 'own' ? null : (app.trying ?? coloursOf(app.settings.themes[shown.profile.id])), styleOf(mine.values)); });

  function keys(e: KeyboardEvent) {
    const el = e.target as HTMLElement;
    if (!app.ready || !app.settings.acceptedNotice || app.menu || app.dialog || app.itemMenu) return;
    if ((e.key === '/' && !el.closest('input, textarea')) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
      e.preventDefault();
      app.nowPlaying = false;
      // Below an open player the field cannot be reached until the player is gone.
      void tick().then(() => document.querySelector<HTMLInputElement>('input[type="search"]')?.focus());
    } else if (e.key === ' ' && !el.closest('input, button, a, summary')) {
      e.preventDefault();
      app.toggle();
    } else if (e.altKey && e.key === 'ArrowLeft') app.step(-1);
    else if (e.altKey && e.key === 'ArrowRight') app.step(1);
    else if (e.ctrlKey && e.key === 'ArrowRight') app.next();
    else if (e.ctrlKey && e.key === 'ArrowLeft') app.previous();
    else if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey && !el.closest('input, textarea') && (app.current || app.fullscreen)) app.setFullscreen(!app.fullscreen);
    else if (e.key === 'Escape') { if (app.fullscreen) app.setFullscreen(false); else app.nowPlaying = false; }
  }
</script>

<!-- The small bars beside a song stand still while the listener works in another window. -->
<svelte:window onkeydown={keys} onblur={() => document.documentElement.classList.add('away')} onfocus={() => document.documentElement.classList.remove('away')} />

{#if app.fatal}
  <p class="fatal">TAORUS could not start. {app.fatal}</p>
{:else if app.ready && !app.settings.acceptedNotice}
  <Welcome />
{:else if app.ready && !wanted}
  <div class="fatal"><p>No interface of TAORUS could be shown. The music goes on.</p><button onclick={() => location.reload()}>Try again</button></div>
{:else if shown}
  {const { profile, Shell } = $derived(shown)}
  {#key profile}
    <svelte:boundary onerror={(e) => fell(profile, e)}>
      <Shell />
      {#snippet failed()}{/snippet}
    </svelte:boundary>
  {/key}
  {#if app.fullscreen && !profile.full}<Fullscreen media={profile.media} soft={profile.soft} />{/if}
  <Settings {profile} />
  <Measuring />
  {#if app.notice}<p class={['notice', { low: app.video && app.nowPlaying }]} role="status">{app.notice}</p>{/if}
{/if}

<style>
  .fatal { padding: 48px; line-height: 1.5; } .fatal button { margin-top: 16px; padding: 9px 18px; border-radius: 99px; background: #f3f1ec; color: #171615; font-weight: 600; }
  .notice { position: fixed; left: 50%; bottom: 112px; translate: -50% 0; max-width: min(520px, calc(100vw - 32px)); padding: 12px 18px; border-radius: 8px; background: var(--t-ink, #f3f1ec); color: var(--t0, #171615); font: 550 14px/1.45 'Figtree Variable', sans-serif; z-index: 50; }
  /* The picture lies above the interface, so a message must stay clear of it. */
  .low { bottom: 10px; }
  @media (max-aspect-ratio: 1/1), (max-width: 760px) { .notice:not(.low) { bottom: 160px; } .notice { width: max-content; } }
</style>
