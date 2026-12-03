# Icon Studio — Native Launcher Foundation Assessment

Status: architecture assessment only. No production launcher code has been replaced yet.

## Goal

Use a proven Android launcher codebase for the native home-screen foundation, then connect the existing Icon Studio editor (HTML/CSS/JavaScript) through a narrow, explicit Android bridge. Keep the current editor and its appearance separate from launcher implementation.

## Existing Icon Studio state

The current project is a small Android WebView host plus a hand-built launcher screen:

- `MainActivity.java` hosts the editor in a WebView and exposes `IconStudioNative`.
- `LauncherActivity.java` draws a basic app grid and reads custom icon PNGs from app-private storage.
- `AndroidManifest.xml` registers `LauncherActivity` as a HOME activity.
- The current native app uses package `com.iconstudio.app`, compile SDK 35, and min SDK 26.

This is a useful editor prototype, but it is not a full Launcher3 implementation. Its current grid should not be treated as a replacement for the launcher infrastructure needed for widgets, workspace persistence, drag-and-drop, folders, app lifecycle updates, and Android launcher integration.

## Upstream project assessment

Repository: https://github.com/LawnchairLauncher/lawnchair

Lawnchair is based on Android Launcher3 and includes the launcher infrastructure that Icon Studio would otherwise need to recreate. It is a full Android project, not a reusable single-file library. Its source tree contains Launcher3, Quickstep, Lawnchair-specific app code, Android framework compatibility modules, prebuilts, and Git submodules.

Two relevant upstream branches were checked:

### `16-dev`

- Based on Launcher3 from Android 16.
- Build configuration currently uses JDK 21, Gradle 9.9.3, Android Gradle Plugin 9.5.3, compile SDK 37 / Build Tools 37.
- Quickstep compatibility is configured for API 35–36.
- README explicitly describes this branch as in development and warns development builds may have issues.

### `15-dev`

- Based on Launcher3 from Android 15.
- Build configuration currently uses JDK 17, Gradle 9.3.0, Android Gradle Plugin 9.0.1, compile SDK 36 / Build Tools 36.1.
- Quickstep compatibility is configured for API 29–35, so API 36 devices would not receive its configured Quickstep integration.

### Initial direction

For an Android 16 phone, `16-dev` is the more relevant compatibility starting point, but it is not a stable drop-in dependency. The first local milestone must be an unmodified upstream build. Do not merge the current Icon Studio Android module into it until that build succeeds.

## Integration architecture

1. **Launcher core:** retain Lawnchair / Launcher3 as the native HOME application and preserve its upstream launcher lifecycle, workspace, app model, widget host, and package-change handling.
2. **Icon Studio native adapter:** add a small Kotlin/Java integration layer inside the launcher app. It should expose only supported operations and store Icon Studio preferences separately from launcher-critical state.
3. **Editor:** keep the existing Icon Studio web editor as a separate activity or feature entry point. Connect it to the native adapter through a validated bridge. Do not embed the full launcher UI in a WebView.
4. **Icon storage:** use a stable app-private mapping from package/activity identity to generated icon assets. Apply icons in the launcher model/UI without changing other launchers' original package icons.
5. **Wallpaper:** use Android's supported WallpaperManager flow with explicit user action and safe backup/restore handling.
6. **Widgets:** use the launcher's native AppWidgetHost / widget picker and lifecycle, not simulated HTML widgets.
7. **Notifications:** keep notification mockups/editor previews separate. A normal third-party launcher cannot recolor Android's system notification shade.

## Important licensing and attribution

Lawnchair's root source includes Apache License 2.0 terms and copyright notices. The repository also contains separately licensed components and dependencies. Before copying or redistributing source, preserve all upstream notices, include required license texts, mark modified files, and audit each included component's license. Do not assume every file in the repository has the same license.

## Required milestones

- [ ] Clone the upstream repository with its submodules and build its unmodified debug variant.
- [ ] Confirm the resulting launcher can be selected as the Android HOME app on the target phone.
- [ ] Create a dedicated Icon Studio integration branch/fork of the upstream project, preserving upstream history and notices.
- [ ] Add a minimal native adapter and a bridge contract; do not alter the visual design yet.
- [ ] Verify app discovery, app launching, custom launcher icons, wallpaper application, and widget hosting individually.
- [ ] Only after native tests pass, connect the existing Icon Studio editor and begin the appearance phase.

## Environment notes

The previous Icon Studio build used Gradle 8.14.3, Java 21, and a local Android SDK path. That setup does not prove the upstream Lawnchair 16 build is ready. The upstream wrapper and required SDK/build-tools versions must be allowed to install, and the first build may require a newer Android Gradle Plugin and Android SDK platform.

## Scope boundary

This document is a plan and compatibility assessment, not a claim that Lawnchair has already been integrated or that an APK has been built. Keep the existing `aesthetic-theme-studio` branch intact until the new native foundation has passed the first local build and device test.
