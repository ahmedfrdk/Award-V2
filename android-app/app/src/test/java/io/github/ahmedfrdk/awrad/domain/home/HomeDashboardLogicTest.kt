package io.github.ahmedfrdk.awrad.domain.home

import io.github.ahmedfrdk.awrad.domain.prayer.AsrMadhab
import io.github.ahmedfrdk.awrad.domain.prayer.DailyPrayerSchedule
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerCalculationMethod
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerTimeEntry
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerType
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZonedDateTime

class HomeDashboardLogicTest {

    private val zone = ZoneId.of("Africa/Cairo")
    private val baseDate = LocalDate.of(2025, 3, 7) // Friday

    private fun sampleSchedule(): DailyPrayerSchedule {
        fun at(hour: Int, minute: Int): Instant =
            ZonedDateTime.of(baseDate.year, baseDate.monthValue, baseDate.dayOfMonth, hour, minute, 0, 0, zone).toInstant()

        return DailyPrayerSchedule(
            date = baseDate,
            resolvedMethod = PrayerCalculationMethod.EGYPTIAN,
            resolvedMadhab = AsrMadhab.SHAFI,
            entries = listOf(
                PrayerTimeEntry(PrayerType.FAJR, at(4, 48)),
                PrayerTimeEntry(PrayerType.SUNRISE, at(6, 14)),
                PrayerTimeEntry(PrayerType.DHUHR, at(12, 6)),
                PrayerTimeEntry(PrayerType.ASR, at(15, 28)),
                PrayerTimeEntry(PrayerType.MAGHRIB, at(17, 58)),
                PrayerTimeEntry(PrayerType.ISHA, at(19, 15))
            )
        )
    }

    private fun instantAt(hour: Int, minute: Int): Instant =
        ZonedDateTime.of(baseDate.year, baseDate.monthValue, baseDate.dayOfMonth, hour, minute, 0, 0, zone).toInstant()

    @Test
    fun resolveAzkarPeriod_followsPrayerTimes() {
        val schedule = sampleSchedule()
        assertEquals(AzkarPeriod.MORNING, HomeDashboardLogic.resolveAzkarPeriod(instantAt(5, 0), zone, schedule))
        assertEquals(AzkarPeriod.GENERAL, HomeDashboardLogic.resolveAzkarPeriod(instantAt(13, 0), zone, schedule))
        assertEquals(AzkarPeriod.EVENING, HomeDashboardLogic.resolveAzkarPeriod(instantAt(16, 0), zone, schedule))
        assertEquals(AzkarPeriod.EVENING, HomeDashboardLogic.resolveAzkarPeriod(instantAt(19, 30), zone, schedule))
        assertEquals(AzkarPeriod.SLEEP, HomeDashboardLogic.resolveAzkarPeriod(instantAt(20, 15), zone, schedule))
        assertEquals(AzkarPeriod.SLEEP, HomeDashboardLogic.resolveAzkarPeriod(instantAt(3, 0), zone, schedule))
    }

    @Test
    fun resolveAzkarPeriod_fallsBackToWallClockWhenScheduleNull() {
        assertEquals(AzkarPeriod.MORNING, HomeDashboardLogic.resolveAzkarPeriod(instantAt(7, 0), zone, null))
        assertEquals(AzkarPeriod.GENERAL, HomeDashboardLogic.resolveAzkarPeriod(instantAt(13, 0), zone, null))
        assertEquals(AzkarPeriod.EVENING, HomeDashboardLogic.resolveAzkarPeriod(instantAt(18, 0), zone, null))
        assertEquals(AzkarPeriod.SLEEP, HomeDashboardLogic.resolveAzkarPeriod(instantAt(22, 0), zone, null))
    }

    @Test
    fun isFridayKahfReminder_trueOnlyOnFriday() {
        assertTrue(HomeDashboardLogic.isFridayKahfReminder(LocalDate.of(2025, 3, 7)))
        assertFalse(HomeDashboardLogic.isFridayKahfReminder(LocalDate.of(2025, 3, 8)))
    }

