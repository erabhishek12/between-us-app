import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor configuration — "Between Us".
 *
 * Every colour in this file is copied from src/styles/tokens.css, and that is
 * the whole trick for acceptance criterion #2 (no white/black flash):
 *
 *   splash background  ==  android.backgroundColor  ==  --surface-top
 *                      ==  styles.xml windowBackground
 *                      ==  the first pixel the WebView paints
 *
 * If those four ever disagree you get a visible blink at launch, which is the
 * single most common thing that makes an app feel like a wrapped website.
 */
const LIGHT = '#FFE9F1';  // --surface-top, light  (tokens.css)
const DARK = '#1A1017';   // --surface-top, dark   (tokens.css)
const ACCENT = '#FF2D78'; // --pink-500

const config: CapacitorConfig = {
  appId: 'in.erabhi.betweenus',
  appName: 'Between Us',
  webDir: 'dist',

  android: {
    // Mixed content would let a stray http:// resource load inside an https
    // shell. Nothing in this app needs it, and Play flags it on review.
    allowMixedContent: false,
    // 'never' kills the blue edge-glow when a scroll view hits its end — a
    // purely web tell with no native equivalent.
    overScrollMode: 'never',
    backgroundColor: LIGHT,
    // Capture console.log/info/warn. `adb logcat | grep Capacitor/Console`
    // is the only sane way to debug the release build on a phone.
    loggingBehavior: 'debug',
  },

  ios: {
    backgroundColor: LIGHT,
    contentInset: 'never',
    scrollEnabled: false,
  },

  plugins: {
    SplashScreen: {
      /**
       * launchAutoHide:false is THE critical setting.
       *
       * With it true (the default) the splash hides on a timer, and on a cold
       * start on a mid-range phone the timer can win the race against the
       * first paint — producing a flash of empty white before the app appears.
       * With it false, the splash stays until src/native.ts calls hide() after
       * two animation frames, i.e. once something real is on screen.
       */
      launchAutoHide: false,
      launchShowDuration: 0,
      backgroundColor: LIGHT,
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
      // Android 12+ shows the system splash from the launcher icon; matching
      // its icon background keeps the handover invisible.
      layoutName: 'launch_screen',
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'LIGHT',
      backgroundColor: LIGHT,
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_icon',
      iconColor: ACCENT,
      sound: undefined as unknown as string,
    },
    Keyboard: {
      // adjustResize is also set on the activity; this keeps the WebView's
      // reported height honest so `100dvh` layouts do not jump.
      resize: 'native',
      resizeOnFullScreen: true,
    },
  },

  /**
   * The dev-server block only matters for `npx cap run android --livereload`.
   * The origin is what Supabase sees during a live-reload session, so the
   * Supabase dashboard must allow-list it even though the packaged app uses
   * https://localhost instead.
   */
  server: {
    androidScheme: 'https',
    hostname: 'localhost',
    allowNavigation: [],
  },
};

// DARK is referenced by the Android theme resources rather than this file, but
// keeping the constant here documents the pair that must stay in sync.
export const SPLASH_DARK = DARK;

export default config;
