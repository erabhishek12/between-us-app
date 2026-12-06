import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
// Regenerates content/stickers.json from the folder contents on every dev
// start, every build, and every file change — so `npm run stickers` is no
// longer something anyone has to remember.
// @ts-expect-error -- plain .mjs plugin, no type declarations needed
import { stickersPlugin } from './plugins/stickers-plugin.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// import.meta.dirname is Node 20.11+; derive it so the config loads
// under both the legacy bundled loader and the newer native one.
const _dir = path.dirname(fileURLToPath(import.meta.url));

/**
 * Are we building the APK/AAB rather than the website?
 *
 * Signalled by a COMMITTED FILE, not an environment variable, because
 * `CAP_BUILD=1 vite build` does not work in cmd.exe or PowerShell — and that
 * is exactly where most of this project gets built. `npm run build:native`
 * creates the file, `npm run build` removes it, and either way the truth is
 * on disk where the config can see it.
 */
// A desktop (Electron) build also ships its own immutable assets, so the
// same rule applies: no service worker inside a packaged app.
const isDesktopBuild = fs.existsSync(path.join(_dir, '.desktop-build'));
const isNativeBuild = fs.existsSync(path.join(_dir, '.capacitor-build')) || isDesktopBuild;

/**
 * Replaces `virtual:pwa-register/react` with a no-op stub in native builds.
 *
 * injectRegister:null only stops the AUTO-INJECTED registration snippet. Any
 * component that imports useRegisterSW — UpdatePrompt does, to offer the
 * "new version ready" card — still pulls the real module in, and it registers
 * `/sw.js` by itself. Inside an APK that means:
 *
 *   1. a service worker serving the PREVIOUS build's assets after an update,
 *   2. the update check comparing against that same stale cache, so the card
 *      appears once and can never be cleared.
 *
 * The stub keeps the same module shape so UpdatePrompt compiles untouched.
 */
function pwaRegisterStub() {
  const EMPTY = path.resolve(_dir, 'src/pwa-register-stub.ts');
  const VIRTUALS = [
    'virtual:pwa-register',
    'virtual:pwa-register/react',
    'virtual:pwa-register/vue',
    'virtual:pwa-register/svelte',
  ];
  return {
    name: 'native-pwa-register-stub',
    enforce: 'pre' as const,
    resolveId(id: string) {
      if (!isNativeBuild) return null;
      return VIRTUALS.includes(id) ? EMPTY : null;
    },
  };
}

