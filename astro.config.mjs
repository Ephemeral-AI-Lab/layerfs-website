import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // the canonical origin: canonical links, social tags and the sitemap use it
  site: 'https://layerfs.ai',
  integrations: [preact()],
  vite: { plugins: [tailwindcss()] },
});
