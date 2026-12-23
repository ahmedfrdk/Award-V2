package io.github.ahmedfrdk.awrad.core.alarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import io.github.ahmedfrdk.awrad.R

object NotificationChannels {
    const val ADHAN_ALARM = "awrad_adhan_alarm_v1"
    const val PRAYER_SILENT = "awrad_prayer_silent_v1"
    const val CUSTOM_REMINDERS = "awrad_custom_reminders_v1"
    const val ADHAN_PLAYBACK = "awrad_adhan_playback_v1"

    fun ensureAll(context: Context) {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        val alarmAudio = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()

        val adhanChannel = NotificationChannel(
            ADHAN_ALARM,
            context.getString(R.string.channel_adhan_name),
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = context.getString(R.string.channel_adhan_desc)
            enableVibration(true)
            setSound(null, alarmAudio) // Audio is played directly by AdhanPlaybackService for clean stop control.
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            setBypassDnd(true)
        }

        val silentChannel = NotificationChannel(
            PRAYER_SILENT,
            context.getString(R.string.channel_prayer_silent_name),
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = context.getString(R.string.channel_prayer_silent_desc)
            setSound(null, null)
            enableVibration(false)
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }

        val remindersChannel = NotificationChannel(
            CUSTOM_REMINDERS,
            context.getString(R.string.channel_reminders_name),
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = context.getString(R.string.channel_reminders_desc)
            enableVibration(true)
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }

        val playbackChannel = NotificationChannel(
            ADHAN_PLAYBACK,
            context.getString(R.string.channel_playback_name),
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = context.getString(R.string.channel_playback_desc)
            setSound(null, null)
            enableVibration(false)
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }

        manager.createNotificationChannels(
            listOf(adhanChannel, silentChannel, remindersChannel, playbackChannel)
        )
    }
}
