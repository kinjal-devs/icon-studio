# Icon Studio Android foundation

This is a native Android wrapper for the existing browser studio. It keeps the existing launcher in place.

## Supported native actions in this first foundation
- Apply a selected image as the system wallpaper using Android's wallpaper API.
- Back up the previous system wallpaper and offer a restore operation.
- Request a themed home-screen shortcut. Android/launcher confirmation is required; the original app remains installed and unchanged.
- Provide a starter Icon Studio home-screen widget.
- Post notifications belonging to Icon Studio only. Android controls the appearance of the system notification shade and notifications from other apps.

## JavaScript bridge
The packaged page can call:
- `IconStudioNative.isAvailable()`
- `IconStudioNative.setMasterEnabled(boolean)`
- `IconStudioNative.setFeatureEnabled("wallpapers" | "icons" | "widgets" | "notifications", boolean)`
- `IconStudioNative.isFeatureEnabled(feature)`
- `IconStudioNative.applyWallpaper(dataUrl)`
- `IconStudioNative.restoreWallpaper()`
- `IconStudioNative.createThemedShortcut(label, packageName, iconDataUrl)`
- `IconStudioNative.showStudioNotification(title, message)`

The bridge is exposed only to the bundled local WebView content. The browser preview remains usable without it.

## Build
Open this `android` folder in Android Studio, or run `gradle :app:assembleDebug` with JDK 17+ and Android SDK platform 35 installed. The CI workflow builds the APK and uploads it as an artifact.

The first native foundation does not recolour arbitrary third-party app icons in place, replace the launcher, recolour the system notification shade, or create widgets for other apps. Those are restricted by Android's launcher and app sandbox model.
