package com.iconstudio.app;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.content.pm.PackageManager;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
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

/** Minimal native home screen: shows launchable apps and overlays saved custom icon art. */
public class LauncherActivity extends Activity {
    private int dp(float value) { return (int)(value * getResources().getDisplayMetrics().density + .5f); }
    private TextView text(String value, int size, int color) {
        TextView t = new TextView(this); t.setText(value); t.setTextSize(size);
        t.setTextColor(color); return t;
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(17,16,22));
        getWindow().setNavigationBarColor(Color.rgb(17,16,22));
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(18), dp(22), dp(18), dp(12));
        root.setBackgroundColor(Color.rgb(17,16,22));
        TextView title = text("Icon Studio", 25, Color.rgb(245,237,247));
        title.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        root.addView(title);
        TextView subtitle = text("Your apps, your aesthetic.", 13, Color.rgb(177,165,187));
        LinearLayout.LayoutParams subLp = new LinearLayout.LayoutParams(-1, -2);
        subLp.bottomMargin = dp(16); root.addView(subtitle, subLp);
        TextView customize = text("✦  Customize app icons", 14, Color.rgb(235,211,244));
        customize.setGravity(Gravity.CENTER);
        customize.setBackgroundColor(Color.rgb(48,38,56));
        customize.setPadding(dp(14), dp(13), dp(14), dp(13));
        root.addView(customize, new LinearLayout.LayoutParams(-1, -2));
        customize.setOnClickListener(v -> startActivity(new Intent(this, MainActivity.class)));

        ScrollView scroll = new ScrollView(this);
        GridLayout grid = new GridLayout(this);
        grid.setColumnCount(4);
        grid.setUseDefaultMargins(false);
        grid.setPadding(0, dp(18), 0, dp(18));
        List<ResolveInfo> apps = new ArrayList<>();
        Intent query = new Intent(Intent.ACTION_MAIN, null);
        query.addCategory(Intent.CATEGORY_LAUNCHER);
        for (ResolveInfo info : getPackageManager().queryIntentActivities(query, 0)) {
            if (info.activityInfo != null && !info.activityInfo.packageName.equals(getPackageName())) apps.add(info);
        }
        Collections.sort(apps, Comparator.comparing(a -> a.loadLabel(getPackageManager()).toString().toLowerCase()));
        for (ResolveInfo info : apps) {
            final String pkg = info.activityInfo.packageName;
            LinearLayout tile = new LinearLayout(this);
            tile.setOrientation(LinearLayout.VERTICAL);
            tile.setGravity(Gravity.CENTER);
            tile.setPadding(dp(4), dp(10), dp(4), dp(10));
            ImageView icon = new ImageView(this);
            File custom = new File(new File(getFilesDir(), "launcher-icons"), pkg + ".png");
            if (custom.exists()) icon.setImageBitmap(BitmapFactory.decodeFile(custom.getAbsolutePath()));
            else icon.setImageDrawable(info.loadIcon(getPackageManager()));
            LinearLayout.LayoutParams iconLp = new LinearLayout.LayoutParams(dp(54), dp(54));
            tile.addView(icon, iconLp);
            TextView label = text(info.loadLabel(getPackageManager()).toString(), 11, Color.rgb(242,237,245));
            label.setGravity(Gravity.CENTER);
            label.setMaxLines(2);
            LinearLayout.LayoutParams labelLp = new LinearLayout.LayoutParams(-1, -2);
            labelLp.topMargin = dp(6); tile.addView(label, labelLp);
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
        setContentView(root);
    }
}