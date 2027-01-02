<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import Icon, { type IconName } from '../../kit/Icon.svelte';
  import Options from '../../kit/Options.svelte';
  import Search from './Search.svelte';
  import { shape } from './shapes';
  // The rail: search is the large button at its head, the places follow, and the colours are at its foot.
  const view = $derived(app.route.view);
  const places = $derived<{ id: string; label: string; icon: IconName; go: () => void }[]>([{ id: 'home', label: 'Home', icon: 'home', go: () => app.go({ view: 'home' }) }, { id: 'library', label: 'Library', icon: 'library', go: () => app.go({ view: 'library', section: app.provider.info.library[0] }) }, ...(app.offers('explore') ? [{ id: 'explore', label: 'Explore', icon: 'explore' as IconName, go: () => app.go({ view: 'explore' }) }] : [])]);
  let paint = $state(false), box = $state<HTMLElement>();
</script>

<svelte:window onpointerdown={(e) => { if (paint && !box?.contains(e.target as Node)) paint = false; }} onkeydowncapture={(e) => { if (paint && e.key === 'Escape') { e.stopPropagation(); paint = false; } }} />
<div class="rail" inert={app.fullscreen}>
  <Search />
  <button class="back" aria-label="Back" title="Back" disabled={app.at === 0} onclick={() => app.step(-1)}><Icon name="back" size={22} /></button>
  <nav aria-label="Places" data-stage="navigation">{#each places as p (p.id)}<button aria-current={view === p.id ? 'page' : undefined} onclick={p.go}><span class="mark"><Icon name={p.icon} size={24} /></span><span class="word">{p.label}</span></button>{/each}</nav>
  <span class="side" aria-hidden="true">{app.provider.info.name}</span>
  {#if app.provider.account === 'signedOut'}<button class="low sign" onclick={app.showOfficial}>Sign in</button>{/if}
  <div class="paint" bind:this={box}>
    <button class="low" aria-label="Colours" title="Colours" aria-expanded={paint} onclick={() => (paint = !paint)}><i style:clip-path={shape(paint ? 'circle' : 'flower')}></i></button>
    {#if paint}<div class="sheet" role="dialog" aria-label="Colours"><h2>Colours</h2><Options compact /></div>{/if}
  </div>
  <button class="low" aria-label="Settings" title="Settings" onclick={() => (app.menu = true)}><Icon name="gear" size={24} /></button>
</div>

<style>
  .rail { position: relative; z-index: 8; display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 84px 0 4px; min-height: 0; }
  button { position: relative; color: var(--on-var); } button:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; border-radius: 20px; }
  .back, .low { display: grid; place-items: center; width: 48px; height: 48px; flex: none; border-radius: 24px; transition: background-color 180ms, border-radius 300ms var(--spatial-fast); } .back:not(:disabled):hover, .low:hover { background: var(--hover); color: var(--on-sur); } .back:active, .low:active { border-radius: 12px; } .back:disabled { opacity: 0.35; }
  nav { display: grid; gap: 14px; margin-top: 4px; } nav button { display: grid; justify-items: center; gap: 5px; width: 84px; max-width: 100%; }
  .mark { position: relative; isolation: isolate; display: grid; place-items: center; width: 64px; height: 38px; } .mark::before, .mark::after { content: ''; position: absolute; z-index: -1; inset: 0; border-radius: 19px; background: var(--pri); transform: scaleX(0.3); opacity: 0; transition: transform 420ms var(--spatial-fast), opacity 140ms; } .mark::after { background: var(--hover); transform: none; transition-duration: 160ms; }
  nav button:hover .mark::after { opacity: 1; } [aria-current] .mark::before { transform: none; opacity: 1; } [aria-current] .mark { color: var(--on-pri); } .word { font-size: 0.84em; font-weight: 600; font-stretch: 100%; transition: font-stretch 300ms, font-weight 300ms; } [aria-current] { color: var(--on-sur); } [aria-current] .word { font-weight: 850; }
  /* The service, like the spine of a sleeve. */
  .side { flex: 1 1 0; min-height: 0; overflow: hidden; writing-mode: vertical-rl; rotate: 180deg; text-align: left; align-self: center; padding-block: 8px; font-size: 25px; font-weight: 900; font-stretch: 151%; letter-spacing: -0.03em; line-height: 1; text-transform: uppercase; white-space: nowrap; color: color-mix(in srgb, var(--pri) 55%, var(--c3)); }
  .sign { width: auto; padding: 0 10px; font-size: 13.5px; font-weight: 700; } .paint { position: relative; } .paint i { width: 30px; height: 30px; background: conic-gradient(var(--pri) 0 33%, var(--ter) 0 66%, var(--inv) 0); transition: clip-path 360ms var(--spatial-fast); }
  .sheet { position: absolute; left: calc(100% + 18px); bottom: -48px; width: min(400px, calc(100vw - 130px)); padding: 24px 26px; border-radius: 32px 32px 32px 12px; background: var(--c4); --opt-ground: var(--c4); color: var(--on-sur); box-shadow: 0 2px 6px #0003, 0 14px 36px #0003; transform-origin: 0 100%; animation: open 380ms var(--spatial); } @keyframes open { from { opacity: 0; transform: scale(0.7); } } .sheet h2 { font-size: 28px; font-weight: 850; font-stretch: 140%; letter-spacing: -0.035em; margin-bottom: 8px; }
  @media (max-height: 640px) { .side { visibility: hidden; } } @media (max-width: 620px) { nav button { width: 62px; } .mark { width: 54px; } .word { font-size: 12.5px; } } :global(.still) .sheet { animation: none; }
</style>
