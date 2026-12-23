# Room entities, DAOs, and FTS4 tables
-keep class * extends androidx.room.RoomDatabase
-keep class io.github.ahmedfrdk.awrad.core.data.db.** { *; }
-dontwarn androidx.room.**

# Batoul Apps Adhan astronomical models
-keep class com.batoulapps.adhan.** { *; }

# Hilt / WorkManager
-dontwarn dagger.hilt.**
-keep class io.github.ahmedfrdk.awrad.core.alarm.RescheduleAlarmsWorker { *; }

# Media3 ExoPlayer & MediaSession
-dontwarn androidx.media3.**
-keep class io.github.ahmedfrdk.awrad.core.audio.QuranAudioService { *; }

# Exported receivers, services, and AppWidgetProvider
-keep class io.github.ahmedfrdk.awrad.core.alarm.AdhanAlarmReceiver { *; }
-keep class io.github.ahmedfrdk.awrad.core.alarm.SystemEventsReceiver { *; }
-keep class io.github.ahmedfrdk.awrad.core.alarm.AdhanPlaybackService { *; }
-keep class io.github.ahmedfrdk.awrad.feature.widget.AwradNextPrayerWidgetProvider { *; }
-keep class io.github.ahmedfrdk.awrad.feature.prayer.FullScreenAlarmActivity { *; }
