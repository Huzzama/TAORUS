<script lang="ts" module>
  // Blurring a layer as large as the window keeps several copies of it on the
  // graphics card, about 115 MB for the large player. The result holds no detail,
  // so it is drawn once into a tiny picture and stretched.
  const EDGE = 96;
  const able = typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;
</script>

<script lang="ts">
  /** `blur` in points on screen, `tone` as further CSS filters. The place and size come from the parent. */
  let { src, blur, tone = '' }: { src: string | null; blur: number; tone?: string } = $props();

  let canvas = $state<HTMLCanvasElement>();

  $effect(() => {
    if (!canvas || !src) return;
    const to = canvas, img = new Image();
    let wanted = true;
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      const { naturalWidth: w, naturalHeight: h } = img, c = to.getContext('2d');
      if (!wanted || !c || !w || !h) return;
      // How wide the picture becomes on screen when it covers its place.
      const wide = Math.max(to.clientWidth, (to.clientHeight * w) / h) || 1600;
      to.width = EDGE; to.height = Math.max(1, Math.round((EDGE * h) / w));
      c.filter = `blur(${((blur * EDGE) / wide).toFixed(2)}px) ${tone}`;
      c.drawImage(img, 0, 0, to.width, to.height);
    };
    img.src = src;
    return () => { wanted = false; };
  });
</script>

{#if able}<canvas class="wash" width="1" height="1" aria-hidden="true" bind:this={canvas}></canvas>
{:else if src}<img class="wash" {src} style:filter="blur({blur}px) {tone}" alt="" referrerpolicy="no-referrer" />{/if}
