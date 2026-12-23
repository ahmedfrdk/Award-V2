package io.github.ahmedfrdk.awrad.core.data.prefs

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.doublePreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.floatPreferencesKey
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import io.github.ahmedfrdk.awrad.domain.prayer.AsrMadhab
import io.github.ahmedfrdk.awrad.domain.prayer.HighLatRule
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerAlertMode
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerCalculationMethod
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerLocation
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerMinuteOffsets
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerType
import io.github.ahmedfrdk.awrad.domain.prayer.ThemeMode
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

private val Context.awradDataStore: DataStore<Preferences> by preferencesDataStore(name = "awrad_settings")

data class UserPrefs(
    val themeMode: ThemeMode = ThemeMode.SYSTEM,
    val fontScale: Float = 1f,
    /** Non-destructive master gate: toggling off preserves every individual prayer mode. */
    val notificationsEnabled: Boolean = true,
    val location: PrayerLocation? = null,
    val method: PrayerCalculationMethod = PrayerCalculationMethod.AUTO,
    val madhab: AsrMadhab = AsrMadhab.AUTO,
    val highLatRule: HighLatRule = HighLatRule.AUTO,
    val offsets: PrayerMinuteOffsets = PrayerMinuteOffsets(),
    val prayerModes: Map<PrayerType, PrayerAlertMode> = defaultPrayerModes(),
    val hijriOffsetDays: Int = 0,
    val selectedAdhanKey: String = "adhan_default",
    val lastAlarmRefreshMillis: Long = 0L,
    val wirdLastPage: Int = 1,
    val wirdDailyGoalPages: Int = 4,
    val wirdPagesReadToday: Int = 0,
    val wirdLastReadDateIso: String = "",
    val morningAzkarDoneDateIso: String = "",
    val eveningAzkarDoneDateIso: String = "",
    val sleepAzkarDoneDateIso: String = "",
    val quranPaperMode: String = "PARCHMENT",
    val quranFontSizeSp: Float = 26f,
    val lastReciterId: String = "Alafasy_128kbps",
    val audioPlaybackSpeed: Float = 1.0f,
    val tasbeehHapticsEnabled: Boolean = true
)

fun defaultPrayerModes(): Map<PrayerType, PrayerAlertMode> = mapOf(
    PrayerType.FAJR to PrayerAlertMode.FULL_ADHAN,
    PrayerType.SUNRISE to PrayerAlertMode.OFF,
    PrayerType.DHUHR to PrayerAlertMode.FULL_ADHAN,
    PrayerType.ASR to PrayerAlertMode.FULL_ADHAN,
    PrayerType.MAGHRIB to PrayerAlertMode.FULL_ADHAN,
    PrayerType.ISHA to PrayerAlertMode.FULL_ADHAN
)

