<script>
  import Container from '#lib/components/Container.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';

  // export let posts;
</script>

<svelte:head>
  <title>Jesse Hoffman | Writing</title>
</svelte:head>

<Container>
  <section>
    <PageHeader>
      <h1>Writing</h1>
    </PageHeader>
  </section>

  <h2 class="text-center">🚧 Writing still in progress. 🚧</h2>

  <!-- {#if posts.length > 0}
    <ul>
      {#each posts as { fields: { title } }}
        <li>{title}</li>
      {/each}
    </ul>
  {:else}Sorry, no posts for you{/if} -->

  <div class="placeholder"></div>
</Container>

<style>
  .placeholder {
    height: 600px;
  }
</style>
