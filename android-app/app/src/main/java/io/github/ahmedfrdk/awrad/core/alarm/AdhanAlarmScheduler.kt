package io.github.ahmedfrdk.awrad.core.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import dagger.hilt.android.qualifiers.ApplicationContext
import io.github.ahmedfrdk.awrad.MainActivity
import io.github.ahmedfrdk.awrad.core.data.db.CustomReminderDao
import io.github.ahmedfrdk.awrad.core.data.db.ScheduledAlarmDao
import io.github.ahmedfrdk.awrad.core.data.db.ScheduledAlarmEntity
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPreferencesDataStore
import io.github.ahmedfrdk.awrad.domain.prayer.AdhanPlanBuilder
import io.github.ahmedfrdk.awrad.domain.prayer.AlarmKind
import io.github.ahmedfrdk.awrad.domain.prayer.AlarmPlanItem
import io.github.ahmedfrdk.awrad.domain.prayer.AlarmSettingsSnapshot
import io.github.ahmedfrdk.awrad.domain.prayer.CustomReminder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.time.Instant
import java.time.ZoneId
import java.util.concurrent.TimeUnit
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class AdhanAlarmScheduler @Inject constructor(
    @ApplicationContext private val context: Context,
    private val alarmManager: AlarmManager,
    private val planBuilder: AdhanPlanBuilder,
    private val prefsDataStore: UserPreferencesDataStore,
    private val reminderDao: CustomReminderDao,
    private val scheduledAlarmDao: ScheduledAlarmDao,
    private val directBootStore: DirectBootStore
) {
    /**
     * Rebuilds and commits the 14-day rolling alarm window.
     * Cancels stale alarms cleanly first, persists new alarms in Room & DirectBootStore,
     * and uses AlarmManager.setAlarmClock() for full Adhan alarms so Doze cannot delay them.
     */
    suspend fun rescheduleRollingWindow(
        now: Instant = Instant.now(),
        zoneId: ZoneId = ZoneId.systemDefault()
    ): Int = withContext(Dispatchers.IO) {
        val prefs = prefsDataStore.current()
        val reminders = reminderDao.getAll().map {
            CustomReminder(
                id = it.id,
                title = it.title,
                hour = it.hour,
                minute = it.minute,
                repeatDaily = it.repeatDaily,
                isEnabled = it.isEnabled,
                payload = it.payload
            )
        }

        // Keep Direct Boot mirror up to date
        directBootStore.saveSnapshot(
            notificationsEnabled = prefs.notificationsEnabled,
            location = prefs.location,
            method = prefs.method,
            madhab = prefs.madhab,
            highLatRule = prefs.highLatRule,
            offsets = prefs.offsets,
            modes = prefs.prayerModes,
            selectedAdhanKey = prefs.selectedAdhanKey
        )

        // Cancel previously scheduled alarms (from both Room and Direct Boot fallback)
        val staleCodes = (scheduledAlarmDao.getAll().map { it.requestCode } +
            directBootStore.getSavedRequestCodes()).toSet()
        for (code in staleCodes) {
            cancelPendingIntent(code)
        }

        val snapshot = AlarmSettingsSnapshot(
            notificationsEnabled = prefs.notificationsEnabled,
            location = prefs.location,
            method = prefs.method,
            madhab = prefs.madhab,
            highLatRule = prefs.highLatRule,
            offsets = prefs.offsets,
            prayerModes = prefs.prayerModes,
            customReminders = reminders,
            hijriOffsetDays = prefs.hijriOffsetDays,
            selectedAdhanKey = prefs.selectedAdhanKey
        )

        val plan = planBuilder.buildPlan(snapshot, now, zoneId)
        val canExact = canScheduleExact()
        val scheduledEntities = mutableListOf<ScheduledAlarmEntity>()

        for (item in plan) {
            scheduleItem(item, canExact)
            scheduledEntities.add(
                ScheduledAlarmEntity(
                    requestCode = item.requestCode,
                    triggerAtMillis = item.triggerAtMillis,
                    kind = item.kind.name,
                    title = item.title,
                    body = item.body,
                    prayerKey = item.prayerType?.key,
                    reminderId = item.reminderId,
                    payload = item.payload
                )
            )
        }

        scheduledAlarmDao.clearAll()
        if (scheduledEntities.isNotEmpty()) {
            scheduledAlarmDao.insertAll(scheduledEntities)
        }
        directBootStore.saveActiveRequestCodes(scheduledEntities.map { it.requestCode })
        prefsDataStore.setLastAlarmRefreshMillis(now.toEpochMilli())

        Log.d(TAG, "Scheduled ${scheduledEntities.size} rolling alarms (exact=$canExact)")
        scheduledEntities.size
    }

    /**
     * Reschedules prayer alarms using only device-protected DirectBootStore.
     * Safe to invoke during LOCKED_BOOT_COMPLETED before credential-encrypted storage is unlocked.
     */
    fun rescheduleFromDirectBoot(
        now: Instant = Instant.now(),
        zoneId: ZoneId = ZoneId.systemDefault()
    ): Int {
        val snapshot = directBootStore.loadSnapshot() ?: return 0
        for (code in directBootStore.getSavedRequestCodes()) {
            cancelPendingIntent(code)
        }
        val plan = planBuilder.buildPlan(snapshot, now, zoneId)
        val canExact = canScheduleExact()
        for (item in plan) {
            scheduleItem(item, canExact)
        }
        directBootStore.saveActiveRequestCodes(plan.map { it.requestCode })
        Log.d(TAG, "DirectBoot scheduled ${plan.size} prayer alarms (exact=$canExact)")
        return plan.size
    }

    /** Schedules a diagnostic test Adhan alarm N seconds from now. */
    fun scheduleTestAdhan(delaySeconds: Int = 30) {
        val triggerAt = System.currentTimeMillis() + delaySeconds * 1000L
        val item = AlarmPlanItem(
            requestCode = AdhanPlanBuilder.TEST_ALARM_REQUEST_CODE,
            triggerAtMillis = triggerAt,
            kind = AlarmKind.TEST_ADHAN,
            title = "اختبار الأذان",
            body = "تم تشغيل منبه الاختبار بنجاح",
            prayerType = null,
            reminderId = null,
            payload = "TEST"
        )
        scheduleItem(item, canScheduleExact())
    }

    fun cancelTestAdhan() {
        cancelPendingIntent(AdhanPlanBuilder.TEST_ALARM_REQUEST_CODE)
    }

    /** Registers the 12-hour WorkManager safety-net job that keeps the 14-day queue full. */
    fun ensurePeriodicRefreshWork() {
        val workRequest = PeriodicWorkRequestBuilder<RescheduleAlarmsWorker>(
            12, TimeUnit.HOURS,
            1, TimeUnit.HOURS
        ).build()

        WorkManager.getInstance(context).enqueueUniquePeriodicWork(
            UNIQUE_WORK_NAME,
            ExistingPeriodicWorkPolicy.KEEP,
            workRequest
        )
    }

    fun canScheduleExact(): Boolean =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            alarmManager.canScheduleExactAlarms()
        } else {
            true
        }

    private fun scheduleItem(item: AlarmPlanItem, canExact: Boolean) {
        val triggerIntent = Intent(context, AdhanAlarmReceiver::class.java).apply {
            action = AdhanAlarmReceiver.ACTION_ALARM_FIRED
            putExtra(EXTRA_REQUEST_CODE, item.requestCode)
            putExtra(EXTRA_KIND, item.kind.name)
            putExtra(EXTRA_TITLE, item.title)
            putExtra(EXTRA_BODY, item.body)
            putExtra(EXTRA_REMINDER_ID, item.reminderId ?: -1)
            putExtra(EXTRA_PAYLOAD, item.payload)
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            item.requestCode,
            triggerIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        try {
            if (item.kind == AlarmKind.PRAYER_FULL_ADHAN || item.kind == AlarmKind.TEST_ADHAN) {
                if (canExact) {
                    val showIntent = PendingIntent.getActivity(
                        context,
                        item.requestCode,
                        Intent(context, MainActivity::class.java),
                        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                    )
                    alarmManager.setAlarmClock(
                        AlarmManager.AlarmClockInfo(item.triggerAtMillis, showIntent),
                        pendingIntent
                    )
                } else {
                    alarmManager.setAndAllowWhileIdle(
                        AlarmManager.RTC_WAKEUP,
                        item.triggerAtMillis,
                        pendingIntent
                    )
                }
            } else {
                if (canExact) {
                    alarmManager.setExactAndAllowWhileIdle(
                        AlarmManager.RTC_WAKEUP,
                        item.triggerAtMillis,
                        pendingIntent
                    )
                } else {
                    alarmManager.setAndAllowWhileIdle(
                        AlarmManager.RTC_WAKEUP,
                        item.triggerAtMillis,
                        pendingIntent
                    )
                }
            }
        } catch (se: SecurityException) {
            Log.w(TAG, "Exact alarm denied, falling back to inexact alarm", se)
            alarmManager.setAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,
                item.triggerAtMillis,
                pendingIntent
            )
        }
    }

    private fun cancelPendingIntent(requestCode: Int) {
        val intent = Intent(context, AdhanAlarmReceiver::class.java).apply {
            action = AdhanAlarmReceiver.ACTION_ALARM_FIRED
        }
        val pi = PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        if (pi != null) {
            alarmManager.cancel(pi)
            pi.cancel()
        }
    }

    companion object {
        private const val TAG = "AdhanAlarmScheduler"
        const val UNIQUE_WORK_NAME = "awrad_rolling_alarm_refresh"
        const val EXTRA_REQUEST_CODE = "extra_request_code"
        const val EXTRA_KIND = "extra_kind"
        const val EXTRA_TITLE = "extra_title"
        const val EXTRA_BODY = "extra_body"
        const val EXTRA_REMINDER_ID = "extra_reminder_id"
        const val EXTRA_PAYLOAD = "extra_payload"
    }
}
