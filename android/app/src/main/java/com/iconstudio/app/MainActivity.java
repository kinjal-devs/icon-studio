package com.iconstudio.app;

import android.app.Activity;
import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.content.SharedPreferences;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.List;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient.FileChooserParams;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Notification;
import android.graphics.Color;
import android.util.Base64;
import android.widget.Toast;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;

import java.io.File;
import java.io.FileOutputStream;
import android.os.ParcelFileDescriptor;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Collections;

public class MainActivity extends Activity {
    private WebView webView;
    private ValueCallback<Uri[]> fileChooserCallback;
    private static final int FILE_PICKER_REQUEST = 74;
    private SharedPreferences prefs;
    private static final String PREFS = "icon_studio_native";

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
        // Keep Android system bars outside the web content on edge-to-edge devices.
        getWindow().setStatusBarColor(Color.parseColor("#111016"));
        getWindow().setNavigationBarColor(Color.parseColor("#111016"));
        if (Build.VERSION.SDK_INT >= 21) {
            getWindow().getDecorView().setSystemUiVisibility(0);
        }
        webView = new WebView(this);
        webView.setOnApplyWindowInsetsListener((view, insets) -> {
            int topInset = 0;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.statusBars() | WindowInsets.Type.displayCutout());
                topInset = bars.top;
            } else {
                topInset = insets.getSystemWindowInsetTop();
            }
            view.setPadding(0, topInset, 0, 0);
            return insets;
        });
        setContentView(webView);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setAllowFileAccess(true);
        webView.getSettings().setAllowContentAccess(true);
        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(
                WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileChooserCallback != null) fileChooserCallback.onReceiveValue(null);
                fileChooserCallback = callback;
                // ACTION_GET_CONTENT hands image selection to the device's
                // installed Gallery/Photos app, which can browse the full library
                // and its albums rather than the narrow document-recents view.
                Intent picker = new Intent(Intent.ACTION_GET_CONTENT);
                picker.addCategory(Intent.CATEGORY_OPENABLE);
                picker.setType("image/*");
                picker.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try {
                    if (picker.resolveActivity(getPackageManager()) == null) {
                        picker = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                        picker.addCategory(Intent.CATEGORY_OPENABLE);
                        picker.setType("image/*");
                        picker.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    }
                    startActivityForResult(picker, FILE_PICKER_REQUEST);
                    return true;
                } catch (Exception error) {
                    fileChooserCallback = null;
                    callback.onReceiveValue(null);
                    Toast.makeText(MainActivity.this, "Could not open the photo picker", Toast.LENGTH_SHORT).show();
                    return false;
                }
            }
        });
        webView.addJavascriptInterface(new StudioBridge(this), "IconStudioNative");
        webView.loadUrl("file:///android_asset/index.html");
    }

    private class StudioBridge {
        private final Context context;
        StudioBridge(Context context) { this.context = context; }

        @JavascriptInterface public String openHomeSettings() {
            try {
                Intent intent = new Intent(android.provider.Settings.ACTION_HOME_SETTINGS);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(intent);
                return "Choose Icon Studio as your Home app in Android settings.";
            } catch (Exception e) {
                try {
                    Intent intent = new Intent(Intent.ACTION_MAIN);
                    intent.addCategory(Intent.CATEGORY_HOME);
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    context.startActivity(intent);
                    return "Choose Icon Studio from the Home app chooser.";
                } catch (Exception ignored) {
                    return "Open Android Settings, search for Default apps, then choose Home app.";
                }
            }
        }

        @JavascriptInterface public boolean isAvailable() { return true; }

        @JavascriptInterface public String getControlState() {
            try {
                JSONObject state = new JSONObject();
                state.put("master", prefs.getBoolean("master", true));
                state.put("icons", prefs.getBoolean("icons", true));
                state.put("widgets", prefs.getBoolean("widgets", true));
                state.put("notifications", prefs.getBoolean("notifications", true));
                state.put("wallpapers", prefs.getBoolean("wallpapers", true));
                return state.toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        @JavascriptInterface public void setMasterEnabled(boolean enabled) {
            prefs.edit().putBoolean("master", enabled).apply();
            if (!enabled) restoreWallpaper();
        }

        @JavascriptInterface public void setFeatureEnabled(String feature, boolean enabled) {
            if (!"icons".equals(feature) && !"wallpapers".equals(feature) &&
                !"widgets".equals(feature) && !"notifications".equals(feature)) return;
            prefs.edit().putBoolean(feature, enabled).apply();
            if ("wallpapers".equals(feature) && !enabled) restoreWallpaper();
        }

        @JavascriptInterface public boolean isFeatureEnabled(String feature) {
            return prefs.getBoolean("master", true) && prefs.getBoolean(feature, true);
        }

        @JavascriptInterface public String applyWallpaper(String dataUrl) {
            try {
                if (!prefs.getBoolean("master", true) || !prefs.getBoolean("wallpapers", true))
                    return "Feature is switched off";
                String encoded = dataUrl.substring(dataUrl.indexOf(',') + 1);
                byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
                if (bytes.length > 12 * 1024 * 1024) return "Image is too large (12 MB limit)";
                Bitmap bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                if (bitmap == null) return "Could not read that image";
                backupWallpaper();
                WallpaperManager.getInstance(context).setBitmap(bitmap);
                bitmap.recycle();
                return "Wallpaper applied. Your previous wallpaper was backed up.";
            } catch (Exception e) { return "Could not apply wallpaper: " + e.getMessage(); }
        }

        private void backupWallpaper() {
            // Keep the user's original wallpaper until the customisation is reverted.
            // Never replace it with another Icon Studio wallpaper.
            if (prefs.getBoolean("wallpaperBackup", false)) return;
            try {
                WallpaperManager manager = WallpaperManager.getInstance(context);
                if (Build.VERSION.SDK_INT >= 24) {
                    ParcelFileDescriptor descriptor = manager.getWallpaperFile(WallpaperManager.FLAG_SYSTEM);
                    if (descriptor != null) {
                        try (InputStream in = new FileInputStream(descriptor.getFileDescriptor())) {
                            File target = new File(context.getFilesDir(), "previous-wallpaper");
                            try (OutputStream out = new FileOutputStream(target)) {
                                byte[] buffer = new byte[8192]; int n;
                                while ((n = in.read(buffer)) > 0) out.write(buffer, 0, n);
                            }
                            prefs.edit().putBoolean("wallpaperBackup", true).apply();
                        } finally { descriptor.close(); }
                    }
                }
            } catch (Exception ignored) { }
        }

        @JavascriptInterface public String restoreWallpaper() {
            try {
                if (!prefs.getBoolean("wallpaperBackup", false)) return "No wallpaper backup is available";
                File file = new File(context.getFilesDir(), "previous-wallpaper");
                Bitmap bitmap = BitmapFactory.decodeFile(file.getAbsolutePath());
                if (bitmap == null) return "Could not read the wallpaper backup";
                WallpaperManager.getInstance(context).setBitmap(bitmap);
                bitmap.recycle();
                prefs.edit().putBoolean("wallpaperBackup", false).apply();
                // The original wallpaper is now back. A future customisation can
                // create a fresh backup of whatever wallpaper the user has then.
                if (file.exists()) file.delete();
                return "Your original phone wallpaper has been restored";
            } catch (Exception e) { return "Could not restore wallpaper: " + e.getMessage(); }
        }

        @JavascriptInterface public String createThemedShortcut(String label, String packageName, String iconDataUrl) {
            try {
                if (!prefs.getBoolean("master", true) || !prefs.getBoolean("icons", true))
                    return "Icon feature is switched off";
                if (Build.VERSION.SDK_INT < 26) return "Pinned shortcuts require Android 8 or newer";
                ShortcutManager manager = context.getSystemService(ShortcutManager.class);
                if (manager == null || !manager.isRequestPinShortcutSupported())
                    return "Your launcher does not support pinned shortcuts";
                Intent launch = context.getPackageManager().getLaunchIntentForPackage(packageName);
                if (launch == null) return "That app could not be found";
                String encoded = iconDataUrl.substring(iconDataUrl.indexOf(',') + 1);
                Bitmap bitmap = BitmapFactory.decodeByteArray(Base64.decode(encoded, Base64.DEFAULT), 0,
                    Base64.decode(encoded, Base64.DEFAULT).length);
                if (bitmap == null) return "Could not read the icon image";
                String id = "studio-" + packageName.replace('.', '-') + "-" + System.currentTimeMillis();
                ShortcutInfo shortcut = new ShortcutInfo.Builder(context, id)
                    .setShortLabel(label == null || label.trim().isEmpty() ? "Shortcut" : (label.trim().length() > 10 ? label.trim().substring(0, 10) : label.trim()))
                    .setIntent(launch).setIcon(Icon.createWithBitmap(bitmap)).build();
                manager.requestPinShortcut(shortcut, null);
                bitmap.recycle();
                return "Shortcut request sent. Confirm the pin request on your launcher.";
            } catch (Exception e) { return "Could not create shortcut: " + e.getMessage(); }
        }


        @JavascriptInterface public String saveLauncherTheme(String accent, String background, String panel, String ink, String soft, String notification) {
            try {
                // Validate every colour before persisting it for the native launcher.
                Color.parseColor(accent); Color.parseColor(background); Color.parseColor(panel);
                Color.parseColor(ink); Color.parseColor(soft); Color.parseColor(notification);
                prefs.edit()
                    .putString("launcherAccent", accent)
                    .putString("launcherBg", background)
                    .putString("launcherPanel", panel)
                    .putString("launcherInk", ink)
                    .putString("launcherSoft", soft)
                    .putString("launcherNotification", notification)
                    .apply();
                return "Theme saved. Icon Studio Home will use these colours when you return to it.";
            } catch (Exception e) {
                return "Could not save the launcher palette. Check the selected colours.";
            }
        }

        @JavascriptInterface public String saveWidgetDesign(String title, String subtitle, String backgroundColor, String textColor, String photoDataUrl) {
            try {
                if (!prefs.getBoolean("master", true) || !prefs.getBoolean("widgets", true))
                    return "Turn on Master Control and Widgets first.";
                int bg = Color.parseColor(backgroundColor == null ? "#292431" : backgroundColor);
                int fg = Color.parseColor(textColor == null ? "#F2EDF5" : textColor);
                String safeTitle = title == null || title.trim().isEmpty() ? "A little moment" : title.trim();
                String safeSubtitle = subtitle == null ? "Designed with Icon Studio" : subtitle.trim();
                if (photoDataUrl != null && photoDataUrl.startsWith("data:image/")) {
                    String encoded = photoDataUrl.substring(photoDataUrl.indexOf(',') + 1);
                    byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
                    if (bytes.length > 8 * 1024 * 1024) return "Widget photo is too large (8 MB limit).";
                    Bitmap bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                    if (bitmap == null) return "Could not read the widget photo.";
                    File target = new File(context.getFilesDir(), "studio-widget-photo.png");
                    try (FileOutputStream out = new FileOutputStream(target)) {
                        bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
                    }
                    bitmap.recycle();
                } else {
                    File oldPhoto = new File(context.getFilesDir(), "studio-widget-photo.png");
                    if (oldPhoto.exists()) oldPhoto.delete();
                }
                prefs.edit()
                    .putString("widgetTitle", safeTitle)
                    .putString("widgetSubtitle", safeSubtitle)
                    .putString("widgetBackground", String.format("#%06X", (0xFFFFFF & bg)))
                    .putString("widgetText", String.format("#%06X", (0xFFFFFF & fg)))
                    .apply();
                android.appwidget.AppWidgetManager manager = android.appwidget.AppWidgetManager.getInstance(context);
                int[] ids = manager.getAppWidgetIds(new ComponentName(context, StudioWidgetProvider.class));
                StudioWidgetProvider.updateWidgets(context, manager, ids);
                return "Native widget design saved. Add or reopen the Icon Studio widget to see it.";
            } catch (Exception e) {
                return "Could not save the Android widget: " + e.getMessage();
            }
        }

        @JavascriptInterface public String saveLauncherIcon(String packageName, String iconDataUrl) {
            try {
                if (!prefs.getBoolean("master", true) || !prefs.getBoolean("icons", true))
                    return "Turn on Master Control and App Icons first.";
                if (packageName == null || packageName.trim().isEmpty()) return "Choose an installed app first";
                if (iconDataUrl == null || !iconDataUrl.startsWith("data:image/")) return "Choose an icon image first";
                String encoded = iconDataUrl.substring(iconDataUrl.indexOf(',') + 1);
                byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
                if (bytes.length > 8 * 1024 * 1024) return "Icon image is too large";
                Bitmap bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                if (bitmap == null) return "Could not read this icon image";
                File folder = new File(context.getFilesDir(), "launcher-icons");
                if (!folder.exists() && !folder.mkdirs()) { bitmap.recycle(); return "Could not create icon storage"; }
                File target = new File(folder, packageName + ".png");
                try (FileOutputStream out = new FileOutputStream(target)) {
                    bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
                }
                bitmap.recycle();
                return "Icon saved. Reopen Icon Studio Home to see the updated icon.";
            } catch (Exception e) { return "Could not save launcher icon: " + e.getMessage(); }
        }

        @JavascriptInterface public String getLaunchableApps() {
            try {
                Intent intent = new Intent(Intent.ACTION_MAIN, null);
                intent.addCategory(Intent.CATEGORY_LAUNCHER);
                PackageManager pm = context.getPackageManager();
                List<ResolveInfo> activities = pm.queryIntentActivities(intent, 0);
                JSONArray apps = new JSONArray();
                java.util.Set<String> seen = new java.util.HashSet<>();
                for (ResolveInfo info : activities) {
                    if (info.activityInfo == null) continue;
                    String packageName = info.activityInfo.packageName;
                    if (packageName.equals(context.getPackageName()) || seen.contains(packageName)) continue;
                    seen.add(packageName);
                    JSONObject item = new JSONObject();
                    item.put("label", info.loadLabel(pm).toString());
                    item.put("packageName", packageName);
                    apps.put(item);
                }
                return apps.toString();
            } catch (Exception e) { return "[]"; }
        }

        @JavascriptInterface public String setWidgetPhoto(String dataUrl, String title, String backgroundColor) {
            try {
                if (!prefs.getBoolean("master", true) || !prefs.getBoolean("widgets", true))
                    return "Widget feature is switched off";
                String encoded = dataUrl.substring(dataUrl.indexOf(',') + 1);
                byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
                if (bytes.length > 8 * 1024 * 1024) return "Photo is too large for a home-screen widget";
                Bitmap bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                if (bitmap == null) return "Could not read that photo";
                File target = new File(context.getFilesDir(), "studio-widget-photo.png");
                try (FileOutputStream out = new FileOutputStream(target)) {
                    bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
                }
                bitmap.recycle();
                prefs.edit()
                    .putString("widgetTitle", title == null || title.trim().isEmpty() ? "A little moment" : title.trim())
                    .putString("widgetBackground", backgroundColor == null ? "#FFFDF9" : backgroundColor)
                    .apply();
                android.appwidget.AppWidgetManager manager = android.appwidget.AppWidgetManager.getInstance(context);
                int[] ids = manager.getAppWidgetIds(new ComponentName(context, StudioWidgetProvider.class));
                StudioWidgetProvider.updateWidgets(context, manager, ids);
                return "Photo saved for your Icon Studio home-screen widget.";
            } catch (Exception e) { return "Could not prepare photo widget: " + e.getMessage(); }
        }

        @JavascriptInterface public String requestStudioWidget() {
            try {
                if (!prefs.getBoolean("master", true) || !prefs.getBoolean("widgets", true))
                    return "Widget feature is switched off";
                if (Build.VERSION.SDK_INT < 26) return "Pinned widgets require Android 8 or newer";
                android.appwidget.AppWidgetManager manager = android.appwidget.AppWidgetManager.getInstance(context);
                ComponentName provider = new ComponentName(context, StudioWidgetProvider.class);
                if (!manager.isRequestPinAppWidgetSupported()) return "Your launcher does not support pinned widgets";
                manager.requestPinAppWidget(provider, null, null);
                return "Widget request sent. Confirm it on your home screen.";
            } catch (Exception e) { return "Could not add widget: " + e.getMessage(); }
        }

        @JavascriptInterface public void showStudioNotification(String title, String message, String accentColour) {
            try {
                if (!prefs.getBoolean("master", true) || !prefs.getBoolean("notifications", true)) return;
                if (Build.VERSION.SDK_INT >= 33 &&
                    context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    ((Activity) context).runOnUiThread(() ->
                        ((Activity) context).requestPermissions(
                            new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 73));
                    return;
                }
                NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
                String channel = "icon_studio_updates";
                if (Build.VERSION.SDK_INT >= 26) {
                    manager.createNotificationChannel(new NotificationChannel(channel, "Icon Studio", NotificationManager.IMPORTANCE_DEFAULT));
                }
                Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                    ? new Notification.Builder(context, channel) : new Notification.Builder(context);
                int accent = Color.parseColor(accentColour == null ? "#B58C7E" : accentColour);
                builder.setSmallIcon(android.R.drawable.ic_menu_gallery).setColor(accent)
                    .setContentTitle(title).setContentText(message).setAutoCancel(true);
                manager.notify((int) System.currentTimeMillis(), builder.build());
            } catch (Exception ignored) { }
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_PICKER_REQUEST) {
            if (fileChooserCallback != null) {
                Uri[] results = resultCode == RESULT_OK && data != null && data.getData() != null
                    ? new Uri[]{data.getData()} : null;
                fileChooserCallback.onReceiveValue(results);
                fileChooserCallback = null;
            }
        }
    }

    @Override protected void onDestroy() {
        if (fileChooserCallback != null) {
            fileChooserCallback.onReceiveValue(null);
            fileChooserCallback = null;
        }
        super.onDestroy();
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }
}
