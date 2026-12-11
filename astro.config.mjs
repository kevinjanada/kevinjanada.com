// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import { rehypeFigure } from './src/lib/rehype-figure.ts';

// https://astro.build/config
export default defineConfig({
  site: 'https://kevinjanada.com',
  trailingSlash: 'always',
  markdown: { shikiConfig: { theme: 'github-light' }, rehypePlugins: [rehypeFigure] },
  integrations: [react(), sitemap()],

  vite: {
    plugins: [tailwindcss()]
  }
});