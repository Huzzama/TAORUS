<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { asText, check, TEST_PLAYLIST, type Step } from '../lib/check';

  let steps = $state.raw<Step[]>([]), running = $state(false), changes = $state(false), saved = $state('');
  const name = $derived(app.provider.info.name);
  const failed = $derived(steps.filter((s) => s.result === 'failed').length);

  async function start() {
    running = true;
    saved = '';
    const done = await check(
      { ask: app.ask, playback: () => app.playback, queue: () => app.queue, signedIn: () => app.provider.account === 'signedIn' },
      changes, (s) => { steps = s; },
    );
    saved = await app.saveReport(asText(name, done)).catch(() => '');
    running = false;
  }
</script>

<details>
  <summary>Check that {name} works</summary>
  <p>TAORUS tries each feature on {name} and plays a few seconds of music. It takes one to three minutes and replaces your current queue.</p>
  <label><input type="checkbox" bind:checked={changes} disabled={running} /><span>Also test changes to my account. It saves one song and removes it again, and makes a playlist called "{TEST_PLAYLIST}" and deletes it.</span></label>
  <button disabled={running} onclick={start}>{running ? `Checking, ${steps.length} done` : steps.length ? 'Check again' : 'Start the check'}</button>
  {#if steps.length}
    <ul aria-live="polite">{#each steps as s}<li class={s.result}><strong>{s.name}</strong> {s.result === 'works' ? 'works' : s.detail}</li>{/each}</ul>
    {#if !running}<p>{failed ? `${failed} of ${steps.length} failed.` : 'Nothing failed.'}{saved ? ` Saved to ${saved}. It holds no names or passwords.` : ''}</p>{/if}
  {/if}
</details>

<style>
  details { display: grid; gap: 10px; }
  summary { cursor: pointer; font-weight: 600; }
  p, label { color: var(--soft, var(--t-soft, #b7b2a9)); font-size: 14px; line-height: 1.5; margin-top: 10px; overflow-wrap: anywhere; user-select: text; }
  label { display: flex; gap: 12px; align-items: flex-start; }
  input { accent-color: var(--pick, #e8dcc3); width: 18px; height: 18px; margin: 2px 0 0; flex: none; }
  button { margin-top: 12px; padding: 9px 14px; border-radius: 8px; background: var(--chosen, var(--t-ink, #e8dcc3)); color: var(--on-chosen, var(--t0, #1d1c1b)); font-weight: 620; }
  button:disabled { opacity: 0.6; }
  ul { margin-top: 12px; display: grid; gap: 4px; font-size: 14px; }
  li { color: var(--soft, var(--t-soft, #b7b2a9)); }
  strong { color: inherit; font-weight: 600; }
  .failed strong { color: light-dark(#a8321a, #ff9d85); }
  .skipped { opacity: 0.7; }
</style>
