<script>
  let { size = 'large', class: className = '', children } = $props();
</script>

<div
  class="{size === 'small' ? 'max-w-screen-md' : 'max-w-screen-xl'} mx-auto px-4
  lg:px-6 {className}"
>
  {@render children?.()}
</div>
