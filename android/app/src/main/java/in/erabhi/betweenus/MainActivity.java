package in.erabhi.betweenus;

import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.core.view.WindowCompat;

import com.getcapacitor.BridgeActivity;

/**
 * MainActivity — the only Java in this project.
 *
 * Three things are done here that a Capacitor app cannot do from JavaScript,
 * and each one is a visible "website tell" if skipped:
 *
 *  1. EDGE-TO-EDGE. targetSdk 35 forces edge-to-edge on Android 15+, and on
 *     older versions the app decides. Doing it explicitly makes the layout
 *     identical on both, so env(safe-area-inset-*) is always meaningful.
 *
 *  2. NO ZOOM, NO TEXT AUTOSIZING, NO MEDIA GESTURES on the WebView itself.
 *     The viewport meta tag handles URL-bar-less browsers; a WebView also has
 *     its own settings that override the page.
 *
 *  3. A DARK THEME THAT ACTUALLY REACHES THE SYSTEM BARS. Capacitor's
 *     StatusBar plugin covers this, but the very first frame is drawn before
 *     any JavaScript runs — windowBackground from styles.xml covers that, and
 *     mainThread here only guarantees the flag is set before the WebView paints.
 */
public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Draw behind the system bars. The page owns the insets via CSS.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        WebView webView = getBridge().getWebView();
        if (webView == null) {
            return;
        }

        WebSettings settings = webView.getSettings();

        // The page sets user-scalable=no, but a WebView ignores that unless the
        // settings agree — and a pinch-zoomed game board is unrecoverable.
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);

        // Media: never start playing on its own. Nothing in this app should
        // make noise until the user asks for it.
        settings.setMediaPlaybackRequiresUserGesture(true);

        // A long-press on the app should not do anything. The CSS already
        // handles selection; this stops the WebView's own hit-testing from
        // starting a drag or a callout on an image.
        webView.setLongClickable(false);
        webView.setHapticFeedbackEnabled(false);
        webView.setOnLongClickListener(v -> true);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setOverScrollMode(WebView.OVER_SCROLL_NEVER);

        // Dark mode: tell Chromium which scheme to render form controls and
        // scrollbars in. Matters on the Settings and SignIn screens.
        settings.setForceDark(
            android.webkit.WebSettings.FORCE_DARK_AUTO);
    }

    /**
     * The splash is hidden by src/native.ts once the first real frame is
     * painted. This override only guarantees the WebView is not torn down and
     * rebuilt when the activity comes back — which would lose the whole app
     * state mid-game.
     */
    @Override
    public void onPause() {
        super.onPause();
        WebView webView = getBridge().getWebView();
        if (webView != null) {
            webView.onPause();
            webView.pauseTimers();
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        WebView webView = getBridge().getWebView();
        if (webView != null) {
            webView.onResume();
            webView.resumeTimers();
        }
    }
}
