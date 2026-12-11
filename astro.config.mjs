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
  redirects: {
    '/posts/basic-fmod-unity-integration/': '/blog/basic-fmod-unity-integration/',
    '/posts/cpp-wav-digital-sound-representation/': '/blog/cpp-wav-digital-sound-representation/',
    '/posts/': '/blog/',
  },
  markdown: { shikiConfig: { theme: 'github-light' }, rehypePlugins: [rehypeFigure] },
  integrations: [react(), sitemap()],

  vite: {
    plugins: [tailwindcss()]
  }
});