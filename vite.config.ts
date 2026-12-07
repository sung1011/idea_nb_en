import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** GitHub Pages project site. Manifest scope and the service worker must match. */
const base = '/idea_nb_en/'

function shanghaiStamp(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ''
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`
}

function writeAppVersionArtifacts(): string {
  execSync('node scripts/writeAppVersion.mjs', { stdio: 'inherit' })
  try {
    const raw = readFileSync(new URL('./public/version.json', import.meta.url), 'utf8')
    const data = JSON.parse(raw) as { version?: string }
    return data.version?.trim() || 'dev'
  } catch {
    return 'dev'
  }
}

const appCommit = writeAppVersionArtifacts()
const appBuiltAt = shanghaiStamp()

/** Puts the build id in index.html so its precache revision changes every build. */
function appBuildStamp(): Plugin {
  return {
    name: 'app-build-stamp',
    transformIndexHtml(html) {
      const meta = `<meta name="app-build" content="${appCommit} ${appBuiltAt}" />`
      return html.replace('</head>', `    ${meta}\n  </head>`)
    },
  }
}

/** Serve version.json / history.json fresh in dev. Build copies them from public/. */
function appVersionNoStore(): Plugin {
  return {
    name: 'app-version-no-store',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0] ?? ''
        if (url.endsWith('/version.json') || url.endsWith('/history.json')) {
          res.setHeader('Cache-Control', 'no-store')
        }
        next()
      })
    },
  }
}

export default defineConfig({
  define: {
    __APP_COMMIT__: JSON.stringify(appCommit),
    __APP_BUILD_TIME__: JSON.stringify(appBuiltAt),
  },
  plugins: [
    vue(),
    appBuildStamp(),
    appVersionNoStore(),
    VitePWA({
      registerType: 'autoUpdate',
      // Register from the app so a new worker can take over without reloading mid-game.
      injectRegister: null,
      includeManifestIcons: false,
      manifest: {
        name: '星词岛',
        short_name: '星词岛',
        lang: 'zh-CN',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        theme_color: '#67c3e8',
        background_color: '#67c3e8',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // Precache only core app shell, UI/character sprites, local fonts, and tiny phoneme clips (< 3 MB total).
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,woff2,mp3}', 'audio/manifest.json'],
        globIgnores: [
          '**/icon-1024.png',
          '**/story/**',
          '**/word-cards/*.webp',
          '**/audio/*.mp3',
          '**/version.json',
          '**/history.json',
        ],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/\/version\.json$/i, /\/history\.json$/i],
        runtimeCaching: [
          {
            urlPattern: /\/(?:version|history)\.json$/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /\/word-cards\/.*\.webp$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'star-words-cards',
              expiration: {
                maxEntries: 300,
                maxAgeSeconds: 90 * 24 * 60 * 60,
              },
            },
          },
          {
            urlPattern: /\/story\/ch\d+\/.*\.webp$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'star-words-story-art',
              expiration: {
                maxEntries: 250,
                maxAgeSeconds: 90 * 24 * 60 * 60,
              },
            },
          },
          {
            urlPattern: /\/audio\/.*\.mp3$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'star-words-audio',
              expiration: {
                maxEntries: 2200,
                maxAgeSeconds: 90 * 24 * 60 * 60,
              },
            },
          },
        ],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
  base,
  server: {
    host: true,
    port: 5173,
  },
})
