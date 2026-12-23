package io.github.ahmedfrdk.awrad.domain.prayer

import com.batoulapps.adhan.CalculationMethod
import com.batoulapps.adhan.CalculationParameters
import com.batoulapps.adhan.Coordinates
import com.batoulapps.adhan.HighLatitudeRule
import com.batoulapps.adhan.Madhab
import com.batoulapps.adhan.PrayerTimes
import com.batoulapps.adhan.data.DateComponents
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlin.math.abs

class PrayerScheduleCalculator {

    fun calculateDay(
        location: PrayerLocation,
        date: LocalDate,
        methodOverride: PrayerCalculationMethod = PrayerCalculationMethod.AUTO,
        madhabOverride: AsrMadhab = AsrMadhab.AUTO,
        highLatOverride: HighLatRule = HighLatRule.AUTO,
        offsets: PrayerMinuteOffsets = PrayerMinuteOffsets()
    ): DailyPrayerSchedule {
        val resolvedMethod = if (methodOverride == PrayerCalculationMethod.AUTO) {
            resolveMethodForLocation(location.isoCode, location.latitude, location.longitude)
        } else {
            methodOverride
        }

        val resolvedMadhab = if (madhabOverride == AsrMadhab.AUTO) {
            resolveMadhabForCountry(location.isoCode)
        } else {
            madhabOverride
        }

        val params = buildParameters(
            method = resolvedMethod,
            madhab = resolvedMadhab,
            highLatRule = highLatOverride,
            latitude = location.latitude,
            offsets = offsets
        )

        val coordinates = Coordinates(location.latitude, location.longitude)
        val components = DateComponents(date.year, date.monthValue, date.dayOfMonth)
        val times = PrayerTimes(coordinates, components, params)

        val entries = listOf(
            PrayerTimeEntry(PrayerType.FAJR, times.fajr.toInstant()),
            PrayerTimeEntry(PrayerType.SUNRISE, times.sunrise.toInstant()),
            PrayerTimeEntry(PrayerType.DHUHR, times.dhuhr.toInstant()),
            PrayerTimeEntry(PrayerType.ASR, times.asr.toInstant()),
            PrayerTimeEntry(PrayerType.MAGHRIB, times.maghrib.toInstant()),
            PrayerTimeEntry(PrayerType.ISHA, times.isha.toInstant())
        )

        return DailyPrayerSchedule(
            date = date,
            resolvedMethod = resolvedMethod,
            resolvedMadhab = resolvedMadhab,
            entries = entries
        )
    }

    fun calculateNextPrayer(
        location: PrayerLocation,
        now: Instant,
        zoneId: ZoneId,
        methodOverride: PrayerCalculationMethod = PrayerCalculationMethod.AUTO,
        madhabOverride: AsrMadhab = AsrMadhab.AUTO,
        highLatOverride: HighLatRule = HighLatRule.AUTO,
        offsets: PrayerMinuteOffsets = PrayerMinuteOffsets()
    ): NextPrayerInfo {
        val todayDate = now.atZone(zoneId).toLocalDate()
        val todaySchedule = calculateDay(
            location, todayDate, methodOverride, madhabOverride, highLatOverride, offsets
        )
        val nextToday = todaySchedule.entries.firstOrNull { it.instant.isAfter(now) }
        if (nextToday != null) {
            return NextPrayerInfo(nextToday.type, nextToday.instant, isTomorrow = false)
        }

        val tomorrowSchedule = calculateDay(
            location, todayDate.plusDays(1), methodOverride, madhabOverride, highLatOverride, offsets
        )
        return NextPrayerInfo(
            type = PrayerType.FAJR,
            instant = tomorrowSchedule.timeFor(PrayerType.FAJR),
            isTomorrow = true
        )
    }

    fun formatCountdownArabic(now: Instant, target: Instant): String {
        val totalSeconds = Duration.between(now, target).seconds.coerceAtLeast(0L)
        if (totalSeconds < 60L) return "الآن"
        val hours = totalSeconds / 3600L
        val minutes = (totalSeconds % 3600L) / 60L
        return when {
            hours > 0 && minutes > 0 -> "بعد $hours س $minutes د"
            hours > 0 -> "بعد $hours س"
            else -> "بعد $minutes د"
        }
    }

    fun resolveMethodForLocation(isoCode: String?, lat: Double, lon: Double): PrayerCalculationMethod {
        val code = isoCode?.trim()?.uppercase().orEmpty()
        return when (code) {
            "EG", "LY", "SD", "TN", "DZ", "MA", "JO", "LB", "SY", "PS", "IQ" -> PrayerCalculationMethod.EGYPTIAN
            "SA", "BH", "OM", "YE" -> PrayerCalculationMethod.UMM_AL_QURA
            "KW" -> PrayerCalculationMethod.KUWAIT
            "QA" -> PrayerCalculationMethod.QATAR
            "AE" -> PrayerCalculationMethod.DUBAI
            "TR", "RU" -> PrayerCalculationMethod.TURKEY
            "IR" -> PrayerCalculationMethod.TEHRAN
            "US", "CA" -> PrayerCalculationMethod.NORTH_AMERICA
            "GB", "UK" -> PrayerCalculationMethod.MOONSIGHTING_COMMITTEE
            "PK", "IN", "BD", "AF" -> PrayerCalculationMethod.KARACHI
            "SG", "MY", "ID", "BN" -> PrayerCalculationMethod.SINGAPORE
            else -> fallbackMethodByCoordinates(lat, lon)
        }
    }

