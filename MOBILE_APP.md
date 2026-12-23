# EAMCET Pro — Mobile App Guide (Android & iOS)

EAMCET Pro is wrapped as a native **Capacitor** app (`tech.eamcetpro.app`) in addition to the installable PWA.

Because `capacitor.config.json` points to `https://app.eamcetpro.tech` (with bundled `dist/offline.html` fallback), **Google Sign-In, Email OTP, Razorpay Checkout, PDF Viewer, Firebase Firestore/Storage, and Admin updates all work out of the box**, and every `git push origin main` updates the mobile app automatically without rebuilding the store binary.

## Quick Scripts

```bash
npm run cap:sync      # Build web app + sync dist & plugins to android/ and ios/
npm run cap:android   # Open the native Android project in Android Studio
npm run cap:ios       # Open the native iOS project in Xcode (requires macOS)
```

## Build an Android APK / Google Play AAB

1. Make sure **Android Studio** and an Android SDK Platform (API 34/35) are installed.
2. Run inside `eamcet-pro/`:
   ```bash
   npm run cap:sync
   npm run cap:android
   ```
3. Wait for Gradle sync to finish inside Android Studio.
4. **Debug APK (for testing on your phone):**
   - `Build → Build Bundle(s) / APK(s) → Build APK(s)`
   - Output: `android/app/build/outputs/apk/debug/app-debug.apk`
5. **Release AAB (for Google Play Store):**
   - `Build → Generate Signed Bundle / APK → Android App Bundle`
   - Create & securely back up your upload keystore (never commit `.jks` / `.keystore` files!).
   - Upload `android/app/build/outputs/bundle/release/app-release.aab` to Play Console.

## Build for iOS (App Store / TestFlight)

Requires a Mac with Xcode:
```bash
npm run cap:sync
npm run cap:ios
```
Select your Apple Developer signing team in Xcode → `Product → Archive`.

## Switching to Offline-First Bundled Mode (Optional)

If you ever want the APK to load local `dist/` assets instead of live `https://app.eamcetpro.tech`:
1. Remove `server.url` from `capacitor.config.json`.
2. Update `src/lib/api.js` to prepend `https://eamcetpro.tech` to `/api/...` calls.
3. Add CORS headers for `https://localhost` in your API routes and use `@capacitor-firebase/authentication` for native Google Sign-In.
