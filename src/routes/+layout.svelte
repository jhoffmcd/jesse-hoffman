<script>
  import { page } from '$app/state';
  import Header from '#lib/components/Header.svelte';
  import Footer from '#lib/components/Footer.svelte';
  import '../styles/global.css';
  /**
   * @typedef {Object} Props
   * @property {import('svelte').Snippet} [children]
   */

  /** @type {Props} */
  let { children } = $props();
  const segment = $derived(page.url.pathname.split('/')[1] || undefined);
</script>

<Header {segment} />
<main class="py-6 md:py-12 overflow-hidden">{@render children?.()}</main>
<Footer />
