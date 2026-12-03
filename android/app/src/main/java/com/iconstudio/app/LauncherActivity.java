package com.iconstudio.app;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.widget.EditText;
import android.widget.GridLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import java.io.File;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

public class LauncherActivity extends Activity {
    private int dp(float value) { return (int)(value * getResources().getDisplayMetrics().density + .5f); }
    private TextView text(String value, int size, int color) {
        TextView t = new TextView(this); t.setText(value); t.setTextSize(size);
        t.setTextColor(color); return t;
    }
    private int colour(String key, String fallback) {
        try { return Color.parseColor(getSharedPreferences("icon_studio_native", MODE_PRIVATE).getString(key, fallback)); }
        catch (Exception ignored) { return Color.parseColor(fallback); }
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        renderHome();
    }

    @Override protected void onResume() {
        super.onResume();
        // Re-read saved palette and icon files whenever the user returns from Icon Studio.
        if (hasRendered) renderHome();
        hasRendered = true;
    }
    private boolean hasRendered = false;

    private void renderHome() {
        final int background = colour("launcherBg", "#111016");
        final int panel = colour("launcherPanel", "#292431");
        final int accent = colour("launcherAccent", "#C49BD0");
        final int ink = colour("launcherInk", "#F2EDF5");

        getWindow().setStatusBarColor(background);
        getWindow().setNavigationBarColor(background);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(18), dp(22), dp(18), dp(12));
        root.setBackgroundColor(background);

        LinearLayout heading = new LinearLayout(this);
        heading.setOrientation(LinearLayout.HORIZONTAL);
        heading.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout titleGroup = new LinearLayout(this);
        titleGroup.setOrientation(LinearLayout.VERTICAL);
        TextView title = text("Icon Studio", 25, ink);
        title.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        titleGroup.addView(title);
        TextView subtitle = text("Your apps, your aesthetic.", 13, accent);
        LinearLayout.LayoutParams subLp = new LinearLayout.LayoutParams(-1, -2);
        subLp.topMargin = dp(3);
        titleGroup.addView(subtitle, subLp);
        heading.addView(titleGroup, new LinearLayout.LayoutParams(0, -2, 1f));

        TextView customize = text("✦  Theme", 13, ink);
        customize.setGravity(Gravity.CENTER);
        customize.setBackgroundColor(panel);
        customize.setPadding(dp(13), dp(12), dp(13), dp(12));
        heading.addView(customize);
        customize.setOnClickListener(v -> startActivity(new Intent(this, MainActivity.class)));
        root.addView(heading);

        EditText search = new EditText(this);
        search.setSingleLine(true);
        search.setTextSize(14);
        search.setTextColor(ink);
        search.setHintTextColor(Color.GRAY);
        search.setHint("Search apps");
        search.setBackgroundColor(panel);
        search.setPadding(dp(14), 0, dp(14), 0);
        LinearLayout.LayoutParams searchLp = new LinearLayout.LayoutParams(-1, dp(48));
        searchLp.topMargin = dp(18);
        root.addView(search, searchLp);

        TextView count = text("Apps", 12, accent);
        LinearLayout.LayoutParams countLp = new LinearLayout.LayoutParams(-1, -2);
        countLp.topMargin = dp(14);
        root.addView(count, countLp);

        ScrollView scroll = new ScrollView(this);
        GridLayout grid = new GridLayout(this);
        grid.setColumnCount(4);
        grid.setUseDefaultMargins(false);
        grid.setPadding(0, dp(8), 0, dp(18));
        List<ResolveInfo> apps = new ArrayList<>();
        Intent query = new Intent(Intent.ACTION_MAIN, null);
        query.addCategory(Intent.CATEGORY_LAUNCHER);
        for (ResolveInfo info : getPackageManager().queryIntentActivities(query, 0)) {
            if (info.activityInfo != null && !info.activityInfo.packageName.equals(getPackageName())) apps.add(info);
        }
        Collections.sort(apps, Comparator.comparing(a -> a.loadLabel(getPackageManager()).toString().toLowerCase(Locale.ROOT)));

        for (ResolveInfo info : apps) {
            final String pkg = info.activityInfo.packageName;
            LinearLayout tile = new LinearLayout(this);
            tile.setOrientation(LinearLayout.VERTICAL);
            tile.setGravity(Gravity.CENTER);
            tile.setPadding(dp(4), dp(10), dp(4), dp(10));
            tile.setTag(info.loadLabel(getPackageManager()).toString().toLowerCase(Locale.ROOT));
            ImageView icon = new ImageView(this);
            android.content.SharedPreferences controlPrefs =
                getSharedPreferences("icon_studio_native", MODE_PRIVATE);
            boolean customIconsEnabled =
                controlPrefs.getBoolean("master", true) &&
                controlPrefs.getBoolean("icons", true);
            File custom = new File(new File(getFilesDir(), "launcher-icons"), pkg + ".png");
            android.graphics.Bitmap customBitmap =
                customIconsEnabled && custom.exists()
                    ? BitmapFactory.decodeFile(custom.getAbsolutePath())
                    : null;
            if (customBitmap != null) {
                icon.setImageBitmap(customBitmap);
            } else {
                // The original PackageManager icon is never modified or overwritten.
                icon.setImageDrawable(info.loadIcon(getPackageManager()));
            }
            LinearLayout.LayoutParams iconLp = new LinearLayout.LayoutParams(dp(54), dp(54));
            tile.addView(icon, iconLp);
            TextView label = text(info.loadLabel(getPackageManager()).toString(), 11, ink);
            label.setGravity(Gravity.CENTER);
            label.setMaxLines(2);
            LinearLayout.LayoutParams labelLp = new LinearLayout.LayoutParams(-1, -2);
            labelLp.topMargin = dp(6);
            tile.addView(label, labelLp);
            GridLayout.LayoutParams cell = new GridLayout.LayoutParams();
            cell.width = 0; cell.height = -2; cell.columnSpec = GridLayout.spec(GridLayout.UNDEFINED, 1f);
            grid.addView(tile, cell);
            tile.setOnClickListener(v -> {
                Intent launch = getPackageManager().getLaunchIntentForPackage(pkg);
                if (launch != null) startActivity(launch);
                else Toast.makeText(this, "App could not be opened", Toast.LENGTH_SHORT).show();
            });
            tile.setOnLongClickListener(v -> {
                startActivity(new Intent(this, MainActivity.class));
                Toast.makeText(this, "Choose this app in App Icons to customise it.", Toast.LENGTH_SHORT).show();
                return true;
            });
        }
        scroll.addView(grid);
        root.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1f));
        count.setText(apps.size() + " apps");
        search.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) { }
            @Override public void onTextChanged(CharSequence s, int start, int before, int countChanged) {
                String term = s.toString().trim().toLowerCase(Locale.ROOT);
                int visible = 0;
                for (int i = 0; i < grid.getChildCount(); i++) {
                    View child = grid.getChildAt(i);
                    boolean match = String.valueOf(child.getTag()).contains(term);
                    child.setVisibility(match ? View.VISIBLE : View.GONE);
                    if (match) visible++;
                }
                count.setText(visible + " of " + apps.size() + " apps");
            }
            @Override public void afterTextChanged(Editable s) { }
        });

        TextView footer = text("Long-press an app to customise its icon", 11, accent);
        footer.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams footerLp = new LinearLayout.LayoutParams(-1, -2);
        footerLp.topMargin = dp(8);
        root.addView(footer, footerLp);
        setContentView(root);
    }
}