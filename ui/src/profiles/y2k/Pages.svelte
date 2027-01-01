<script lang="ts">
  import { app } from '../../lib/app.svelte';
  import Page from './Page.svelte';
  // Turns the pages. Each keeps the place where it was left, so that back means back.
  const places = new WeakMap<object, number>();
</script>

{#key app.route}<Page {places} />{/key}
