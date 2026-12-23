package io.github.ahmedfrdk.awrad.domain.prayer

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

class PrayerScheduleCalculatorTest {

    private val calculator = PrayerScheduleCalculator()

    private val cairo = PrayerLocation(30.0444, 31.2357, "القاهرة، مصر", "Egypt", "EG")
    private val makkah = PrayerLocation(21.3891, 39.8579, "مكة المكرمة، السعودية", "Saudi Arabia", "SA")
    private val karachi = PrayerLocation(24.8607, 67.0011, "كراتشي، باكستان", "Pakistan", "PK")
    private val london = PrayerLocation(51.5072, -0.1276, "لندن، المملكة المتحدة", "United Kingdom", "GB")

    @Test
    fun `cairo resolves Egyptian method and Shafi madhab in chronological order`() {
        val schedule = calculator.calculateDay(cairo, LocalDate.of(2026, 6, 15))
        assertEquals(PrayerCalculationMethod.EGYPTIAN, schedule.resolvedMethod)
        assertEquals(AsrMadhab.SHAFI, schedule.resolvedMadhab)

        val instants = schedule.entries.map { it.instant }
        for (i in 0 until instants.size - 1) {
            assertTrue("Prayer $i should be before ${i + 1}", instants[i].isBefore(instants[i + 1]))
        }
    }

    @Test
    fun `makkah resolves Umm al Qura method`() {
        val schedule = calculator.calculateDay(makkah, LocalDate.of(2026, 3, 20))
        assertEquals(PrayerCalculationMethod.UMM_AL_QURA, schedule.resolvedMethod)
        assertEquals(AsrMadhab.SHAFI, schedule.resolvedMadhab)
    }

    @Test
    fun `hanafi asr is later than shafi asr for same location and date`() {
        val date = LocalDate.of(2026, 6, 21)
        val shafi = calculator.calculateDay(karachi, date, madhabOverride = AsrMadhab.SHAFI)
        val hanafi = calculator.calculateDay(karachi, date, madhabOverride = AsrMadhab.HANAFI)

        assertTrue(hanafi.timeFor(PrayerType.ASR).isAfter(shafi.timeFor(PrayerType.ASR)))
    }

    @Test
    fun `high latitude location calculates valid ordered times in summer`() {
        val schedule = calculator.calculateDay(london, LocalDate.of(2026, 6, 21))
        assertEquals(PrayerCalculationMethod.MOONSIGHTING_COMMITTEE, schedule.resolvedMethod)

        val fajr = schedule.timeFor(PrayerType.FAJR)
        val sunrise = schedule.timeFor(PrayerType.SUNRISE)
        val isha = schedule.timeFor(PrayerType.ISHA)
        assertTrue(fajr.isBefore(sunrise))
        assertTrue(sunrise.isBefore(isha))
    }

    @Test
    fun `minute offsets shift exact prayer times`() {
        val date = LocalDate.of(2026, 5, 1)
        val base = calculator.calculateDay(cairo, date)
        val adjusted = calculator.calculateDay(
            cairo,
            date,
            offsets = PrayerMinuteOffsets(fajr = 3, maghrib = -2)
        )

        assertEquals(
            3L,
            Duration.between(base.timeFor(PrayerType.FAJR), adjusted.timeFor(PrayerType.FAJR)).toMinutes()
        )
        assertEquals(
            -2L,
            Duration.between(base.timeFor(PrayerType.MAGHRIB), adjusted.timeFor(PrayerType.MAGHRIB)).toMinutes()
        )
    }

    @Test
    fun `next prayer rolls over to tomorrow fajr after isha`() {
        val zone = ZoneId.of("Africa/Cairo")
        val date = LocalDate.of(2026, 4, 10)
        val today = calculator.calculateDay(cairo, date)
        val afterIsha = today.timeFor(PrayerType.ISHA).plus(Duration.ofMinutes(15))

        val next = calculator.calculateNextPrayer(cairo, afterIsha, zone)
        assertEquals(PrayerType.FAJR, next.type)
        assertTrue(next.isTomorrow)
        assertTrue(next.instant.isAfter(afterIsha))
    }

    @Test
    fun `countdown formats hours minutes and now correctly`() {
        val now = Instant.parse("2026-04-10T10:00:00Z")
        assertEquals("الآن", calculator.formatCountdownArabic(now, now.plusSeconds(25)))
        assertEquals("بعد 12 د", calculator.formatCountdownArabic(now, now.plus(Duration.ofMinutes(12))))
        assertEquals("بعد 2 س", calculator.formatCountdownArabic(now, now.plus(Duration.ofHours(2))))
        assertEquals("بعد 1 س 15 د", calculator.formatCountdownArabic(now, now.plus(Duration.ofMinutes(75))))
    }

    @Test
    fun `next prayer within same day marks isTomorrow false`() {
        val zone = ZoneId.of("Africa/Cairo")
        val date = LocalDate.of(2026, 4, 10)
        val today = calculator.calculateDay(cairo, date)
        val beforeDhuhr = today.timeFor(PrayerType.DHUHR).minus(Duration.ofMinutes(20))

        val next = calculator.calculateNextPrayer(cairo, beforeDhuhr, zone)
        assertEquals(PrayerType.DHUHR, next.type)
        assertFalse(next.isTomorrow)
    }
}