    private fun fallbackMethodByCoordinates(lat: Double, lon: Double): PrayerCalculationMethod = when {
        lat in 22.0..32.0 && lon in 25.0..37.0 -> PrayerCalculationMethod.EGYPTIAN
        lat in 16.0..32.0 && lon in 34.0..56.0 -> PrayerCalculationMethod.UMM_AL_QURA
        lat in 5.0..40.0 && lon in 60.0..100.0 -> PrayerCalculationMethod.KARACHI
        lat in -10.0..20.0 && lon in 95.0..145.0 -> PrayerCalculationMethod.SINGAPORE
        lat in 25.0..75.0 && lon in -170.0..-50.0 -> PrayerCalculationMethod.NORTH_AMERICA
        else -> PrayerCalculationMethod.MUSLIM_WORLD_LEAGUE
    }

    fun resolveMadhabForCountry(isoCode: String?): AsrMadhab {
        val code = isoCode?.trim()?.uppercase().orEmpty()
        return if (code in HANAFI_COUNTRIES) AsrMadhab.HANAFI else AsrMadhab.SHAFI
    }

    private fun buildParameters(
        method: PrayerCalculationMethod,
        madhab: AsrMadhab,
        highLatRule: HighLatRule,
        latitude: Double,
        offsets: PrayerMinuteOffsets
    ): CalculationParameters {
        val params = when (method) {
            PrayerCalculationMethod.AUTO,
            PrayerCalculationMethod.MUSLIM_WORLD_LEAGUE -> CalculationMethod.MUSLIM_WORLD_LEAGUE.parameters
            PrayerCalculationMethod.EGYPTIAN -> CalculationMethod.EGYPTIAN.parameters
            PrayerCalculationMethod.UMM_AL_QURA -> CalculationMethod.UMM_AL_QURA.parameters
            PrayerCalculationMethod.KARACHI -> CalculationMethod.KARACHI.parameters
            PrayerCalculationMethod.NORTH_AMERICA -> CalculationMethod.NORTH_AMERICA.parameters
            PrayerCalculationMethod.KUWAIT -> CalculationMethod.KUWAIT.parameters
            PrayerCalculationMethod.QATAR -> CalculationMethod.QATAR.parameters
            PrayerCalculationMethod.DUBAI -> CalculationMethod.DUBAI.parameters
            PrayerCalculationMethod.SINGAPORE -> CalculationMethod.SINGAPORE.parameters
            PrayerCalculationMethod.MOONSIGHTING_COMMITTEE -> CalculationMethod.MOON_SIGHTING_COMMITTEE.parameters
            PrayerCalculationMethod.TURKEY -> CalculationMethod.OTHER.parameters.apply {
                fajrAngle = 18.0
                ishaAngle = 17.0
                adjustments.sunrise = -7
                adjustments.dhuhr = 5
                adjustments.asr = 4
                adjustments.maghrib = 7
            }
            PrayerCalculationMethod.TEHRAN -> CalculationMethod.OTHER.parameters.apply {
                fajrAngle = 17.7
                ishaAngle = 14.0
            }
        }

        params.madhab = if (madhab == AsrMadhab.HANAFI) Madhab.HANAFI else Madhab.SHAFI

        params.highLatitudeRule = when (highLatRule) {
            HighLatRule.AUTO -> if (abs(latitude) > 45.0) {
                HighLatitudeRule.SEVENTH_OF_THE_NIGHT
            } else {
                HighLatitudeRule.MIDDLE_OF_THE_NIGHT
            }
            HighLatRule.MIDDLE_OF_THE_NIGHT -> HighLatitudeRule.MIDDLE_OF_THE_NIGHT
            HighLatRule.SEVENTH_OF_THE_NIGHT -> HighLatitudeRule.SEVENTH_OF_THE_NIGHT
            HighLatRule.TWILIGHT_ANGLE -> HighLatitudeRule.TWILIGHT_ANGLE
        }

        params.adjustments.fajr += offsets.fajr
        params.adjustments.sunrise += offsets.sunrise
        params.adjustments.dhuhr += offsets.dhuhr
        params.adjustments.asr += offsets.asr
        params.adjustments.maghrib += offsets.maghrib
        params.adjustments.isha += offsets.isha

        return params
    }

    companion object {
        private val HANAFI_COUNTRIES = setOf("PK", "IN", "BD", "AF", "TR")
    }
}
