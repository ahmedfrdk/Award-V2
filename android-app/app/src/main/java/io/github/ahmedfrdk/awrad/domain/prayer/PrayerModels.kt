package io.github.ahmedfrdk.awrad.domain.prayer

import java.time.Instant
import java.time.LocalDate

enum class PrayerType(
    val key: String,
    val arabicName: String,
    val isObligatory: Boolean,
    val sortOrder: Int
) {
    FAJR("Fajr", "الفجر", true, 0),
    SUNRISE("Sunrise", "الشروق", false, 1),
    DHUHR("Dhuhr", "الظهر", true, 2),
    ASR("Asr", "العصر", true, 3),
    MAGHRIB("Maghrib", "المغرب", true, 4),
    ISHA("Isha", "العشاء", true, 5);

    companion object {
        fun fromKey(key: String): PrayerType? = entries.firstOrNull { it.key.equals(key, ignoreCase = true) }
    }
}

enum class PrayerAlertMode(val arabicLabel: String) {
    FULL_ADHAN("أذان كامل"),
    SILENT_NOTIFICATION("إشعار صامت"),
    OFF("إيقاف");

    companion object {
        fun fromStorage(raw: String?, fallback: PrayerAlertMode = OFF): PrayerAlertMode =
            entries.firstOrNull { it.name == raw } ?: fallback
    }
}

enum class PrayerCalculationMethod(val arabicName: String) {
    AUTO("تلقائي حسب الدولة"),
    EGYPTIAN("الهيئة المصرية العامة للمساحة"),
    UMM_AL_QURA("أم القرى (مكة المكرمة)"),
    MUSLIM_WORLD_LEAGUE("رابطة العالم الإسلامي"),
    KARACHI("جامعة العلوم الإسلامية بكراتشي"),
    NORTH_AMERICA("ISNA (أمريكا الشمالية)"),
    KUWAIT("الكويت"),
    QATAR("قطر"),
    DUBAI("دبي"),
    TURKEY("الشؤون الدينية التركية"),
    TEHRAN("معهد الجيوفيزياء بطهران"),
    SINGAPORE("سنغافورة (MUIS)"),
    MOONSIGHTING_COMMITTEE("لجنة تحري الهلال");

    companion object {
        fun fromStorage(raw: String?): PrayerCalculationMethod =
            entries.firstOrNull { it.name == raw } ?: AUTO
    }
}

enum class AsrMadhab(val arabicName: String) {
    AUTO("تلقائي حسب الدولة"),
    SHAFI("الجمهور (شافعي/مالكي/حنبلي)"),
    HANAFI("الحنفي");

    companion object {
        fun fromStorage(raw: String?): AsrMadhab =
            entries.firstOrNull { it.name == raw } ?: AUTO
    }
}

enum class HighLatRule(val arabicName: String) {
    AUTO("تلقائي (فوق خط عرض 45°)"),
    MIDDLE_OF_THE_NIGHT("منتصف الليل"),
    SEVENTH_OF_THE_NIGHT("سُبع الليل"),
    TWILIGHT_ANGLE("زاوية الشفق");

    companion object {
        fun fromStorage(raw: String?): HighLatRule =
            entries.firstOrNull { it.name == raw } ?: AUTO
    }
}

enum class ThemeMode(val arabicName: String) {
    SYSTEM("تلقائي (حسب النظام)"),
    LIGHT("فاتح"),
    DARK("داكن");

    companion object {
        fun fromStorage(raw: String?): ThemeMode =
            entries.firstOrNull { it.name == raw } ?: SYSTEM
    }
}

data class PrayerMinuteOffsets(
    val fajr: Int = 0,
    val sunrise: Int = 0,
    val dhuhr: Int = 0,
    val asr: Int = 0,
    val maghrib: Int = 0,
    val isha: Int = 0
) {
    fun forPrayer(type: PrayerType): Int = when (type) {
        PrayerType.FAJR -> fajr
        PrayerType.SUNRISE -> sunrise
        PrayerType.DHUHR -> dhuhr
        PrayerType.ASR -> asr
        PrayerType.MAGHRIB -> maghrib
        PrayerType.ISHA -> isha
    }

    fun withOffset(type: PrayerType, minutes: Int): PrayerMinuteOffsets {
        val clamped = minutes.coerceIn(-30, 30)
        return when (type) {
            PrayerType.FAJR -> copy(fajr = clamped)
            PrayerType.SUNRISE -> copy(sunrise = clamped)
            PrayerType.DHUHR -> copy(dhuhr = clamped)
            PrayerType.ASR -> copy(asr = clamped)
            PrayerType.MAGHRIB -> copy(maghrib = clamped)
            PrayerType.ISHA -> copy(isha = clamped)
        }
    }
}

data class PrayerLocation(
    val latitude: Double,
    val longitude: Double,
    val displayName: String,
    val countryName: String,
    val isoCode: String
)

data class CityRecord(
    val city: String,
    val cityEn: String,
    val country: String,
    val countryEn: String,
    val isoCode: String,
    val lat: Double,
    val long: Double
) {
    val displayName: String get() = "$city، $country"
}

data class PrayerTimeEntry(
    val type: PrayerType,
    val instant: Instant
)

data class DailyPrayerSchedule(
    val date: LocalDate,
    val resolvedMethod: PrayerCalculationMethod,
    val resolvedMadhab: AsrMadhab,
    val entries: List<PrayerTimeEntry>
) {
    fun timeFor(type: PrayerType): Instant = entries.first { it.type == type }.instant
}

data class NextPrayerInfo(
    val type: PrayerType,
    val instant: Instant,
    val isTomorrow: Boolean
)

data class CustomReminder(
    val id: Int,
    val title: String,
    val hour: Int,
    val minute: Int,
    val repeatDaily: Boolean,
    val isEnabled: Boolean,
    val payload: String
)

data class AlarmSettingsSnapshot(
    val notificationsEnabled: Boolean,
    val location: PrayerLocation?,
    val method: PrayerCalculationMethod,
    val madhab: AsrMadhab,
    val highLatRule: HighLatRule,
    val offsets: PrayerMinuteOffsets,
    val prayerModes: Map<PrayerType, PrayerAlertMode>,
    val customReminders: List<CustomReminder>,
    val hijriOffsetDays: Int,
    val selectedAdhanKey: String
) {
    fun modeFor(type: PrayerType): PrayerAlertMode =
        prayerModes[type] ?: if (type.isObligatory) PrayerAlertMode.FULL_ADHAN else PrayerAlertMode.OFF
}

enum class AlarmKind {
    PRAYER_FULL_ADHAN,
    PRAYER_SILENT,
    CUSTOM_REMINDER,
    TEST_ADHAN
}

data class AlarmPlanItem(
    val requestCode: Int,
    val triggerAtMillis: Long,
    val kind: AlarmKind,
    val title: String,
    val body: String,
    val prayerType: PrayerType?,
    val reminderId: Int?,
    val payload: String
)
