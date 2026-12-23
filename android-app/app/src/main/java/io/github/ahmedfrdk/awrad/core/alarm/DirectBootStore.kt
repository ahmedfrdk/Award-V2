package io.github.ahmedfrdk.awrad.core.alarm

import android.content.Context
import dagger.hilt.android.qualifiers.ApplicationContext
import io.github.ahmedfrdk.awrad.domain.prayer.AsrMadhab
import io.github.ahmedfrdk.awrad.domain.prayer.HighLatRule
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerAlertMode
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerCalculationMethod
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerLocation
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerMinuteOffsets
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerType
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Mirrors essential alarm config into Device Protected Storage so LOCKED_BOOT_COMPLETED
 * can reschedule Adhan alarms immediately after reboot before the user unlocks the phone.
 */
@Singleton
class DirectBootStore @Inject constructor(
    @ApplicationContext context: Context
) {
    private val prefs = context.createDeviceProtectedStorageContext()
        .getSharedPreferences("awrad_direct_boot", Context.MODE_PRIVATE)

    fun saveSnapshot(
        notificationsEnabled: Boolean,
        location: PrayerLocation?,
        method: PrayerCalculationMethod,
        madhab: AsrMadhab,
        highLatRule: HighLatRule,
        offsets: PrayerMinuteOffsets,
        modes: Map<PrayerType, PrayerAlertMode>,
        selectedAdhanKey: String
    ) {
        prefs.edit().apply {
            putBoolean("enabled", notificationsEnabled)
            putBoolean("has_loc", location != null)
            if (location != null) {
                putString("lat", location.latitude.toString())
                putString("lng", location.longitude.toString())
                putString("display", location.displayName)
                putString("country", location.countryName)
                putString("iso", location.isoCode)
            }
            putString("method", method.name)
            putString("madhab", madhab.name)
            putString("high_lat", highLatRule.name)
            putString("adhan_key", selectedAdhanKey)
            for (type in PrayerType.entries) {
                putInt("offset_${type.key}", offsets.forPrayer(type))
                putString("mode_${type.key}", (modes[type] ?: PrayerAlertMode.OFF).name)
            }
            apply()
        }
    }

    fun getLastKnownEnabled(): Boolean = prefs.getBoolean("enabled", true)

    fun loadSnapshot(): io.github.ahmedfrdk.awrad.domain.prayer.AlarmSettingsSnapshot? {
        val hasLoc = prefs.getBoolean("has_loc", false)
        if (!hasLoc) return null
        val lat = prefs.getString("lat", null)?.toDoubleOrNull() ?: return null
        val lng = prefs.getString("lng", null)?.toDoubleOrNull() ?: return null
        val location = PrayerLocation(
            latitude = lat,
            longitude = lng,
            displayName = prefs.getString("display", "").orEmpty(),
            countryName = prefs.getString("country", "").orEmpty(),
            isoCode = prefs.getString("iso", "").orEmpty()
        )
        val modes = PrayerType.entries.associateWith { type ->
            val fallback = if (type.isObligatory) PrayerAlertMode.FULL_ADHAN else PrayerAlertMode.OFF
            PrayerAlertMode.fromStorage(prefs.getString("mode_${type.key}", null), fallback)
        }
        val offsets = PrayerMinuteOffsets(
            fajr = prefs.getInt("offset_${PrayerType.FAJR.key}", 0),
            sunrise = prefs.getInt("offset_${PrayerType.SUNRISE.key}", 0),
            dhuhr = prefs.getInt("offset_${PrayerType.DHUHR.key}", 0),
            asr = prefs.getInt("offset_${PrayerType.ASR.key}", 0),
            maghrib = prefs.getInt("offset_${PrayerType.MAGHRIB.key}", 0),
            isha = prefs.getInt("offset_${PrayerType.ISHA.key}", 0)
        )
        return io.github.ahmedfrdk.awrad.domain.prayer.AlarmSettingsSnapshot(
            notificationsEnabled = prefs.getBoolean("enabled", true),
            location = location,
            method = PrayerCalculationMethod.fromStorage(prefs.getString("method", null)),
            madhab = AsrMadhab.fromStorage(prefs.getString("madhab", null)),
            highLatRule = HighLatRule.fromStorage(prefs.getString("high_lat", null)),
            offsets = offsets,
            prayerModes = modes,
            customReminders = emptyList(),
            hijriOffsetDays = 0,
            selectedAdhanKey = prefs.getString("adhan_key", "adhan_default") ?: "adhan_default"
        )
    }

    fun getSavedRequestCodes(): Set<Int> {
        val raw = prefs.getString("active_request_codes", "").orEmpty()
        if (raw.isBlank()) return emptySet()
        return raw.split(',').mapNotNull { it.toIntOrNull() }.toSet()
    }

    fun saveActiveRequestCodes(codes: Collection<Int>) {
        prefs.edit()
            .putString("active_request_codes", codes.joinToString(","))
            .apply()
    }
}
