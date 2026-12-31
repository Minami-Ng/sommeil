import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Adresses relatives : l'app marche quel que soit le nom du dépôt GitHub.
  base: './',
  plugins: [
    react(),
    // Rend l'app installable et la garde en mémoire sur le téléphone, pour l'ouvrir hors ligne.
    VitePWA({
      // Une nouvelle version s'installe en silence et s'affiche au lancement suivant.
      // Volontairement, la page n'est jamais rechargée pendant une saisie.
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      workbox: {
        globPatterns: ['**/*.{html,js,css,png,svg,webmanifest}'],
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
      manifest: {
        name: 'Dozmo',
        short_name: 'Dozmo',
        description: 'Journal de sommeil personnel',
        lang: 'fr',
        display: 'standalone',
        start_url: './',
        scope: './',
        background_color: '#12162b',
        theme_color: '#12162b',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  // `css` : pour qu'un test puisse lire les couleurs de styles.css.
  test: { include: ['src/**/*.test.ts'], css: true },
});
