package com.iconstudio.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.widget.RemoteViews;
import java.io.File;

public class StudioWidgetProvider extends AppWidgetProvider {
    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        updateWidgets(context, manager, ids);
    }

    public static void updateWidgets(Context context, AppWidgetManager manager, int[] ids) {
        File photoFile = new File(context.getFilesDir(), "studio-widget-photo.png");
        Bitmap photo = photoFile.exists() ? BitmapFactory.decodeFile(photoFile.getAbsolutePath()) : null;
        String title = context.getSharedPreferences("icon_studio_native", Context.MODE_PRIVATE)
            .getString("widgetTitle", "A little space to make it yours");
        String subtitle = context.getSharedPreferences("icon_studio_native", Context.MODE_PRIVATE)
            .getString("widgetSubtitle", "Designed with Icon Studio");
        String background = context.getSharedPreferences("icon_studio_native", Context.MODE_PRIVATE)
            .getString("widgetBackground", "#292431");
        String textColour = context.getSharedPreferences("icon_studio_native", Context.MODE_PRIVATE)
            .getString("widgetText", "#F2EDF5");
        int bg;
        try { bg = Color.parseColor(background); } catch (Exception ignored) { bg = Color.parseColor("#FFFDF9"); }

        for (int id : ids) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.studio_widget);
            views.setTextViewText(R.id.widget_title, title);
            int fg;
            try { fg = Color.parseColor(textColour); } catch (Exception ignored) { fg = Color.WHITE; }
            views.setTextViewText(R.id.widget_subtitle, subtitle);
            views.setTextColor(R.id.widget_title, fg);
            views.setTextColor(R.id.widget_subtitle, fg);
            views.setInt(R.id.widget_root, "setBackgroundColor", bg);
            if (photo != null) {
                views.setImageViewBitmap(R.id.widget_photo, photo);
                views.setViewVisibility(R.id.widget_photo, android.view.View.VISIBLE);
            } else {
                views.setViewVisibility(R.id.widget_photo, android.view.View.GONE);
            }
            manager.updateAppWidget(id, views);
        }
        if (photo != null) photo.recycle();
    }
}