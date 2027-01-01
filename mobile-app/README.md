# Habits But Better: store apps (Capacitor)

This folder wraps the web app in `app/` as an Android and iOS app with Capacitor.
The web files are never copied by hand: `desktop/build.ps1 -Target mobile` runs the same copy steps as the desktop build into `www/`, then runs `npx cap sync`.

App id: `com.habitsbutbetter.app`. Name: "Habits But Better".

## Status

- `android/` generated (Capacitor 9, minSdk 26, targetSdk 37).
- `ios/` NOT generated. `npx cap add ios` needs a Mac with Xcode (on Windows it fails at the Swift Package symlink step with EPERM). `@capacitor/ios` is installed so the project is ready on a Mac.

## Build steps

### Every time the web app changes
```
cd mobile-app
npm run build:web
```
This refreshes `www/` and syncs it into the native projects.

### Android (Windows or Mac)
1. Install Android Studio (includes the Android SDK and a JDK; Android Studio's bundled JDK is fine).
2. Run `npm run android`. This builds `www/`, syncs, and opens `android/` in Android Studio.
3. In Android Studio: Build > Generate Signed App Bundle / APK (.aab for Google Play). The first time you need to create an upload keystore. Keep it and its passwords safe; losing it blocks updates.
4. Google Play: needs a Google Play Console developer account (one-time fee). Create the listing, privacy policy, and content rating there. Upload the .aab.

### iOS (Mac only)
1. Needs a Mac with Xcode, CocoaPods or Swift Package support, and an Apple Developer Program account (annual fee) for TestFlight / App Store.
2. On the Mac, from `mobile-app/`: `npm install`, then `npx cap add ios`, then `npm run build:web`, then `npx cap open ios`.
3. In Xcode: set the signing team, bundle id `com.habitsbutbetter.app`, and the version/build numbers. Archive, then upload via Xcode Organizer to App Store Connect.
4. App Store Connect: create the app record, screenshots, privacy details, and review notes.

## Assets still to supply
- App icons: the store needs a 1024x1024 icon (iOS) and Android launcher icons. Use `npx @capacitor/assets generate` with a `resources/icon.png` (1024x1024) and `resources/splash.png` once they exist. Not created yet.

## Not done here
- No signing keys, keystores, store listings, or privacy policy have been created.
- No store accounts have been used.
