<script lang="ts">
  import type { PreferenceGroup, Settings } from '../../../shared';
  import { app } from '../lib/app.svelte';
  import { asError } from '../lib/backend';
  import type { Profile } from '../lib/profile.svelte';
  import { PROFILES } from '../profiles';
  import Finishes from './Finishes.svelte';
  import Icon from './Icon.svelte';
  import { shelf } from '../media/shelf.svelte';
  import { watch } from '../lib/watch.svelte';
  import Research from './Research.svelte';
  import ServiceCheck from './ServiceCheck.svelte';
  import Options from './Options.svelte';
  import Themes from './Themes.svelte';
  import Toggle from './Toggle.svelte';
  // One set of settings for every profile. The profile decides how they are
  // laid out: `tabs` follows TIDAL's page, `rail` follows YouTube Music's dialog,
  // `panel` follows Deezer's light account pages, `column` Spotify's plain rows, `glass` Apple Music's grey sheets,
  // `relief` is the one of Neumorphism: every group of switches is sunk into the surface.
  let { profile }: { profile: Profile } = $props();
  const layout = $derived(profile.settings);

  type Section = 'general' | 'service' | 'appearance' | 'media' | 'privacy' | 'about';
  let dialog = $state<HTMLDialogElement>(), section = $state<Section>('general');
  const service = $derived(app.provider.info.name), signedIn = $derived(app.provider.account === 'signedIn');
  const sections = $derived<{ id: Section; label: string }[]>([
    { id: 'general', label: 'General' }, { id: 'service', label: service }, { id: 'appearance', label: 'Appearance' },
    { id: 'media', label: 'Physical media' }, { id: 'privacy', label: 'Lyrics and privacy' }, { id: 'about', label: 'About' },
  ]);
  const notes = $derived([...new Set(Object.values(app.provider.info.capabilities).flatMap((c) => (c && c.status !== 'available' ? [c.reason] : [])))]);
  const media = $derived(app.settings.media);
  const setMedia = (change: Partial<Settings['media']>) => void app.save({ media: change }).then(() => { if ('facts' in change || 'research' in change) shelf.again(); if ('photos' in change || 'webPhotos' in change || 'scans' in change || 'photoLimit' in change) shelf.reprint(); });

  // The service's own switches are read each time the section opens, because
  // they may have changed on a phone or on the official page.
  let groups = $state.raw<PreferenceGroup[]>([]), reading = $state<'idle' | 'loading' | 'failed'>('idle'), problem = $state(''), busy = $state('');
  async function read() {
    if (!app.offers('preferences') || app.provider.connection !== 'ready') { groups = []; return; }
    const from = app.core.active;
    reading = 'loading';
    try {
      const now = await app.preferences();
      if (from !== app.core.active) return;
      groups = now;
      reading = 'idle';
    } catch (e) { reading = 'failed'; problem = asError(e).message; }
  }
  $effect(() => { if (app.menu && section === 'service') { void app.core.active; void app.provider.connection; void read(); } });
  async function change(id: string, on: boolean) {
    busy = id;
    if (await app.setPreference(id, on)) groups = groups.map((g) => ({ ...g, items: g.items.map((p) => (p.id === id ? { ...p, on } : p)) }));
    busy = '';
  }

  $effect(() => { if (app.menu) dialog?.showModal(); else dialog?.close(); });
  // The dialog closes first, so nothing covers the change of interface.
  async function leave(run: () => unknown) { app.menu = false; await run(); }
  const KEYS = [['Space', 'Play or pause'], ['Ctrl + arrows', 'Previous or next'], ['/ or Ctrl + K', 'Search'], ['Alt + arrows', 'Back or forward'], ['F', 'Full screen'], ['Escape', 'Close what is open']];
  let cleared = $state(false);
</script>

