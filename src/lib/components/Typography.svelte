<script>
  let { tag, children } = $props();
</script>

<!--
  IMPROVEMENT: Ideally we would be able to dynamically create the elemnent type with something like <svelte:element tag="h1">.
  See https://github.com/sveltejs/svelte/pull/3928 for progress
-->
{#if tag === 'h1'}
  <h1>
    {@render children?.()}
  </h1>
{:else if tag === 'h2'}
  <h2>
    {@render children?.()}
  </h2>
{:else}
  <p>
    {@render children?.()}
  </p>
{/if}
