import { defineConfig, loadEnv } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import vercel from '@sveltejs/adapter-vercel';
import node from '@sveltejs/adapter-node';

export default defineConfig(({ mode }) => {
  // Vite loads .env for development; credentials are consumed only by server modules.
  const env = loadEnv(mode, process.cwd(), 'CONTENTFUL_');
  for (const [key, value] of Object.entries(env)) process.env[key] ??= value;
  return {
    plugins: [
      sveltekit({
        adapter:
          process.env.VERIFY_ADAPTER === 'node'
            ? node({ out: 'build' })
            : vercel({ runtime: 'nodejs24.x' }),
        preprocess: vitePreprocess(),
        serviceWorker: { register: true },
      }),
    ],
  };
});