    @Test
    fun greetingForHour_coversAllDayPeriods() {
        assertEquals("صباح الخير والبركة", HomeDashboardLogic.greetingForHour(6))
        assertEquals("طاب يومك بذكر الله", HomeDashboardLogic.greetingForHour(13))
        assertEquals("مساء الخير والطمأنينة", HomeDashboardLogic.greetingForHour(18))
        assertEquals("سكينة الليل وقيامه", HomeDashboardLogic.greetingForHour(23))
        assertEquals("سكينة الليل وقيامه", HomeDashboardLogic.greetingForHour(2))
    }

    @Test
    fun computeWirdProgress_resetsOnNewDayAndClampsBounds() {
        val sameDay = HomeDashboardLogic.computeWirdProgress(
            lastPage = 120,
            dailyGoalPages = 4,
            storedPagesReadToday = 2,
            storedLastReadDateIso = "2025-03-07",
            todayIso = "2025-03-07"
        )
        assertEquals(120, sameDay.lastPage)
        assertEquals(2, sameDay.pagesReadToday)
        assertEquals(2, sameDay.remainingPages)
        assertEquals(0.5f, sameDay.progressRatio, 0.001f)
        assertFalse(sameDay.isGoalComplete)

        val nextDay = HomeDashboardLogic.computeWirdProgress(
            lastPage = 999,
            dailyGoalPages = 100,
            storedPagesReadToday = 10,
            storedLastReadDateIso = "2025-03-06",
            todayIso = "2025-03-07"
        )
        assertEquals(604, nextDay.lastPage)
        assertEquals(40, nextDay.dailyGoalPages)
        assertEquals(0, nextDay.pagesReadToday)
        assertEquals(0f, nextDay.progressRatio, 0.001f)

        val completed = HomeDashboardLogic.computeWirdProgress(
            lastPage = 0,
            dailyGoalPages = 0,
            storedPagesReadToday = 5,
            storedLastReadDateIso = "2025-03-07",
            todayIso = "2025-03-07"
        )
        assertEquals(1, completed.lastPage)
        assertEquals(1, completed.dailyGoalPages)
        assertTrue(completed.isGoalComplete)
        assertEquals(1f, completed.progressRatio, 0.001f)
    }

    @Test
    fun computePrayerProgressRatio_calculatesHalfwayAndHandlesNulls() {
        val schedule = sampleSchedule()
        // Between Dhuhr (12:06) and Asr (15:28) = 202 minutes; halfway = 13:47
        val ratio = HomeDashboardLogic.computePrayerProgressRatio(
            now = instantAt(13, 47),
            todaySchedule = schedule,
            nextPrayerInstant = instantAt(15, 28)
        )
        assertEquals(0.5f, ratio, 0.01f)

        assertEquals(0f, HomeDashboardLogic.computePrayerProgressRatio(instantAt(13, 0), null, null), 0.001f)
        assertEquals(0f, HomeDashboardLogic.computePrayerProgressRatio(instantAt(3, 0), schedule, instantAt(4, 48)), 0.001f)
    }

    @Test
    fun verifiedDailyDhikrCatalog_wrapsCleanly() {
        val size = VerifiedDailyDhikrCatalog.entries.size
        assertTrue(size >= 4)
        assertEquals(
            VerifiedDailyDhikrCatalog.forDayOfYear(0),
            VerifiedDailyDhikrCatalog.forDayOfYear(size)
        )
        assertEquals(
            VerifiedDailyDhikrCatalog.forDayOfYear(1),
            VerifiedDailyDhikrCatalog.forDayOfYear(size + 1)
        )
        assertEquals(
            VerifiedDailyDhikrCatalog.entries.last(),
            VerifiedDailyDhikrCatalog.forDayOfYear(-1)
        )
    }
}
