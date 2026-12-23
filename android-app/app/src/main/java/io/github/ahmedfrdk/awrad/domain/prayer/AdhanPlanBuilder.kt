package io.github.ahmedfrdk.awrad.domain.prayer

import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId

/**
 * Pure planner that generates a deterministic rolling alarm queue.
 * - Keeps scheduled alarms well under Android's 500-alarm system limit.
 * - Respects the global master notification switch WITHOUT mutating per-prayer settings.
 * - Produces unique, stable requestCodes per date/prayer so re-scheduling is idempotent.
 */
class AdhanPlanBuilder(
    private val calculator: PrayerScheduleCalculator
) {
    fun buildPlan(
        settings: AlarmSettingsSnapshot,
        now: Instant,
        zoneId: ZoneId,
        horizonDays: Int = DEFAULT_HORIZON_DAYS
    ): List<AlarmPlanItem> {
        // Non-destructive master gate: return empty plan without changing saved preferences.
        if (!settings.notificationsEnabled) return emptyList()

        val safeHorizon = horizonDays.coerceIn(1, MAX_HORIZON_DAYS)
        val today = now.atZone(zoneId).toLocalDate()
        val plan = mutableListOf<AlarmPlanItem>()

        // 1) Rolling prayer alarms (14 days x up to 6 prayers = <= 84 alarms)
        val location = settings.location
        if (location != null) {
            for (dayOffset in 0 until safeHorizon) {
                val targetDate = today.plusDays(dayOffset.toLong())
                val schedule = calculator.calculateDay(
                    location = location,
                    date = targetDate,
                    methodOverride = settings.method,
                    madhabOverride = settings.madhab,
                    highLatOverride = settings.highLatRule,
                    offsets = settings.offsets
                )
                for (entry in schedule.entries) {
                    val mode = settings.modeFor(entry.type)
                    if (mode == PrayerAlertMode.OFF) continue
                    if (!entry.instant.isAfter(now)) continue

                    val kind = when (mode) {
                        PrayerAlertMode.FULL_ADHAN -> AlarmKind.PRAYER_FULL_ADHAN
                        PrayerAlertMode.SILENT_NOTIFICATION -> AlarmKind.PRAYER_SILENT
                        PrayerAlertMode.OFF -> continue
                    }
                    val body = if (entry.type == PrayerType.SUNRISE) {
                        "حان الآن وقت الشروق"
                    } else {
                        "حان الآن موعد صلاة ${entry.type.arabicName}"
                    }

                    plan.add(
                        AlarmPlanItem(
                            requestCode = prayerRequestCode(targetDate, entry.type),
                            triggerAtMillis = entry.instant.toEpochMilli(),
                            kind = kind,
                            title = entry.type.arabicName,
                            body = body,
                            prayerType = entry.type,
                            reminderId = null,
                            payload = entry.type.key
                        )
                    )
                }
            }
        }

        // 2) Custom daily & one-time reminders
        for (reminder in settings.customReminders) {
            if (!reminder.isEnabled) continue
            val time = LocalTime.of(
                reminder.hour.coerceIn(0, 23),
                reminder.minute.coerceIn(0, 59)
            )
            if (reminder.repeatDaily) {
                for (dayOffset in 0 until safeHorizon) {
                    val targetDate = today.plusDays(dayOffset.toLong())
                    val trigger = targetDate.atTime(time).atZone(zoneId).toInstant()
                    if (!trigger.isAfter(now)) continue
                    plan.add(
                        AlarmPlanItem(
                            requestCode = reminderRequestCode(reminder.id, targetDate),
                            triggerAtMillis = trigger.toEpochMilli(),
                            kind = AlarmKind.CUSTOM_REMINDER,
                            title = reminder.title,
                            body = "حان الآن موعد ${reminder.title}",
                            prayerType = null,
                            reminderId = reminder.id,
                            payload = reminder.payload
                        )
                    )
                }
            } else {
                var targetDate = today
                var trigger = targetDate.atTime(time).atZone(zoneId).toInstant()
                if (!trigger.isAfter(now)) {
                    targetDate = today.plusDays(1)
                    trigger = targetDate.atTime(time).atZone(zoneId).toInstant()
                }
                plan.add(
                    AlarmPlanItem(
                        requestCode = reminderRequestCode(reminder.id, targetDate),
                        triggerAtMillis = trigger.toEpochMilli(),
                        kind = AlarmKind.CUSTOM_REMINDER,
                        title = reminder.title,
                        body = "حان الآن موعد ${reminder.title}",
                        prayerType = null,
                        reminderId = reminder.id,
                        payload = reminder.payload
                    )
                )
            }
        }

        return plan
            .sortedBy { it.triggerAtMillis }
            .take(MAX_TOTAL_ALARMS)
    }

    companion object {
        const val DEFAULT_HORIZON_DAYS = 14
        const val MAX_HORIZON_DAYS = 30
        /** Conservative safety cap well below Android's 500-alarm per-app ceiling. */
        const val MAX_TOTAL_ALARMS = 200
        const val TEST_ALARM_REQUEST_CODE = 999_001

        fun prayerRequestCode(date: LocalDate, type: PrayerType): Int {
            // Range: 100_000 .. ~900_000 (unique per day-of-year & year parity)
            val dateBucket = (date.year % 10) * 400 + date.dayOfYear
            return 100_000 + dateBucket * 10 + type.sortOrder
        }

        fun reminderRequestCode(reminderId: Int, date: LocalDate): Int {
            val safeId = (reminderId and 0x0FFF)
            val dateBucket = (date.dayOfYear % 370)
            return 500_000 + safeId * 400 + dateBucket
        }
    }
}
