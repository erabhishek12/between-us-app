assetlinks.json is missing — that is why the Android app shows a URL bar.

WHY
---
Android needs proof that your APK and your website belong to the same owner.
Without that proof the TWA opens in "Custom Tab" mode, which looks like a
browser with an address bar instead of a native app.

FIX
---
1. Get the file from the PWABuilder ZIP, or build it from your signing key:

     keytool -list -v -keystore signing.keystore -alias <your-alias>

   Copy the SHA-256 fingerprint.

2. Save it here as assetlinks.json:

   [{
     "relation": ["delegate_permission/common.handle_all_urls"],
     "target": {
       "namespace": "android_app",
       "package_name": "in.erabhi.betweenus",
       "sha256_cert_fingerprints": ["AB:CD:..."]
     }
   }]

3. Deploy, then confirm it is reachable and served as JSON:

     curl -i https://your-site.com/.well-known/assetlinks.json

4. Clear the app's data on the phone and reopen it. Android caches the
   verification result, so a stale failure sticks around.

Verify with:
  https://developers.google.com/digital-asset-links/tools/generator

Most common mistake: the wrong fingerprint. A debug build and a release
build have DIFFERENT SHA-256 values.