export default defineConfig({
  plugins: [
    stickersPlugin(),
    pwaRegisterStub(),
    react(),
    /**
     * Installable, and genuinely offline. All 17 games and every content pool
     * are bundled, so once the shell is cached the app works on a plane. Card
     * art is cached on first view rather than precached — 180 images would
     * blow the precache budget for a deck most couples never finish.
     */
    VitePWA({
      // 'prompt', not 'autoUpdate': autoUpdate can reload the page on its
      // own, and doing that in the middle of a game round loses state.
      // The app shows an update card and reloads only on a tap.
      registerType: 'prompt',
      /**
       * NO SERVICE WORKER IN THE APK.
       *
       * A packaged APK is immutable: the assets inside it ARE the current
       * build. A service worker on top can only do harm — it keeps serving the
       * previous generation after an app update, and because the update check
       * runs against that same stale cache it shows a permanent "new version"
       * card that no reload can clear.
       *
       * injectRegister:null stops the registration snippet being emitted. The
       * plugin still generates sw.js, so the website/PWA build is unchanged.
       */
      injectRegister: isNativeBuild ? null : 'auto',
      includeAssets: ['assets/ui/mark.png', 'assets/ui/logo.png', 'assets/pwa/*.png'],
      manifest: {
        name: 'Between Us',
        short_name: 'Between Us',
        description: 'Games, notes and moments for two.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFF5F8',
        theme_color: '#FF2D78',
        /**
         * Both 192 and 512 are required: Bubblewrap refuses to build a TWA
         * without a 192, and Play rejects a listing without a 512. The
         * maskable variants keep the logo inside Android's circular crop —
         * a non-maskable icon gets its edges shaved off on most launchers.
         */
        icons: [
          { src: '/assets/pwa/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/assets/pwa/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/assets/pwa/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/assets/pwa/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        categories: ['games', 'entertainment', 'lifestyle'],
      },
      workbox: {
        /*
         * Our own push and notification-click handlers.
         *
         * generateSW writes sw.js itself, so importScripts is the supported
         * way to add custom listeners without switching to injectManifest
         * and hand-maintaining the whole service worker.
         */
        importScripts: ['/push-sw.js'],
        globPatterns: ['**/*.{js,css,html,woff2}', 'assets/ui/*.png', 'assets/pwa/*.png'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/auth\//],
        /*
         * skipWaiting is deliberately FALSE.
         *
         * Setting it true makes workbox emit a bare self.skipWaiting() that
         * runs on install — verified in dist/sw.js — so the new worker
         * activates before the user has seen the prompt, which defeats the
         * whole point of registerType:'prompt'.
         *
         * Instead the new worker WAITS, the app shows the update card, and
         * updateSW(true) from the client posts SKIP_WAITING when the user
         * taps. That is the flow vite-plugin-pwa's virtual module implements.
         *
         * clientsClaim stays on so the activated worker controls the page
         * straight away and the reload lands on the new build.
         */
        skipWaiting: false,
        clientsClaim: true,
        /*
         * Delete caches from previous versions on activate. Workbox handles
         * its own precache, but a renamed runtime cache would otherwise sit
         * on the device forever eating quota.
         */
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            /**
             * Deck art, key art and illustrations.
             *
             * These are content-hashed or immutable filenames, so CacheFirst
             * is safe: once a card image has been seen it never touches the
             * network again. This is what makes the app feel instant on the
             * second visit — the 180-card deck alone would otherwise be a few
             * megabytes of repeat downloads.
             *
             * 400 entries covers the whole deck plus every UI asset with room
             * to spare; 90 days is longer than any realistic play session gap.
             */
            urlPattern: /\/assets\/.*\.(webp|png|jpg|jpeg)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'art',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            /**
             * User photos from Supabase Storage.
             *
             * Served through signed URLs that expire, so the URL changes even
             * though the image does not. StaleWhileRevalidate gives an
             * instant paint from cache and quietly refreshes behind it, which
             * is the right trade for a memories timeline.
             */
            urlPattern: /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/sign\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'user-photos',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            /**
             * Everything else on Supabase — auth, database, realtime — must
             * never be served stale. A cached session or a cached note list
             * would be a correctness bug, not a speed win.
             */
            urlPattern: /^https:\/\/[a-z0-9]+\.supabase\.co\/.*/i,
            handler: 'NetworkOnly',
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(_dir, './src'),
      '@content': path.resolve(_dir, './content'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    // Cloud preview sandboxes proxy through their own hostname — allow it.
    allowedHosts: true,
    /*
     * HMR is left on its defaults for local development.
     *
     * This used to hardcode `hmr: { clientPort: 443 }`, which is only
     * correct behind an HTTPS proxy such as a cloud preview sandbox. On a
     * normal machine the browser then tried to reach ws://localhost:443
     * instead of ws://localhost:5173, which produced
     *
     *     WebSocket connection to 'ws://localhost:443' failed
     *     [vite] failed to connect to websocket
     *
     * and hot reload never worked. Opt in with VITE_HMR_PORT only when a
     * proxy actually requires it.
     */
    ...(process.env['VITE_HMR_PORT']
      ? { hmr: { clientPort: Number(process.env['VITE_HMR_PORT']) } }
      : {}),
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        /*
         * Function form, not the object form.
         *
         * rolldown-vite types manualChunks as a function only, so the
         * object literal `{ react: [...] }` fails to type-check there
         * while working fine on classic Vite 5. The function form is
         * accepted by both and yields the identical 'react' chunk.
         */
        manualChunks(id: string) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router-dom/') ||
            id.includes('node_modules/react-router/')
          ) {
            return 'react';
          }
          return undefined;
        },
      },
    },
  },
});
