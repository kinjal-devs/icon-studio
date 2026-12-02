package com.iconstudio.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

public class StudioWidgetProvider extends AppWidgetProvider {
    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.studio_widget);
            views.setTextViewText(R.id.widget_title, "A little space to make it yours");
            views.setTextViewText(R.id.widget_subtitle, "Designed with Icon Studio");
            manager.updateAppWidget(id, views);
        }
    }
}
