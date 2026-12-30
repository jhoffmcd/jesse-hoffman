<script>
  import { page } from '$app/state';
</script>

<svelte:head>
  <title>{page.status}</title>
</svelte:head>

<h1>{page.status}</h1>

<p>{page.error?.message || 'Something went wrong'}</p>

<style>
  h1,
  p {
    margin: 0 auto;
  }

  h1 {
    font-size: 2.8em;
    font-weight: 700;
    margin: 0 0 0.5em 0;
  }

  p {
    margin: 1em auto;
  }

  @media (min-width: 480px) {
    h1 {
      font-size: 4em;
    }
  }
</style>