@Singleton
class UserPreferencesDataStore @Inject constructor(
    @ApplicationContext private val context: Context
) {
    private object Keys {
        val THEME_MODE = stringPreferencesKey("theme_mode")
        val FONT_SCALE = floatPreferencesKey("font_scale")
        val NOTIFICATIONS_ENABLED = booleanPreferencesKey("notifications_enabled")
        val HAS_LOCATION = booleanPreferencesKey("has_location")
        val LOC_LAT = doublePreferencesKey("loc_lat")
        val LOC_LNG = doublePreferencesKey("loc_lng")
        val LOC_DISPLAY = stringPreferencesKey("loc_display")
        val LOC_COUNTRY = stringPreferencesKey("loc_country")
        val LOC_ISO = stringPreferencesKey("loc_iso")
        val METHOD = stringPreferencesKey("prayer_method")
        val MADHAB = stringPreferencesKey("prayer_madhab")
        val HIGH_LAT = stringPreferencesKey("prayer_high_lat")
        val HIJRI_OFFSET = intPreferencesKey("hijri_offset")
        val ADHAN_KEY = stringPreferencesKey("selected_adhan_key")
        val LAST_REFRESH = stringPreferencesKey("last_alarm_refresh_millis")
        val WIRD_LAST_PAGE = intPreferencesKey("wird_last_page")
        val WIRD_DAILY_GOAL = intPreferencesKey("wird_daily_goal_pages")
        val WIRD_PAGES_TODAY = intPreferencesKey("wird_pages_read_today")
        val WIRD_LAST_DATE = stringPreferencesKey("wird_last_read_date_iso")
        val AZKAR_MORNING_DATE = stringPreferencesKey("azkar_morning_done_date_iso")
        val AZKAR_EVENING_DATE = stringPreferencesKey("azkar_evening_done_date_iso")
        val AZKAR_SLEEP_DATE = stringPreferencesKey("azkar_sleep_done_date_iso")
        val QURAN_PAPER_MODE = stringPreferencesKey("quran_paper_mode")
        val QURAN_FONT_SIZE_SP = floatPreferencesKey("quran_font_size_sp")
        val LAST_RECITER_ID = stringPreferencesKey("last_reciter_id")
        val AUDIO_SPEED = floatPreferencesKey("audio_playback_speed")
        val TASBEEH_HAPTICS = booleanPreferencesKey("tasbeeh_haptics_enabled")

        fun modeKey(type: PrayerType) = stringPreferencesKey("mode_${type.key}")
        fun offsetKey(type: PrayerType) = intPreferencesKey("offset_${type.key}")
    }

    val prefsFlow: Flow<UserPrefs> = context.awradDataStore.data.map { p ->
        val location = if (p[Keys.HAS_LOCATION] == true) {
            val lat = p[Keys.LOC_LAT]
            val lng = p[Keys.LOC_LNG]
            if (lat != null && lng != null) {
                PrayerLocation(
                    latitude = lat,
                    longitude = lng,
                    displayName = p[Keys.LOC_DISPLAY].orEmpty(),
                    countryName = p[Keys.LOC_COUNTRY].orEmpty(),
                    isoCode = p[Keys.LOC_ISO].orEmpty()
                )
            } else {
                null
            }
        } else {
            null
        }

        val modes = PrayerType.entries.associateWith { type ->
            val fallback = if (type.isObligatory) PrayerAlertMode.FULL_ADHAN else PrayerAlertMode.OFF
            PrayerAlertMode.fromStorage(p[Keys.modeKey(type)], fallback)
        }

        UserPrefs(
            themeMode = ThemeMode.fromStorage(p[Keys.THEME_MODE]),
            fontScale = (p[Keys.FONT_SCALE] ?: 1f).coerceIn(0.85f, 1.35f),
            notificationsEnabled = p[Keys.NOTIFICATIONS_ENABLED] ?: true,
            location = location,
            method = PrayerCalculationMethod.fromStorage(p[Keys.METHOD]),
            madhab = AsrMadhab.fromStorage(p[Keys.MADHAB]),
            highLatRule = HighLatRule.fromStorage(p[Keys.HIGH_LAT]),
            offsets = PrayerMinuteOffsets(
                fajr = p[Keys.offsetKey(PrayerType.FAJR)] ?: 0,
                sunrise = p[Keys.offsetKey(PrayerType.SUNRISE)] ?: 0,
                dhuhr = p[Keys.offsetKey(PrayerType.DHUHR)] ?: 0,
                asr = p[Keys.offsetKey(PrayerType.ASR)] ?: 0,
                maghrib = p[Keys.offsetKey(PrayerType.MAGHRIB)] ?: 0,
                isha = p[Keys.offsetKey(PrayerType.ISHA)] ?: 0
            ),
            prayerModes = modes,
            hijriOffsetDays = (p[Keys.HIJRI_OFFSET] ?: 0).coerceIn(-3, 3),
            selectedAdhanKey = p[Keys.ADHAN_KEY] ?: "adhan_default",
            lastAlarmRefreshMillis = p[Keys.LAST_REFRESH]?.toLongOrNull() ?: 0L,
            wirdLastPage = (p[Keys.WIRD_LAST_PAGE] ?: 1).coerceIn(1, 604),
            wirdDailyGoalPages = (p[Keys.WIRD_DAILY_GOAL] ?: 4).coerceIn(1, 40),
            wirdPagesReadToday = (p[Keys.WIRD_PAGES_TODAY] ?: 0).coerceAtLeast(0),
            wirdLastReadDateIso = p[Keys.WIRD_LAST_DATE].orEmpty(),
            morningAzkarDoneDateIso = p[Keys.AZKAR_MORNING_DATE].orEmpty(),
            eveningAzkarDoneDateIso = p[Keys.AZKAR_EVENING_DATE].orEmpty(),
            sleepAzkarDoneDateIso = p[Keys.AZKAR_SLEEP_DATE].orEmpty(),
            quranPaperMode = p[Keys.QURAN_PAPER_MODE] ?: "PARCHMENT",
            quranFontSizeSp = (p[Keys.QURAN_FONT_SIZE_SP] ?: 26f).coerceIn(18f, 42f),
            lastReciterId = p[Keys.LAST_RECITER_ID] ?: "Alafasy_128kbps",
            audioPlaybackSpeed = (p[Keys.AUDIO_SPEED] ?: 1.0f).coerceIn(0.75f, 1.5f),
            tasbeehHapticsEnabled = p[Keys.TASBEEH_HAPTICS] ?: true
        )
    }

    suspend fun current(): UserPrefs = prefsFlow.first()

    suspend fun setThemeMode(mode: ThemeMode) {
        context.awradDataStore.edit { it[Keys.THEME_MODE] = mode.name }
    }

    suspend fun setFontScale(scale: Float) {
        context.awradDataStore.edit { it[Keys.FONT_SCALE] = scale.coerceIn(0.85f, 1.35f) }
    }

    suspend fun setNotificationsEnabled(enabled: Boolean) {
        context.awradDataStore.edit { it[Keys.NOTIFICATIONS_ENABLED] = enabled }
    }

    suspend fun setLocation(location: PrayerLocation) {
        context.awradDataStore.edit {
            it[Keys.HAS_LOCATION] = true
            it[Keys.LOC_LAT] = location.latitude
            it[Keys.LOC_LNG] = location.longitude
            it[Keys.LOC_DISPLAY] = location.displayName
            it[Keys.LOC_COUNTRY] = location.countryName
            it[Keys.LOC_ISO] = location.isoCode
        }
    }

    suspend fun setPrayerMode(type: PrayerType, mode: PrayerAlertMode) {
        context.awradDataStore.edit { it[Keys.modeKey(type)] = mode.name }
    }

    suspend fun setMethod(method: PrayerCalculationMethod) {
        context.awradDataStore.edit { it[Keys.METHOD] = method.name }
    }

    suspend fun setMadhab(madhab: AsrMadhab) {
        context.awradDataStore.edit { it[Keys.MADHAB] = madhab.name }
    }

    suspend fun setHighLatRule(rule: HighLatRule) {
        context.awradDataStore.edit { it[Keys.HIGH_LAT] = rule.name }
    }

    suspend fun setOffset(type: PrayerType, minutes: Int) {
        context.awradDataStore.edit { it[Keys.offsetKey(type)] = minutes.coerceIn(-30, 30) }
    }

    suspend fun setHijriOffsetDays(days: Int) {
        context.awradDataStore.edit { it[Keys.HIJRI_OFFSET] = days.coerceIn(-3, 3) }
    }

    suspend fun setLastAlarmRefreshMillis(millis: Long) {
        context.awradDataStore.edit { it[Keys.LAST_REFRESH] = millis.toString() }
    }

    suspend fun setWirdDailyGoalPages(pages: Int) {
        context.awradDataStore.edit { it[Keys.WIRD_DAILY_GOAL] = pages.coerceIn(1, 40) }
    }

    suspend fun incrementWirdProgress(todayIso: String, deltaPages: Int = 1) {
        context.awradDataStore.edit { p ->
            val lastDate = p[Keys.WIRD_LAST_DATE].orEmpty()
            val currentToday = if (lastDate == todayIso) p[Keys.WIRD_PAGES_TODAY] ?: 0 else 0
            val currentPage = (p[Keys.WIRD_LAST_PAGE] ?: 1).coerceIn(1, 604)
            p[Keys.WIRD_LAST_DATE] = todayIso
            p[Keys.WIRD_PAGES_TODAY] = (currentToday + deltaPages).coerceAtLeast(0)
            p[Keys.WIRD_LAST_PAGE] = (currentPage + deltaPages).coerceIn(1, 604)
        }
    }

    suspend fun resetWirdToday(todayIso: String) {
        context.awradDataStore.edit { p ->
            p[Keys.WIRD_LAST_DATE] = todayIso
            p[Keys.WIRD_PAGES_TODAY] = 0
        }
    }

    suspend fun setAzkarPeriodCompleted(periodKey: String, dateIso: String, completed: Boolean) {
        val key = when (periodKey) {
            "MORNING" -> Keys.AZKAR_MORNING_DATE
            "EVENING" -> Keys.AZKAR_EVENING_DATE
            "SLEEP" -> Keys.AZKAR_SLEEP_DATE
            else -> return
        }
        context.awradDataStore.edit { it[key] = if (completed) dateIso else "" }
    }

    suspend fun setWirdLastPage(page: Int) {
        context.awradDataStore.edit { it[Keys.WIRD_LAST_PAGE] = page.coerceIn(1, 604) }
    }

    suspend fun setQuranPaperMode(modeName: String) {
        context.awradDataStore.edit { it[Keys.QURAN_PAPER_MODE] = modeName }
    }

    suspend fun setQuranFontSizeSp(sizeSp: Float) {
        context.awradDataStore.edit { it[Keys.QURAN_FONT_SIZE_SP] = sizeSp.coerceIn(18f, 42f) }
    }

    suspend fun setLastReciterId(reciterId: String) {
        context.awradDataStore.edit { it[Keys.LAST_RECITER_ID] = reciterId }
    }

    suspend fun setAudioPlaybackSpeed(speed: Float) {
        context.awradDataStore.edit { it[Keys.AUDIO_SPEED] = speed.coerceIn(0.75f, 1.5f) }
    }

    suspend fun setTasbeehHapticsEnabled(enabled: Boolean) {
        context.awradDataStore.edit { it[Keys.TASBEEH_HAPTICS] = enabled }
    }
}
