<script lang="ts">
  import { app } from '../lib/app.svelte';
  import Mark from './Mark.svelte';
  let busy = $state(false);
</script>

<main class="scroll">
  <div class="in">
    <Mark size={56} />
    <h1>Your music, through a different window.</h1>
    <div class="text">
      <p>TAORUS plays music from your own account with a music service. It runs that service's official web player out of sight and gives it a new interface.</p>
      <p><strong>TAORUS is unofficial.</strong> No music service makes, approves or supports it. Using it may go against their terms, and they could limit or close an account. If that would hurt, use a second account.</p>
      <p>You sign in on the service's own page. TAORUS never sees your password, and it does not block ads or download music.</p>
      <p>When you open lyrics, TAORUS asks the open database LRCLIB for them, with the song's title and artist. You can switch that off in Settings.</p>
    </div>
    <div class="choice" role="group" aria-label="Start with">
      {#each app.core.providers as p}
        <button disabled={busy} onclick={() => { busy = true; void app.accept(p.info.id); }}>Start with {p.info.name}</button>
      {/each}
    </div>
  </div>
</main>

<style>
  main { height: 100%; display: grid; align-items: center; background: #161514; color: #f0ebe0; font-family: 'Hanken Grotesk Variable', sans-serif; }
  .in { width: min(640px, 100%); margin: auto; padding: 40px 32px; display: grid; gap: 32px; }
  h1 { font-size: clamp(32px, 6vw, 52px); line-height: 1.06; font-weight: 600; letter-spacing: -0.025em; text-wrap: balance; }
  .text { display: grid; gap: 14px; line-height: 1.6; color: #c5beb1; max-width: 58ch; }
  strong { color: #f0ebe0; font-weight: 650; }
  .choice { display: flex; flex-wrap: wrap; gap: 12px; }
  button { padding: 14px 22px; border-radius: 6px; background: #f0ebe0; color: #161514; font-weight: 650; --focus: #d9a066; }
  button:hover { background: #fff; }
  button:disabled { opacity: 0.6; }
</style>
