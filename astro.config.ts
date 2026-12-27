import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  site: 'https://waleedalghaithi.vercel.app',
  // Keeps the /page.html addresses that resumes and old links point to.
  build: { format: 'file' },
  trailingSlash: 'never',
  // Keeps the spaces between inline links and buttons.
  compressHTML: true,
  devToolbar: { enabled: false },
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Bricolage Grotesque',
      cssVariable: '--font-display',
      weights: ['400 800'],
      styles: ['normal'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Instrument Sans',
      cssVariable: '--font-sans',
      weights: ['400 700'],
      styles: ['normal'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
  ],
  vite: {
    css: {
      transformer: 'lightningcss',
      lightningcss: { drafts: { customMedia: true } },
    },
  },
});
