<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Page } from '../../../shared';
  import { app } from '../lib/app.svelte';
  // Everything a page can be besides itself: loading, blocked, signed out, broken, empty.
  let { children, skeleton }: { children: Snippet<[Page]>; skeleton: Snippet } = $props();
  const name = $derived(app.provider.info.name);
  // A page that takes long says so and offers another try, instead of only shimmering.
  let slow = $state(false);
  $effect(() => {
    void app.route; void app.core.active;
    slow = false;
    if (app.page.status !== 'loading') return;
    const t = setTimeout(() => (slow = true), 9000);
    return () => clearTimeout(t);
  });
</script>

{#snippet message(title: string, body: string, action: string, run: () => void)}
  <div class="state" role="status">
    <h2>{title}</h2>
    <p>{body}</p>
    <button onclick={run}>{action}</button>
  </div>
{/snippet}

{#if app.provider.attention}
  {@render message(`${name} needs you for a moment`, app.provider.attention, `Open the ${name} page`, app.showOfficial)}
{:else if app.provider.connection === 'unreachable'}
  {@render message(`${name} is not answering`, 'Check your connection, then try again. Music that is already playing may continue.', 'Try again', app.reload)}
{:else if app.page.status === 'loading'}
  {#if slow}<p class="slow" role="status">{name} is taking longer than usual. <button onclick={() => (app.provider.connection === 'ready' ? app.load(true) : app.reload())}>Try again</button></p>{/if}
  <div aria-busy="true" aria-label="Loading">{@render skeleton()}</div>
{:else if app.page.status === 'error'}
  {#if app.page.error.kind === 'signInRequired'}
    {@render message(`Sign in to ${name}`, `${app.page.error.message} You sign in on the official page, and TAORUS never sees your password.`, `Open the ${name} page`, app.showOfficial)}
  {:else}
    {@render message('Unable to load this page', app.page.error.message, 'Try again', () => app.load(true))}
  {/if}
{:else if !app.page.value.sections.length && !app.page.value.header}
  {@render message(app.route.view === 'search' ? 'No results found' : 'Nothing here', app.page.value.message || `${name} has nothing to show on this page.`, 'Go to home', () => app.go({ view: 'home' }))}
{:else}
  {@render children(app.page.value)}
  {#if !app.page.value.sections.length && app.page.value.message}<p class="said">{app.page.value.message}</p>{/if}
{/if}

<style>
  .state { display: grid; justify-items: start; gap: 12px; padding: var(--state-top, 64px) var(--gutter, 32px) 64px; max-width: 560px; }
  .said { padding: 0 var(--gutter, 32px) 64px; margin-top: -40px; }
  .slow { padding: 20px var(--gutter, 32px) 0; } .slow button { margin: 0 0 0 8px; padding: 6px 14px; }
  h2 { font-size: 24px; font-weight: 650; text-wrap: balance; }
  p { color: var(--muted); line-height: 1.55; }
  button { margin-top: 8px; padding: 12px 20px; font-weight: 600; background: var(--action); color: var(--on-action); border-radius: var(--button-radius, 0); }
  button:hover { filter: brightness(0.92); }
</style>
