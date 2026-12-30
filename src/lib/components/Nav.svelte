<script>
  /**
   * @typedef {Object} Props
   * @property {any} segment
   * @property {string} [orientation]
   * @property {any} [onNavigate]
   */

  /** @type {Props} */
  let { segment, orientation = 'horizontal', onNavigate = () => {} } = $props();
</script>

<nav class={orientation}>
  <ul>
    <li>
      <a
        aria-current={segment === undefined ? 'page' : undefined}
        href="/"
        onclick={onNavigate}
      >
        About
      </a>
    </li>
    <li>
      <a
        data-sveltekit-preload-data="hover"
        aria-current={segment === 'projects' ? 'page' : undefined}
        href="/projects/"
        onclick={onNavigate}
      >
        Projects
      </a>
    </li>
    <li>
      <a
        data-sveltekit-preload-data="hover"
        aria-current={segment === 'blog' ? 'page' : undefined}
        href="/blog/"
        onclick={onNavigate}
      >
        Writing
      </a>
    </li>
  </ul>
</nav>

<style>
  nav {
    @apply px-4;
  }

  li {
    display: inline-block;
  }

  nav.vertical li {
    width: 100%;
  }

  [aria-current] {
    position: relative;
  }

  [aria-current]::after {
    position: absolute;
    content: '';
    width: calc(100% - 1em);
    height: 2px;
    @apply bg-purple;
    display: block;
    bottom: -1px;
  }

  a {
    display: block;
    @apply py-4 px-2;
  }
</style>
