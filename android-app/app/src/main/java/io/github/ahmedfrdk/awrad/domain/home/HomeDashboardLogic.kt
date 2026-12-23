package io.github.ahmedfrdk.awrad.domain.home

import io.github.ahmedfrdk.awrad.domain.prayer.DailyPrayerSchedule
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerType
import java.time.DayOfWeek
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

object HomeDashboardLogic {

    /**
     * Picks the most relevant Azkar period using real prayer times when available,
     * otherwise falls back to local wall-clock hours.
     */
    fun resolveAzkarPeriod(
        now: Instant,
        zoneId: ZoneId,
        todaySchedule: DailyPrayerSchedule?
    ): AzkarPeriod {
        if (todaySchedule != null) {
            val fajr = todaySchedule.timeFor(PrayerType.FAJR)
            val dhuhr = todaySchedule.timeFor(PrayerType.DHUHR)
            val asr = todaySchedule.timeFor(PrayerType.ASR)
            val isha = todaySchedule.timeFor(PrayerType.ISHA)
            val eveningEnd = isha.plus(Duration.ofMinutes(45))

            return when {
                !now.isBefore(fajr) && now.isBefore(dhuhr) -> AzkarPeriod.MORNING
                !now.isBefore(asr) && now.isBefore(eveningEnd) -> AzkarPeriod.EVENING
                !now.isBefore(eveningEnd) || now.isBefore(fajr) -> AzkarPeriod.SLEEP
                else -> AzkarPeriod.GENERAL
            }
        }

        val hour = now.atZone(zoneId).hour
        return when (hour) {
            in 4..11 -> AzkarPeriod.MORNING
            in 15..20 -> AzkarPeriod.EVENING
            in 21..23, in 0..3 -> AzkarPeriod.SLEEP
            else -> AzkarPeriod.GENERAL
        }
    }

    fun isFridayKahfReminder(date: LocalDate): Boolean = date.dayOfWeek == DayOfWeek.FRIDAY

    fun greetingForHour(hour24: Int): String = when (hour24) {
        in 4..11 -> "صباح الخير والبركة"
        in 12..16 -> "طاب يومك بذكر الله"
        in 17..20 -> "مساء الخير والطمأنينة"
        else -> "سكينة الليل وقيامه"
    }

    fun computeWirdProgress(
        lastPage: Int,
        dailyGoalPages: Int,
        storedPagesReadToday: Int,
        storedLastReadDateIso: String,
        todayIso: String
    ): WirdProgress {
        val pagesToday = if (storedLastReadDateIso == todayIso) {
            storedPagesReadToday.coerceAtLeast(0)
        } else {
            0
        }
        return WirdProgress(
            lastPage = lastPage.coerceIn(1, 604),
            pagesReadToday = pagesToday,
            dailyGoalPages = dailyGoalPages.coerceIn(1, 40)
        )
    }

    /**
     * Returns elapsed progress ratio (0f..1f) between the previous prayer and the next prayer.
     */
    fun computePrayerProgressRatio(
        now: Instant,
        todaySchedule: DailyPrayerSchedule?,
        nextPrayerInstant: Instant?
    ): Float {
        if (todaySchedule == null || nextPrayerInstant == null) return 0f
        val prev = todaySchedule.entries
            .filter { !it.instant.isAfter(now) }
            .maxByOrNull { it.instant }
            ?.instant ?: return 0f

        val totalSeconds = Duration.between(prev, nextPrayerInstant).seconds
        if (totalSeconds <= 0L) return 0f
        val elapsedSeconds = Duration.between(prev, now).seconds.coerceIn(0L, totalSeconds)
        return (elapsedSeconds.toFloat() / totalSeconds.toFloat()).coerceIn(0f, 1f)
    }
}
