// Core
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the built app works from any sub-path / when the folder is moved.
  base: './',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/boxing-glove-48.png', 'icons/boxing-glove-180.png', 'sounds/*.wav', 'sounds/*.mp3'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,jpg,webp,svg,wav,mp3,woff2}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: 'index.html',
      },
      manifest: {
        // Explicit, globally-unique app identity. Without this, iOS derives identity
        // from start_url ('./' -> '/') and can confuse this app with other root-scoped PWAs.
        id: '/box-timer',
        name: 'Box Timer',
        short_name: 'Box Timer',
        description: 'Boxing & workout interval timer — rounds, work/rest, sounds and prep countdown.',
        theme_color: '#f5f4ef',
        background_color: '#f5f4ef',
        display: 'standalone',
        orientation: 'any',
        start_url: './',
        scope: './',
        icons: [
          {
            src: 'icons/boxing-glove-180.png',
            sizes: '180x180',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/boxing-glove-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/boxing-glove-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/boxing-glove-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      devOptions: {
        enabled: true,
      },
    }),
  ],
});
