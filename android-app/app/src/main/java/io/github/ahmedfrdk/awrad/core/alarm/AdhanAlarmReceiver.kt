package io.github.ahmedfrdk.awrad.core.alarm

import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.PowerManager
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import dagger.hilt.android.AndroidEntryPoint
import io.github.ahmedfrdk.awrad.MainActivity
import io.github.ahmedfrdk.awrad.R
import io.github.ahmedfrdk.awrad.core.data.db.CustomReminderDao
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPreferencesDataStore
import io.github.ahmedfrdk.awrad.domain.prayer.AlarmKind
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import javax.inject.Inject

@AndroidEntryPoint
class AdhanAlarmReceiver : BroadcastReceiver() {

    @Inject lateinit var scheduler: AdhanAlarmScheduler
    @Inject lateinit var prefsDataStore: UserPreferencesDataStore
    @Inject lateinit var reminderDao: CustomReminderDao
    @Inject lateinit var directBootStore: DirectBootStore

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != ACTION_ALARM_FIRED) return

        val kindName = intent.getStringExtra(AdhanAlarmScheduler.EXTRA_KIND) ?: return
        val kind = AlarmKind.entries.firstOrNull { it.name == kindName } ?: return
        val title = intent.getStringExtra(AdhanAlarmScheduler.EXTRA_TITLE).orEmpty()
        val body = intent.getStringExtra(AdhanAlarmScheduler.EXTRA_BODY).orEmpty()
        val reminderId = intent.getIntExtra(AdhanAlarmScheduler.EXTRA_REMINDER_ID, -1)
        val payload = intent.getStringExtra(AdhanAlarmScheduler.EXTRA_PAYLOAD).orEmpty()

        val powerManager = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        val wakeLock = powerManager.newWakeLock(
            PowerManager.PARTIAL_WAKE_LOCK,
            "awrad:adhan_receiver"
        ).apply { acquire(30_000L) }

        val pendingResult = goAsync()
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

        scope.launch {
            try {
                NotificationChannels.ensureAll(context)
                val userManager = context.getSystemService(Context.USER_SERVICE) as android.os.UserManager
                val isUnlocked = userManager.isUserUnlocked
                val enabled = if (isUnlocked) {
                    prefsDataStore.current().notificationsEnabled
                } else {
                    directBootStore.getLastKnownEnabled()
                }

                // Test alarm bypasses master gate so user can always test diagnostics
                if (kind == AlarmKind.TEST_ADHAN || enabled) {
                    when (kind) {
                        AlarmKind.PRAYER_FULL_ADHAN,
                        AlarmKind.TEST_ADHAN -> {
                            val serviceIntent = Intent(context, AdhanPlaybackService::class.java).apply {
                                action = AdhanPlaybackService.ACTION_START_ADHAN
                                putExtra(AdhanPlaybackService.EXTRA_TITLE, title)
                                putExtra(AdhanPlaybackService.EXTRA_BODY, body)
                                putExtra(AdhanPlaybackService.EXTRA_IS_TEST, kind == AlarmKind.TEST_ADHAN)
                            }
                            ContextCompat.startForegroundService(context, serviceIntent)
                        }

                        AlarmKind.PRAYER_SILENT -> {
                            postSimpleNotification(
                                context = context,
                                channelId = NotificationChannels.PRAYER_SILENT,
                                notificationId = title.hashCode(),
                                title = title,
                                body = body,
                                payload = payload
                            )
                        }

                        AlarmKind.CUSTOM_REMINDER -> {
                            postSimpleNotification(
                                context = context,
                                channelId = NotificationChannels.CUSTOM_REMINDERS,
                                notificationId = 20_000 + reminderId.coerceAtLeast(0),
                                title = title,
                                body = body,
                                payload = payload
                            )
                            if (isUnlocked && reminderId >= 0) {
                                val reminder = reminderDao.getAll().firstOrNull { it.id == reminderId }
                                if (reminder != null && !reminder.repeatDaily) {
                                    reminderDao.setEnabled(reminderId, false)
                                }
                            }
                        }
                    }
                }

                // Replenish the 14-day rolling window after every real alarm
                if (kind != AlarmKind.TEST_ADHAN) {
                    if (isUnlocked) {
                        scheduler.rescheduleRollingWindow()
                        scheduler.ensurePeriodicRefreshWork()
                    } else {
                        scheduler.rescheduleFromDirectBoot()
                    }
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error handling fired alarm", e)
            } finally {
                if (wakeLock.isHeld) wakeLock.release()
                pendingResult.finish()
            }
        }
    }

    private fun postSimpleNotification(
        context: Context,
        channelId: String,
        notificationId: Int,
        title: String,
        body: String,
        payload: String
    ) {
        val openIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(EXTRA_OPEN_PAYLOAD, payload)
        }
        val pi = PendingIntent.getActivity(
            context,
            notificationId,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_notification_mosque)
            .setContentTitle(title)
            .setContentText(body)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .build()

        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(notificationId, notification)
    }

    companion object {
        private const val TAG = "AdhanAlarmReceiver"
        const val ACTION_ALARM_FIRED = "io.github.ahmedfrdk.awrad.ACTION_ALARM_FIRED"
        const val EXTRA_OPEN_PAYLOAD = "extra_open_payload"
    }
}
