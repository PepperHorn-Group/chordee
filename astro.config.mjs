import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import { AstroPWAIntegration } from '@vite-pwa/astro'

const requireFromChordl = createRequire(import.meta.resolve('@pepperhorn/chordl-react'))
const chordlSmplrDir = dirname(requireFromChordl.resolve('smplr/package.json')).replaceAll('\\', '/')

export default defineConfig({
  devToolbar: { enabled: false },
  integrations: [
    react(),
    AstroPWAIntegration({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      manifest: {
        name: 'Chordee',
        short_name: 'Chordee',
        description: 'Chord chart editor — Pretext-driven layout, Nashville notation, cloud save.',
        theme_color: '#000000',
        background_color: '#000000',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icon-192-maskable.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      generateSW: {
        // script-defer does not apply the autoUpdate Workbox defaults.
        skipWaiting: true,
        clientsClaim: true,

        // Keep the editor fallback for chart links, but let docs resolve normally on a cache miss.
        navigateFallback: '/',
        navigateFallbackDenylist: [/^\/api\//, /^\/_/, /^\/docs(?:[/?]|$)/],
        globPatterns: ['**/*.{css,js,html,svg,png,ico,txt,woff2,ttf,otf,wasm}'],
        // Keep fonts, the PDF dialog, and unused chordl features out of the first install.
        globIgnores: [
          '**/Petaluma*.woff2', '**/Bravura*.woff2', '_astro/PdfExportDialog.*.js',
          '_astro/{GuitarChordPanelImpl-*,GuitarChordStripImpl-*,chordl-smplr,SoundFont2,jszip.min}.*.js',
        ],
        runtimeCaching: [{
          urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/_astro\/PdfExportDialog\.[\w-]+\.js$/.test(url.pathname),
          handler: 'CacheFirst',
          options: {
            cacheName: 'chordee-pdf',
            cacheableResponse: { statuses: [200] },
            expiration: { maxEntries: 2 },
          },
        }, {
          urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/fonts\/(Petaluma(Script|Text)?|Bravura(Text)?)\.woff2$/.test(url.pathname),
          handler: 'CacheFirst',
          options: {
            cacheName: 'chordee-notation-fonts-v1',
            cacheableResponse: { statuses: [200] },
          },
        }],
      },
      devOptions: { enabled: false },
    }),
  ],
  vite: {
    environments: {
      client: {
        build: {
          rolldownOptions: {
            output: {
              chunkFileNames: ({ facadeModuleId }) => facadeModuleId?.startsWith(`${chordlSmplrDir}/`)
                ? '_astro/chordl-smplr.[hash].js'
                : '_astro/[name].[hash].js',
            },
          },
        },
      },
    },
    optimizeDeps: {
      include: ['@chenglou/pretext'],
    },
  },
})
