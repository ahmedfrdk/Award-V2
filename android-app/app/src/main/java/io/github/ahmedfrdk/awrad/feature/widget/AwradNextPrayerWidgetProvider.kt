package io.github.ahmedfrdk.awrad.feature.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import io.github.ahmedfrdk.awrad.MainActivity
import io.github.ahmedfrdk.awrad.R
import io.github.ahmedfrdk.awrad.core.alarm.DirectBootStore
import io.github.ahmedfrdk.awrad.domain.prayer.HijriDateFormatter
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerScheduleCalculator
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

/**
 * Lightweight, zero-dependency offline 4x1 AppWidget displaying the Hijri date,
 * city, and next prayer time using the Direct Boot snapshot.
 */
class AwradNextPrayerWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val views = buildRemoteViews(context)
        for (id in appWidgetIds) {
            appWidgetManager.updateAppWidget(id, views)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_REFRESH) {
            refreshAll(context)
        }
    }

    companion object {
        private const val ACTION_REFRESH = "io.github.ahmedfrdk.awrad.action.REFRESH_WIDGET"

        fun requestUpdate(context: Context) {
            refreshAll(context)
        }

        private fun refreshAll(context: Context) {
            try {
                val manager = AppWidgetManager.getInstance(context)
                val component = ComponentName(context, AwradNextPrayerWidgetProvider::class.java)
                val ids = manager.getAppWidgetIds(component)
                if (ids.isEmpty()) return
                val views = buildRemoteViews(context)
                for (id in ids) {
                    manager.updateAppWidget(id, views)
                }
            } catch (_: Exception) {
                // Never crash caller receivers/schedulers if launcher widget host is unavailable.
            }
        }

        private fun buildRemoteViews(context: Context): RemoteViews {
            val views = RemoteViews(context.packageName, R.layout.widget_next_prayer)
            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingIntent = PendingIntent.getActivity(
                context,
                9101,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)

            val zoneId = ZoneId.systemDefault()
            val today = LocalDate.now(zoneId)
            val now = Instant.now()

            val snapshot = DirectBootStore(context).loadSnapshot()
            views.setTextViewText(
                R.id.widget_hijri,
                HijriDateFormatter.formatHijri(today, snapshot?.hijriOffsetDays ?: 0)
            )

            if (snapshot?.location == null) {
                views.setTextViewText(R.id.widget_city, context.getString(R.string.widget_set_city))
                views.setTextViewText(R.id.widget_prayer_name, context.getString(R.string.app_name))
                views.setTextViewText(R.id.widget_prayer_time, "")
                return views
            }

            val calculator = PrayerScheduleCalculator()
            val next = calculator.calculateNextPrayer(
                location = snapshot.location,
                now = now,
                zoneId = zoneId,
                methodOverride = snapshot.method,
                madhabOverride = snapshot.madhab,
                highLatOverride = snapshot.highLatRule,
                offsets = snapshot.offsets
            )
            val timeLabel = HijriDateFormatter.formatTime12Arabic(next.instant, zoneId)
            val prayerLabel = if (next.isTomorrow) {
                "${next.type.arabicName} (غداً)"
            } else {
                next.type.arabicName
            }

            views.setTextViewText(R.id.widget_city, snapshot.location.displayName)
            views.setTextViewText(R.id.widget_prayer_name, prayerLabel)
            views.setTextViewText(R.id.widget_prayer_time, timeLabel)
            return views
        }
    }
}
