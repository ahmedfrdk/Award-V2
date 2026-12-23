package io.github.ahmedfrdk.awrad.domain.prayer

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

class AdhanPlanBuilderTest {

    private val calculator = PrayerScheduleCalculator()
    private val builder = AdhanPlanBuilder(calculator)
    private val cairo = PrayerLocation(30.0444, 31.2357, "القاهرة، مصر", "Egypt", "EG")
    private val zone = ZoneId.of("Africa/Cairo")

    private fun baseSettings(
        notificationsEnabled: Boolean = true,
        customReminders: List<CustomReminder> = emptyList(),
        modes: Map<PrayerType, PrayerAlertMode> = mapOf(
            PrayerType.FAJR to PrayerAlertMode.FULL_ADHAN,
            PrayerType.SUNRISE to PrayerAlertMode.OFF,
            PrayerType.DHUHR to PrayerAlertMode.FULL_ADHAN,
            PrayerType.ASR to PrayerAlertMode.SILENT_NOTIFICATION,
            PrayerType.MAGHRIB to PrayerAlertMode.FULL_ADHAN,
            PrayerType.ISHA to PrayerAlertMode.FULL_ADHAN
        )
    ) = AlarmSettingsSnapshot(
        notificationsEnabled = notificationsEnabled,
        location = cairo,
        method = PrayerCalculationMethod.AUTO,
        madhab = AsrMadhab.AUTO,
        highLatRule = HighLatRule.AUTO,
        offsets = PrayerMinuteOffsets(),
        prayerModes = modes,
        customReminders = customReminders,
        hijriOffsetDays = 0,
        selectedAdhanKey = "adhan_default"
    )

    @Test
    fun `disabled master switch produces empty plan without mutating modes`() {
        val settings = baseSettings(notificationsEnabled = false)
        val now = Instant.parse("2026-05-01T00:00:00Z")
        val plan = builder.buildPlan(settings, now, zone, horizonDays = 14)

        assertTrue(plan.isEmpty())
        assertEquals(PrayerAlertMode.FULL_ADHAN, settings.modeFor(PrayerType.FAJR))
    }

    @Test
    fun `14 day rolling plan stays sorted, future-only, unique, and under alarm ceiling`() {
        val now = LocalDate.of(2026, 5, 1).atStartOfDay(zone).toInstant()
        val plan = builder.buildPlan(baseSettings(), now, zone, horizonDays = 14)

        // 14 days * 5 active prayers (Sunrise OFF) = 70 alarms
        assertEquals(70, plan.size)
        assertTrue(plan.size <= AdhanPlanBuilder.MAX_TOTAL_ALARMS)
        assertTrue(plan.all { it.triggerAtMillis > now.toEpochMilli() })

        val uniqueCodes = plan.map { it.requestCode }.toSet()
        assertEquals(plan.size, uniqueCodes.size)

        for (i in 0 until plan.size - 1) {
            assertTrue(plan[i].triggerAtMillis <= plan[i + 1].triggerAtMillis)
        }
    }

    @Test
    fun `silent mode maps to PRAYER_SILENT and full adhan maps to PRAYER_FULL_ADHAN`() {
        val now = LocalDate.of(2026, 5, 1).atStartOfDay(zone).toInstant()
        val plan = builder.buildPlan(baseSettings(), now, zone, horizonDays = 1)

        assertEquals(
            AlarmKind.PRAYER_SILENT,
            plan.first { it.prayerType == PrayerType.ASR }.kind
        )
        assertEquals(
            AlarmKind.PRAYER_FULL_ADHAN,
            plan.first { it.prayerType == PrayerType.FAJR }.kind
        )
        assertTrue(plan.none { it.prayerType == PrayerType.SUNRISE })
    }

    @Test
    fun `daily and one-time custom reminders schedule accurately`() {
        val now = LocalDate.of(2026, 5, 1).atTime(10, 0).atZone(zone).toInstant()
        val reminders = listOf(
            CustomReminder(1, "أذكار الصباح", 6, 0, repeatDaily = true, isEnabled = true, payload = "أذكار الصباح"),
            CustomReminder(2, "ورد القرآن", 20, 30, repeatDaily = false, isEnabled = true, payload = "ورد القرآن"),
            CustomReminder(3, "معطل", 9, 0, repeatDaily = true, isEnabled = false, payload = "أذكار")
        )
        val settings = baseSettings(customReminders = reminders, modes = PrayerType.entries.associateWith { PrayerAlertMode.OFF })
        val plan = builder.buildPlan(settings, now, zone, horizonDays = 5)

        // Daily morning reminder already passed today -> 4 upcoming days; one-time 20:30 today -> 1 alarm; disabled -> 0
        assertEquals(4, plan.count { it.reminderId == 1 })
        assertEquals(1, plan.count { it.reminderId == 2 })
        assertEquals(0, plan.count { it.reminderId == 3 })
    }
}
