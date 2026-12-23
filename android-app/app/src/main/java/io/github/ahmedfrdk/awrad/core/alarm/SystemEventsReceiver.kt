package io.github.ahmedfrdk.awrad.core.alarm

import android.app.AlarmManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.PowerManager
import android.util.Log
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import javax.inject.Inject

/**
 * Keeps the 14-day rolling Adhan window alive across reboot, locked boot,
 * time/timezone/DST shifts, app updates, and exact-alarm permission changes.
 */
@AndroidEntryPoint
class SystemEventsReceiver : BroadcastReceiver() {

    @Inject lateinit var scheduler: AdhanAlarmScheduler

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (action !in HANDLED_ACTIONS) return

        val powerManager = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        val wakeLock = powerManager.newWakeLock(
            PowerManager.PARTIAL_WAKE_LOCK,
            "awrad:system_events"
        ).apply { acquire(20_000L) }

        val pendingResult = goAsync()
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

        scope.launch {
            try {
                NotificationChannels.ensureAll(context)
                val userManager = context.getSystemService(Context.USER_SERVICE) as android.os.UserManager
                if (userManager.isUserUnlocked) {
                    Log.d(TAG, "System event received: $action — rebuilding rolling alarm window")
                    scheduler.rescheduleRollingWindow()
                    scheduler.ensurePeriodicRefreshWork()
                } else {
                    Log.d(TAG, "System event received while locked: $action — using DirectBoot store")
                    scheduler.rescheduleFromDirectBoot()
                }
                io.github.ahmedfrdk.awrad.feature.widget.AwradNextPrayerWidgetProvider.requestUpdate(context)
            } catch (e: Exception) {
                Log.e(TAG, "Failed to reschedule on $action", e)
            } finally {
                if (wakeLock.isHeld) wakeLock.release()
                pendingResult.finish()
            }
        }
    }

    companion object {
        private const val TAG = "SystemEventsReceiver"
        private val HANDLED_ACTIONS = setOf(
            Intent.ACTION_LOCKED_BOOT_COMPLETED,
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED
        )
    }
}