<dialog bind:this={dialog} class={[layout, { soft: profile.soft, still: app.settings.reduceMotion }]} onclose={() => (app.menu = false)} onclick={(e) => { if (e.target === dialog) app.menu = false; }} aria-label="Settings">
  <header><h2>Settings</h2><button class="x" aria-label="Close settings" onclick={() => (app.menu = false)}><Icon name="close" size={20} /></button></header>
  <div class="nav" role="tablist" aria-label="Sections" aria-orientation={layout === 'rail' ? 'vertical' : 'horizontal'}>
    {#each sections as s}<button role="tab" aria-selected={section === s.id} onclick={() => (section = s.id)}>{s.label}</button>{/each}
  </div>
  <div class="body" role="tabpanel" aria-label={sections.find((s) => s.id === section)?.label}>
    {#if section === 'general'}
      <h3>Music service</h3>
      <div class="card">
        {#each app.core.providers as p}
          <label class="row"><span class="words"><span class="name">{p.info.name}</span><span class="detail">{p.account === 'signedIn' ? 'Signed in' : p.account === 'signedOut' ? 'Not signed in' : p.connection === 'closed' ? 'Not opened yet' : 'Checking'}</span></span><input type="radio" name="provider" checked={p.info.id === app.core.active} onchange={() => leave(() => app.selectProvider(p.info.id))} /></label>
        {/each}
      </div>
      <h3>Interface</h3>
      <div class="card">
        <label class="row"><span class="words"><span class="name">Follow the music service</span></span><input type="radio" name="profile" checked={app.settings.profile === 'auto'} onchange={() => leave(() => app.save({ profile: 'auto' }))} /></label>
        {#each PROFILES as p}
          <label class="row"><span class="words"><span class="name">{p.name}</span></span><input type="radio" name="profile" checked={app.settings.profile === p.id} onchange={() => leave(() => app.save({ profile: p.id }))} /></label>
        {/each}
      </div>
    {:else if section === 'service'}
      {#if app.playback.qualities.length}
        <h3>Audio quality</h3>
        <div class="card">
          {#each app.playback.qualities as o}
            <label class="row"><span class="words"><span class="name">{o.label}</span></span><input type="radio" name="setting-quality" checked={o.value === app.playback.qualityChoice} onchange={() => app.setQuality(o.value)} /></label>
          {/each}
        </div>
        <p>A change starts with the next song.{app.playback.quality ? ` Playing now: ${app.playback.quality}.` : ''}</p>
      {/if}
      {#each groups as g}
        <h3>{g.title}</h3>
        <div class="card">{#each g.items as p (p.id)}<Toggle label={p.label} detail={p.detail} on={p.on} busy={!!busy} onchange={(on) => change(p.id, on)} />{/each}</div>
      {/each}
      {#if reading === 'loading' && !groups.length}<p role="status">Reading your {service} settings.</p>
      {:else if reading === 'failed'}<p role="alert">{problem} <button class="plain" onclick={read}>Try again</button></p>
      {:else if groups.length}<p>These belong to {service}, so they also apply on its own page.</p>{/if}
      <h3>On the {service} page</h3>
      <div class="card">
        <ul>{#each app.provider.info.elsewhere as e}<li>{e}</li>{/each}</ul>
        <button class="plain" onclick={() => leave(app.showOfficial)}><Icon name="outside" size={18} />{signedIn ? `Open the ${service} page` : `Sign in on the ${service} page`}</button>
      </div>
    {:else if section === 'appearance'}
      {#if profile.colours === 'theme'}<Themes {profile} />{/if}
      {#if layout === 'material'}<h3>Colour</h3><div class="card pad"><Options /></div>{/if}
      <h3>Artist pages</h3>
      <div class="card">
        <Toggle label="Artist pictures and concerts from Apple Music" detail="Wide photographs, moving pictures, names in the artist's own lettering, and coming concerts, where they exist. TAORUS reads the artist's public page on Apple Music when you open an artist, without an account. Apple does not offer this to other programs and could stop it. Apple learns which artist it is, and MusicBrainz or Wikidata helps to find the right one." on={app.settings.artistPages} onchange={(artistPages) => app.save({ artistPages })} />
      </div>
      <h3>Motion</h3>
      <div class="card">
        <Toggle label="Reduce motion" detail="Records and discs stay still, and pages change without movement." on={app.settings.reduceMotion} onchange={(reduceMotion) => app.save({ reduceMotion })} />
        <Toggle label="Moving covers" detail="Some albums on Apple Music have a cover that moves. The Apple Music interface shows it on the album's page, and in the large player in place of the record. Only while you use Apple Music." on={app.settings.movingCovers} onchange={(movingCovers) => app.save({ movingCovers })} />
        {#if profile.backdrops}
          <div class="row"><span class="words"><span class="name">Player background</span><span class="detail">What lies behind the large player.</span></span>
            <span class="choice">{#each [['blur', 'Blur'], ['color', 'Color']] as const as [v, label]}<button aria-pressed={app.settings.backdrop === v} onclick={() => app.save({ backdrop: v })}>{label}</button>{/each}</span></div>
        {/if}
      </div>
    {:else if section === 'media'}
      <div class="card">
        <Toggle label="Show records, discs and cassettes" detail="In the large player, in place of the flat cover." on={media.enabled} onchange={(enabled) => setMedia({ enabled })} />
        {#if media.enabled}
          <div class="row"><span class="words"><span class="name">Format</span><span class="detail">Automatic uses CDs for releases from 1985 to 2007, cassettes for long mixes, and vinyl for the rest.</span></span>
            <select value={media.format} onchange={(e) => setMedia({ format: e.currentTarget.value as typeof media.format })} aria-label="Format"><option value="auto">Automatic</option><option value="vinyl">Vinyl</option><option value="cd">CD</option><option value="cassette">Cassette</option></select></div>
          <Toggle label="Keep each album's design" detail="An album looks the same every time. TAORUS saves its colors and a number that its pattern is made from, never its pictures. When off, an album may look different after TAORUS was closed." on={media.consistent} onchange={(consistent) => setMedia({ consistent })} />
        {/if}
      </div>
      {#if media.enabled}
        <h3>Vinyl appearance</h3>
        <Finishes {media} set={setMedia} />
        <h3>Stories in booklets</h3>
        <div class="card">
          <Toggle label="Look up releases on MusicBrainz and Wikipedia" detail="Adds who made the music, where and how, with the sources. Both learn which releases and songs you look up." on={media.facts === true} onchange={(facts) => setMedia({ facts })} />
        </div>
        <Research on={media.research} photos={media.webPhotos === true} set={(research) => setMedia({ research })} />
        <h3>Photobook</h3>
        <div class="card">
          <Toggle label="Look on Wikimedia Commons" detail="Freely licensed photographs of the artist from the time of the release, shown with their authors. Wikimedia learns which artist it is." on={media.photos === true} onchange={(photos) => setMedia({ photos })} />
          <Toggle label="Search the web with Tavily and Gemini" detail="Official, press and concert photographs from the time of the album. Tavily finds pages with pictures, and Gemini picks by what is written about them. At most ten for an album, each with a link to its page. They are not free to reuse. Their rights stay with their owners. Needs both keys above and uses one or two Tavily credits for an album. The sites of the pictures see that one was loaded." on={media.webPhotos === true} onchange={(webPhotos) => setMedia({ webPhotos })} />
          <Toggle label="Show scans of the release's own booklet" detail="From the Cover Art Archive, matched to the exact release. These are not free to reuse. Their rights stay with the artist and label." on={media.scans} onchange={(scans) => setMedia({ scans })} />
          <label class="row"><span class="words"><span class="name">Photographs in a photobook</span></span><input type="number" min="1" max="10" value={media.photoLimit} onchange={(e) => setMedia({ photoLimit: Number(e.currentTarget.value) || 5 })} /></label>
          <label class="row"><span class="words"><span class="name">Photographs to choose from</span><span class="detail">Only their descriptions are read, not the pictures.</span></span><input type="number" min="10" max="100" step="10" value={media.candidateLimit} onchange={(e) => setMedia({ candidateLimit: Number(e.currentTarget.value) || 100 })} /></label>
        </div>
        <button class="plain" onclick={() => { shelf.forget(); app.forgetFacts(); cleared = true; }}>{cleared ? 'Forgotten' : 'Forget all designs and temporary pictures'}</button>
      {/if}
    {:else if section === 'privacy'}
      <h3>Lyrics</h3>
      <div class="card"><Toggle label="Look for lyrics on LRCLIB" detail="A free, open database, asked when the service has no timed lyrics of its own. LRCLIB learns the title and artist of songs whose lyrics you open." on={app.settings.timedLyrics} onchange={(timedLyrics) => app.save({ timedLyrics })} /></div>
      <h3>What TAORUS keeps and sends</h3>
      <div class="card"><ul>
        <li>You sign in on the service's own page. TAORUS never sees your password.</li>
        <li>Settings, saved designs, the first page of each service and what was found about artists stay on this computer. A service's page is forgotten when you sign out there.</li>
        <li>Pictures for records and posters are kept in memory for your last ten albums and never saved as files by TAORUS.</li>
        <li>No usage data is collected. A performance session runs only when you start it, and its report stays here.</li>
      </ul></div>
    {:else}
      <div class="card"><div class="row"><span class="words"><span class="name">TAORUS {__VERSION__}</span><span class="detail">Unofficial. Not made, approved or supported by YouTube, Google, TIDAL, Deezer, Spotify or Apple.</span></span></div></div>
      <h3>Check</h3>
      <div class="card pad"><ServiceCheck /></div>
      <h3>Performance</h3>
      <div class="card"><div class="row"><span class="words"><span class="name">Measure a session</span><span class="detail">Use TAORUS as you like, then press Stop at the lower right. Memory, processor, graphics and loading times are written to a report on this computer. Titles, searches and accounts are not.</span></span>
        <button class="plain" disabled={watch.busy} onclick={() => { if (watch.since === null) { app.menu = false; void watch.start(); } else void watch.stop(); }}>{watch.since === null ? 'Start' : 'Stop and save'}</button></div></div>
      {#if notes.length}<h3>Limits on {service}</h3><div class="card"><ul>{#each notes as n}<li>{n}</li>{/each}</ul></div>{/if}
      <h3>Keyboard</h3>
      <div class="card">{#each KEYS as [k, does]}<div class="row slim"><span class="name">{does}</span><kbd>{k}</kbd></div>{/each}</div>
    {/if}
  </div>
</dialog>

<style>
  dialog { padding: 0; border: 0; color: var(--ink, var(--t-ink, #f3f1ec)); font: 500 15px/1.4 var(--set-font), sans-serif; overflow: hidden; }
  dialog::backdrop { background: #000000a6; }
  dialog[open] { display: grid; }
  /* For a profile that asks for it: it arrives from the right, and its sections follow each other. */
  .soft { --far: 44px; opacity: 0; translate: var(--far) 0; transition: opacity 180ms, translate 240ms cubic-bezier(0.4, 0, 1, 1), display 240ms allow-discrete, overlay 240ms allow-discrete; }
  .soft:not([open]) { pointer-events: none; }
  .soft[open] { opacity: 1; translate: 0 0; transition: opacity 240ms, translate 480ms cubic-bezier(0.16, 1, 0.3, 1), display 480ms allow-discrete, overlay 480ms allow-discrete; }
  .soft::backdrop { opacity: 0; transition: opacity 240ms, display 240ms allow-discrete, overlay 240ms allow-discrete; } .soft[open]::backdrop { opacity: 1; }
  @starting-style { .soft[open] { opacity: 0; translate: var(--far) 0; } .soft[open]::backdrop { opacity: 0; } }
  .soft .body > :global(*) { animation: follow 320ms cubic-bezier(0.16, 1, 0.3, 1); } @keyframes follow { from { opacity: 0; transform: translateX(calc(var(--far) * 0.35)); } }
  .still { --far: 0px; } @media (prefers-reduced-motion: reduce) { .soft { --far: 0px; } }
  .tabs { --set-font: 'Hanken Grotesk Variable'; --card: var(--t1, #111110); --line: color-mix(in srgb, var(--t-ink, #fff) 8%, transparent); --on: var(--t-fill, #f3f1ec); --knob: var(--t-on, #111); --pick: var(--t-accent, #f0a94a); width: min(860px, calc(100vw - 32px)); height: min(780px, calc(100vh - 48px)); border-radius: 14px; background: var(--t0, #000); box-shadow: 0 0 0 1px #ffffff1f; grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr); }
  .rail { --set-font: 'Figtree Variable'; --card: transparent; --line: color-mix(in srgb, var(--t-ink, #fff) 12%, transparent); --on: var(--t-fill, #7d3a2c); --knob: var(--t-on, #ff7a55); --pick: var(--t-accent, #ff7a55); width: min(920px, calc(100vw - 32px)); height: min(640px, calc(100vh - 48px)); border-radius: 4px; background: var(--t2, #212020); grid-template: auto minmax(0, 1fr) / 220px minmax(0, 1fr); }
  .panel { --set-font: 'Inter Variable'; --card: var(--t1, #f4f2f7); --line: var(--t5, #d3d0d7); --on: var(--t-fill, #963ff6); --knob: var(--t-on, #fff); --off: var(--t6, #c4bfcc); --knob-off: var(--t0, #fff); --pick: var(--t-accent, #8a2be8); --ink: var(--t-ink, #121015); --soft: var(--t-soft, #65606d); --control: var(--t4, #e4e0e9); --control-hover: var(--t5, #d7d2de); --chosen: var(--t-fill, #8a2be8); --on-chosen: var(--t-on, #fff); color-scheme: light; width: min(900px, calc(100vw - 32px)); height: min(760px, calc(100vh - 48px)); border-radius: 20px; background: var(--t0, #fff); grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr); }
  :global([data-theme='dark']) .panel { color-scheme: dark; }
  .panel .nav { gap: 28px; margin: 0 32px; border-bottom: 1px solid var(--line); overflow-x: auto; scrollbar-width: none; }
  .panel .nav button { flex: none; padding: 14px 0; box-shadow: inset 0 -2px transparent; }
  .panel .nav [aria-selected='true'] { color: var(--ink); box-shadow: inset 0 -2px var(--pick); }
  .column { --set-font: 'Figtree Variable'; --card: transparent; --line: transparent; --on: var(--t-fill, #3fd46f); --knob: var(--t-on, #fff); --pick: var(--t-accent, #3fd46f); --ink: var(--t-ink, #fff); --soft: var(--t-soft, #b3b3b3); --control: var(--t3, #2a2a2a); --control-hover: var(--t5, #3a3a3a); --chosen: var(--t-ink, #fff); --on-chosen: var(--t0, #000); width: min(820px, calc(100vw - 32px)); height: min(780px, calc(100vh - 48px)); border-radius: 8px; background: var(--t0, #121212); grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr); }
  .column .nav { gap: 8px; margin: 4px 32px 8px; overflow-x: auto; scrollbar-width: none; }
  .column .nav button { flex: none; padding: 6px 14px; border-radius: 99px; background: var(--t2, #242424); color: var(--t-ink, #fff); font-size: 14px; font-weight: 500; }
  .column .nav [aria-selected='true'] { background: var(--t-ink, #fff); color: var(--t0, #000); }
  .column :global(.card) { padding: 0; } .column :global(.card) :global(.row) { padding: 9px 0; min-height: 44px; } .column :global(.card) :global(.name) { font-weight: 480; }
  .column h3 { font-size: 17px; }
  .glass { --set-font: -apple-system, BlinkMacSystemFont, 'Inter Variable'; --card: color-mix(in srgb, var(--t-ink, #fff) 6%, transparent); --line: color-mix(in srgb, var(--t-ink, #fff) 9%, transparent); --on: var(--t-fill, #7cc3ee); --knob: var(--t-on, #fff); --pick: var(--t-accent, #7cc3ee); --ink: var(--t-ink, #fff); --soft: var(--t-soft, #ffffffa3); --control: color-mix(in srgb, var(--t-ink, #fff) 10%, transparent); --control-hover: color-mix(in srgb, var(--t-ink, #fff) 16%, transparent); --chosen: var(--t-ink, #fff); --on-chosen: var(--t0, #1f1f1f); width: min(820px, calc(100vw - 32px)); height: min(740px, calc(100vh - 48px)); border-radius: 18px; background: var(--t1, #2b2b2c); box-shadow: 0 0 0 1px color-mix(in srgb, var(--t-ink, #fff) 12%, transparent), 0 30px 80px #000000a6; grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr); }
  .glass .nav { gap: 2px; margin: 4px 32px 10px; padding: 3px; border-radius: 9px; background: color-mix(in srgb, var(--t-ink, #fff) 7%, transparent); overflow-x: auto; scrollbar-width: none; }
  .glass .nav button { flex: 1 0 auto; padding: 6px 12px; border-radius: 7px; font-size: 13.5px; }
  .glass .nav [aria-selected='true'] { background: color-mix(in srgb, var(--t-ink, #fff) 17%, transparent); }
  .glass h3 { font-size: 15px; }
  /* Material 3: the sections are a list of pills at the left, and each group is a row of connected tiles. Its colours are the ones of the frame. */
  .material { --set-font: 'Google Sans Flex Variable'; --card: transparent; --line: transparent; --on: var(--pri); --knob: var(--on-pri); --off: var(--c4); --knob-off: var(--outl); --pick: var(--pri); --ink: var(--on-sur); --soft: var(--on-var); --control: var(--sec-c); --control-hover: var(--pri-c); --chosen: var(--pri); --on-chosen: var(--on-pri); --hover: color-mix(in srgb, var(--on-sur) 8%, transparent); --opt-rest: var(--sec-c); --opt-on: var(--pri); --opt-on-ink: var(--on-pri); --opt-line: var(--outl); --opt-ground: var(--c0); --opt-soft: var(--on-var); width: min(1000px, calc(100vw - 32px)); height: min(780px, calc(100vh - 48px)); grid-template: auto minmax(0, 1fr) / 230px minmax(0, 1fr); border-radius: 36px; background: var(--c2); color: var(--on-sur); accent-color: var(--pri); }
  .material::backdrop { background: color-mix(in srgb, var(--inv) 45%, transparent); } .material header { padding: 26px 30px 16px; } .material h2 { font-size: 38px; font-weight: 850; font-stretch: 140%; letter-spacing: -0.035em; line-height: 1; } .material h3 { font-size: 20px; font-weight: 780; font-stretch: 125%; letter-spacing: -0.02em; } .material .x { padding: 12px; border-radius: 50%; background: var(--c4); } .material .x:hover { background: var(--pri-c); color: var(--on-pri-c); }
  .material .nav { flex-direction: column; gap: 4px; padding: 6px 12px 26px 18px; overflow: auto; scrollbar-width: none; } .material .nav button { flex: none; text-align: left; padding: 15px 20px; border-radius: 28px; font-weight: 620; color: var(--on-var); transition: background-color 200ms; } .material .nav button:hover { background: var(--hover); } .material .nav [aria-selected='true'] { background: var(--pri); color: var(--on-pri); }
  .material .body { padding: 6px 30px 36px 12px; } .material .body :global(.card) { padding: 0; display: grid; gap: 3px; border-radius: 24px; overflow: hidden; } .material .body :global(.card.card > *) { padding: 13px 20px; margin: 0; border: 0; border-radius: 5px; background: var(--c0); } .material .body :global(.card.card.pad) { padding: 0; } .material :is(.plain, select, input[type='number'], kbd) { border-radius: 99px; } .material input[type='radio'] { width: 20px; height: 20px; }
  .relief { --set-font: 'Onest Variable'; --up: -3px -3px 8px #fff, 4px 5px 11px #7d8cab9e; --in: inset 3px 4px 8px #66759a80, inset -3px -3px 7px #fff; --card: #dde1e9; --line: #222a3717; --on: #3a4658; --knob: #fff; --off: #c3c9d6; --knob-off: #fff; --pick: #222a37; --ink: #222a37; --soft: #4f596b; --control: #e4e7ee; --control-hover: #f0f2f6; --chosen: #d8dce6; --on-chosen: #222a37; --hover: #222a3712; color-scheme: light; color: var(--ink); width: min(980px, calc(100vw - 32px)); height: min(780px, calc(100vh - 48px)); border-radius: 36px; background: #e4e7ee; box-shadow: inset 2px 2px 2px #fff, 24px 34px 80px #1b243873; grid-template: auto minmax(0, 1fr) / 250px minmax(0, 1fr); }
  .relief::backdrop { background: #3945608c; }
  .relief header { padding: 30px 36px 18px; } .relief h2 { font: 750 26px/1.1 'Unbounded Variable', sans-serif; letter-spacing: -0.05em; } .relief h3 { font-size: 17px; } .relief .x { padding: 12px; margin: -6px; border-radius: 50%; box-shadow: var(--up); } .relief .x:hover { background: #f0f2f6; } .relief .x:active { box-shadow: var(--in); }
  .relief .nav { flex-direction: column; gap: 10px; padding: 12px 14px 30px 30px; overflow: auto; scrollbar-width: none; } .relief .nav button { flex: none; text-align: left; padding: 13px 20px; border-radius: 99px; color: var(--soft); transition: box-shadow 200ms, color 200ms; } .relief .nav button:hover { color: var(--ink); } .relief .nav [aria-selected='true'] { color: var(--ink); background: #dde1e9; box-shadow: var(--in); }
  .relief .body { padding: 12px 36px 40px 22px; } .relief .body :global(.card) { border-radius: 24px; padding: 6px 24px; box-shadow: var(--in); } .relief :is(.plain, .choice button, select, input[type='number'], kbd) { border-radius: 99px; box-shadow: var(--up); } .relief .choice { gap: 12px; } .relief :is(.plain:active, .choice [aria-pressed='true']) { box-shadow: var(--in); } .relief input[type='number'] { box-shadow: var(--in); }
  header { grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: center; padding: 24px 32px 8px; }
  h2 { font-size: 28px; font-weight: 750; letter-spacing: -0.02em; }
  .rail header { padding: 16px 20px; border-bottom: 1px solid var(--line); }
  .rail h2 { font-size: 20px; font-weight: 600; letter-spacing: 0; }
  .x { padding: 8px; margin: -8px; border-radius: 8px; }
  .x:hover { background: var(--line); }
  .nav { display: flex; }
  .nav button { color: var(--soft, var(--t-soft, #aeaba6)); font-weight: 620; }
  .nav [aria-selected='true'] { color: var(--t-ink, #fff); }
  .tabs .nav { gap: 26px; margin: 0 32px; border-bottom: 1px solid var(--line); overflow-x: auto; scrollbar-width: none; }
  .tabs .nav button { flex: none; padding: 12px 0; box-shadow: inset 0 -1px transparent; }
  .tabs .nav [aria-selected='true'] { box-shadow: inset 0 -1px var(--t-ink, #fff); }
  .rail .nav { flex-direction: column; border-right: 1px solid var(--line); overflow: auto; }
  .rail .nav button { text-align: left; padding: 15px 20px; }
  .rail .nav button:hover { background: color-mix(in srgb, var(--t-ink, #fff) 5%, transparent); }
  .rail .nav [aria-selected='true'] { background: color-mix(in srgb, var(--t-ink, #fff) 12%, transparent); }
  .body { overflow: auto; padding: 24px 32px 36px; scrollbar-width: thin; scrollbar-color: color-mix(in srgb, currentColor 28%, transparent) transparent; }
  h3 { font-size: 16px; font-weight: 700; margin: 30px 0 12px; }
  .body > h3:first-child { margin-top: 0; }
  .body :global(.card) { background: var(--card); border-radius: 12px; padding: 4px 20px; }
  .rail :global(.card) { padding: 0; border-radius: 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
  .pad:global(.card), .rail .pad:global(.card) { padding-block: 14px; }
  .body :global(.card) :global(.row) { display: flex; align-items: center; justify-content: space-between; gap: 28px; padding: 14px 0; min-height: 52px; }
  .body :global(.card) :global(.row + .row) { border-top: 1px solid var(--line); }
  .body :global(.card .slim) { min-height: 40px; padding: 9px 0; }
  .body :global(.card) :global(.words) { display: grid; gap: 3px; min-width: 0; max-width: 62ch; }
  .body :global(.card) :global(.name) { font-weight: 640; }
  .body :global(.card) :global(.detail), p, li { color: var(--soft, var(--t-soft, #aeaba6)); font-size: 14px; line-height: 1.5; }
  p { margin-top: 12px; }
  ul { list-style: disc; padding: 12px 0 12px 18px; display: grid; gap: 6px; }
  input[type='radio'] { accent-color: var(--pick); width: 18px; height: 18px; margin: 0; flex: none; }
  select, input[type='number'] { flex: none; font: inherit; color: inherit; background: var(--control, var(--t4, #2a2928)); border: 0; border-radius: 8px; padding: 9px 12px; }
  input[type='number'] { width: 76px; }
  option { background: var(--control, var(--t4, #2a2928)); }
  .choice { display: flex; gap: 6px; flex: none; }
  .choice button { padding: 8px 14px; border-radius: 8px; background: var(--control, var(--t4, #2a2928)); font-weight: 600; }
  .choice [aria-pressed='true'] { background: var(--chosen, var(--t-ink, #f3f1ec)); color: var(--on-chosen, var(--t0, #111)); }
  .plain { display: inline-flex; align-items: center; gap: 8px; padding: 9px 14px; margin: 14px 0; border-radius: 8px; background: var(--control, var(--t4, #2a2928)); font-weight: 600; }
  p .plain { margin: 0 0 0 8px; padding: 5px 10px; }
  .plain:hover, .choice button:not([aria-pressed='true']):hover { background: var(--control-hover, var(--t5, #383634)); }
  kbd { font: 600 13px var(--set-font); color: inherit; background: var(--control, var(--t4, #2a2928)); padding: 4px 9px; border-radius: 6px; }
  @media (max-width: 700px) {
    dialog { width: 100vw; max-width: none; height: 100vh; max-height: none; border-radius: 0; }
    .rail { grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr); }
    .rail .nav { flex-direction: row; border-right: 0; border-bottom: 1px solid var(--line); scrollbar-width: none; }
    .rail .nav button { flex: none; padding: 13px 16px; }
    .material { grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr); } .material .nav { flex-direction: row; padding: 4px 20px 14px; } .material .body { padding: 10px 20px; }
    .relief { grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr); } .relief .nav { flex-direction: row; padding: 10px 20px 16px; } .relief .body { padding: 20px; }
    header { padding: 18px 20px 8px; } .tabs .nav { margin: 0 20px; } .body { padding: 20px; }
  }
</style>
