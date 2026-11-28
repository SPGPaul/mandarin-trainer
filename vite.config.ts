/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { coursePlugin } from './scripts/content/vite-plugin.ts'

export default defineConfig({
  plugins: [
    coursePlugin(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: '旅途 Lǚtú',
        short_name: 'Lǚtú',
        description: 'Mandarin für unsere China-Reise',
        lang: 'de',
        start_url: '/',
        display: 'standalone',
        background_color: '#f6f4ef',
        theme_color: '#d23f31',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  build: {
    // Audio clips stay files (never data: URLs in the bundle), loaded only when tapped.
    assetsInlineLimit: (file) => (file.endsWith('.mp3') ? false : undefined),
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
  },
})
