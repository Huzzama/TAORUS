<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import Artwork from '../../kit/Artwork.svelte';
  import Credits from '../../kit/Credits.svelte';
  import Icon from '../../kit/Icon.svelte';
  import Links from '../../kit/Links.svelte';
  import Queue from '../../kit/Queue.svelte';
  import SaveButton from '../../kit/SaveButton.svelte';
  import { Tone } from '../../lib/tone.svelte';
  // What plays, beside the page. Closed, it is a thin strip that opens it again.
  let { side, onturn }: { side: 'song' | 'queue' | ''; onturn: (to: 'song' | 'queue' | '') => void } = $props();
  const tone = new Tone(() => (side === 'song' ? app.current?.artwork : null));
  const next = $derived(app.queue.index === null ? null : (app.queue.items[app.queue.index + 1] ?? null));
  const from = $derived(app.current?.album?.name ?? app.current?.artists[0]?.name ?? '');
</script>

{#if !side}
  <button class="strip" aria-label="Show what is playing" title="Show what is playing" onclick={() => onturn('song')}><Icon name="back" size={18} /></button>
{:else}
  <aside class="scroll" aria-label={side === 'queue' ? 'Queue' : 'Now playing'} style:--tone={tone.now}>
    <div class="top"><b class="clip">{side === 'queue' ? 'Queue' : from || 'Now playing'}</b><button aria-label="Close" onclick={() => onturn('')}><Icon name="close" size={20} /></button></div>
    {#if side === 'queue'}<Queue />
    {:else if !app.current}<p class="none">Play something and it appears here.</p>
    {:else}
      <div class="cover"><Artwork item={app.current} size={640} stage={!app.nowPlaying} /></div>
      <div class="title"><span class="names"><span class="clip big">{app.current.title}</span><span class="clip by"><Links item={app.current} /></span></span>{#if !app.playback.advert}<SaveButton item={app.current} size={24} />{/if}</div>
      {#if app.offers('credits')}<section><h3>Credits</h3><Credits /></section>{/if}
      {#if next}
        <section><h3>Next in queue <button onclick={() => onturn('queue')}>Open queue</button></h3>
          <button class="next" onclick={() => app.jump(app.queue.index! + 1)} aria-label="Play {next.title}"><span class="pic"><Artwork item={next} size={120} /></span><span class="names"><span class="clip">{next.title}</span><span class="clip under">{next.subtitle}</span></span></button></section>
      {/if}
    {/if}
  </aside>
{/if}

<style>
  .strip { display: grid; place-items: center; border-radius: 8px 0 0 8px; background: var(--panel); color: var(--muted); }
  .strip:hover { background: var(--raised); color: var(--text); }
  aside { border-radius: 8px; padding: 0 16px 16px; background: linear-gradient(color-mix(in srgb, var(--tone) calc(42% * var(--t-tint, 1)), var(--panel)), var(--panel) 420px) var(--panel); }
  .top { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 60px; }
  .top button { padding: 6px; border-radius: 50%; color: var(--muted); }
  .top button:hover { color: var(--text); background: var(--hover); }
  .cover { --art-radius: 8px; box-shadow: 0 8px 24px #00000066; border-radius: 8px; }
  .title { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 16px 0 20px; color: var(--muted); }
  .names { display: grid; min-width: 0; }
  .big { font-size: 23px; font-weight: 800; letter-spacing: -0.02em; color: var(--text); line-height: 1.25; }
  section { padding: 14px 16px 16px; border-radius: 8px; background: var(--raised); margin-bottom: 14px; }
  section :global(.quiet) { padding: 6px 0 0; }
  h3 { display: flex; justify-content: space-between; align-items: baseline; font-size: 15.5px; font-weight: 750; margin-bottom: 10px; }
  h3 button { font-size: 13.5px; font-weight: 700; color: var(--muted); }
  h3 button:hover { color: var(--text); text-decoration: underline; }
  .next { display: flex; align-items: center; gap: 12px; width: calc(100% + 16px); margin: 0 -8px; padding: 8px; border-radius: 6px; }
  .next:hover { background: var(--hover); }
  .pic { width: 46px; flex: none; }
  .under { color: var(--muted); font-size: 14px; }
  .none { color: var(--muted); }
</style>
