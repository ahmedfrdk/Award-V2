package io.github.ahmedfrdk.awrad.feature.prayer

import android.annotation.SuppressLint
import android.content.Context
import android.location.LocationManager
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dagger.hilt.android.qualifiers.ApplicationContext
import io.github.ahmedfrdk.awrad.core.alarm.AdhanAlarmScheduler
import io.github.ahmedfrdk.awrad.core.alarm.AlarmHealthEvaluator
import io.github.ahmedfrdk.awrad.core.alarm.AlarmHealthReport
import io.github.ahmedfrdk.awrad.core.data.CityRepository
import io.github.ahmedfrdk.awrad.core.data.db.CustomReminderDao
import io.github.ahmedfrdk.awrad.core.data.db.CustomReminderEntity
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPreferencesDataStore
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPrefs
import io.github.ahmedfrdk.awrad.domain.prayer.AsrMadhab
import io.github.ahmedfrdk.awrad.domain.prayer.CityRecord
import io.github.ahmedfrdk.awrad.domain.prayer.CustomReminder
import io.github.ahmedfrdk.awrad.domain.prayer.DailyPrayerSchedule
import io.github.ahmedfrdk.awrad.domain.prayer.HighLatRule
import io.github.ahmedfrdk.awrad.domain.prayer.HijriDateFormatter
import io.github.ahmedfrdk.awrad.domain.prayer.NextPrayerInfo
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerAlertMode
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerCalculationMethod
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerLocation
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerScheduleCalculator
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerType
import io.github.ahmedfrdk.awrad.domain.prayer.ThemeMode
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import javax.inject.Inject

data class PrayerUiState(
    val prefs: UserPrefs = UserPrefs(),
    val todaySchedule: DailyPrayerSchedule? = null,
    val nextPrayer: NextPrayerInfo? = null,
    val countdownText: String = "",
    val hijriDateText: String = "",
    val gregorianDateText: String = "",
    val reminders: List<CustomReminder> = emptyList(),
    val healthReport: AlarmHealthReport? = null,
    val cityResults: List<CityRecord> = emptyList(),
    val message: String? = null
)

@HiltViewModel
class PrayerViewModel @Inject constructor(
    @ApplicationContext private val context: Context,
    private val prefsDataStore: UserPreferencesDataStore,
    private val reminderDao: CustomReminderDao,
    private val cityRepository: CityRepository,
    private val calculator: PrayerScheduleCalculator,
    private val scheduler: AdhanAlarmScheduler,
    private val healthEvaluator: AlarmHealthEvaluator
) : ViewModel() {

    private val ticker = MutableStateFlow(Instant.now())
    private val healthState = MutableStateFlow(healthEvaluator.evaluate())
    private val cityResults = MutableStateFlow<List<CityRecord>>(emptyList())
    private val messageState = MutableStateFlow<String?>(null)

    val uiState: StateFlow<PrayerUiState> = combine(
        prefsDataStore.prefsFlow,
        reminderDao.observeAll(),
        ticker,
        healthState,
        combine(cityResults, messageState) { c, m -> c to m }
    ) { prefs, reminderEntities, now, health, cityAndMsg ->
        val zoneId = ZoneId.systemDefault()
        val today: LocalDate = now.atZone(zoneId).toLocalDate()
        val schedule = prefs.location?.let { loc ->
            calculator.calculateDay(
                location = loc,
                date = today,
                methodOverride = prefs.method,
                madhabOverride = prefs.madhab,
                highLatOverride = prefs.highLatRule,
                offsets = prefs.offsets
            )
        }
        val next = prefs.location?.let { loc ->
            calculator.calculateNextPrayer(
                location = loc,
                now = now,
                zoneId = zoneId,
                methodOverride = prefs.method,
                madhabOverride = prefs.madhab,
                highLatOverride = prefs.highLatRule,
                offsets = prefs.offsets
            )
        }
        val countdown = next?.let { calculator.formatCountdownArabic(now, it.instant) }.orEmpty()

        PrayerUiState(
            prefs = prefs,
            todaySchedule = schedule,
            nextPrayer = next,
            countdownText = countdown,
            hijriDateText = HijriDateFormatter.formatHijri(today, prefs.hijriOffsetDays),
            gregorianDateText = HijriDateFormatter.formatGregorian(today),
            reminders = reminderEntities.map {
                CustomReminder(
                    id = it.id,
                    title = it.title,
                    hour = it.hour,
                    minute = it.minute,
                    repeatDaily = it.repeatDaily,
                    isEnabled = it.isEnabled,
                    payload = it.payload
                )
            },
            healthReport = health,
            cityResults = cityAndMsg.first,
            message = cityAndMsg.second
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = PrayerUiState(healthReport = healthEvaluator.evaluate())
    )

    init {
        viewModelScope.launch {
            cityResults.value = cityRepository.getAllCities()
        }
        viewModelScope.launch {
            while (true) {
                delay(15_000L)
                ticker.value = Instant.now()
            }
        }
    }

    fun refreshHealth() {
        healthState.value = healthEvaluator.evaluate()
    }

    fun clearMessage() {
        messageState.value = null
    }

    fun searchCities(query: String) {
        viewModelScope.launch {
            cityResults.value = cityRepository.search(query)
        }
    }

    fun selectCity(city: CityRecord) {
        viewModelScope.launch {
            prefsDataStore.setLocation(
                PrayerLocation(
                    latitude = city.lat,
                    longitude = city.long,
                    displayName = city.displayName,
                    countryName = city.countryEn,
                    isoCode = city.isoCode
                )
            )
            scheduler.rescheduleRollingWindow()
            scheduler.ensurePeriodicRefreshWork()
            ticker.value = Instant.now()
            messageState.value = "تم اختيار ${city.city} وتحديث جدول الأذان لـ 14 يوماً"
        }
    }

    /** Uses Android LocationManager (zero Play Services dependency) + offline nearest-city match. */
    @SuppressLint("MissingPermission")
    fun useLastKnownLocation() {
        viewModelScope.launch {
            val lm = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
            val loc = runCatching {
                lm.getLastKnownLocation(LocationManager.GPS_PROVIDER)
                    ?: lm.getLastKnownLocation(LocationManager.NETWORK_PROVIDER)
                    ?: lm.getLastKnownLocation(LocationManager.PASSIVE_PROVIDER)
            }.getOrNull()

            if (loc == null) {
                messageState.value = "تعذر الحصول على الموقع الحالي تلقائياً. اختر مدينتك من البحث."
                return@launch
            }

            val nearest = cityRepository.findNearest(loc.latitude, loc.longitude)
            val display = nearest?.displayName ?: "موقعي الحالي"
            val iso = nearest?.isoCode.orEmpty()
            val country = nearest?.countryEn.orEmpty()

            prefsDataStore.setLocation(
                PrayerLocation(
                    latitude = loc.latitude,
                    longitude = loc.longitude,
                    displayName = display,
                    countryName = country,
                    isoCode = iso
                )
            )
            scheduler.rescheduleRollingWindow()
            scheduler.ensurePeriodicRefreshWork()
            ticker.value = Instant.now()
            messageState.value = "تم تحديد الموقع: $display"
        }
    }

    fun setPrayerMode(type: PrayerType, mode: PrayerAlertMode) {
        viewModelScope.launch {
            prefsDataStore.setPrayerMode(type, mode)
            scheduler.rescheduleRollingWindow()
            messageState.value = "${type.arabicName}: ${mode.arabicLabel}"
        }
    }

    fun setNotificationsEnabled(enabled: Boolean) {
        viewModelScope.launch {
            prefsDataStore.setNotificationsEnabled(enabled)
            scheduler.rescheduleRollingWindow()
            messageState.value = if (enabled) {
                "تم إعادة تفعيل التنبيهات مع الاحتفاظ بتخصيصاتك"
            } else {
                "تم إيقاف التنبيهات مؤقتاً — جميع إعداداتك محفوظة"
            }
        }
    }

    fun setMethod(method: PrayerCalculationMethod) {
        viewModelScope.launch {
            prefsDataStore.setMethod(method)
            scheduler.rescheduleRollingWindow()
        }
    }

    fun setMadhab(madhab: AsrMadhab) {
        viewModelScope.launch {
            prefsDataStore.setMadhab(madhab)
            scheduler.rescheduleRollingWindow()
        }
    }

    fun setHighLatRule(rule: HighLatRule) {
        viewModelScope.launch {
            prefsDataStore.setHighLatRule(rule)
            scheduler.rescheduleRollingWindow()
        }
    }

    fun setPrayerOffset(type: PrayerType, minutes: Int) {
        viewModelScope.launch {
            prefsDataStore.setOffset(type, minutes)
            scheduler.rescheduleRollingWindow()
        }
    }

    fun adjustHijriOffset(delta: Int) {
        viewModelScope.launch {
            val current = prefsDataStore.current().hijriOffsetDays
            prefsDataStore.setHijriOffsetDays((current + delta).coerceIn(-3, 3))
            ticker.value = Instant.now()
        }
    }

    fun setThemeMode(mode: ThemeMode) {
        viewModelScope.launch { prefsDataStore.setThemeMode(mode) }
    }

    fun setFontScale(scale: Float) {
        viewModelScope.launch { prefsDataStore.setFontScale(scale) }
    }

    fun saveReminder(existingId: Int?, title: String, hour: Int, minute: Int, repeatDaily: Boolean) {
        viewModelScope.launch {
            val id = existingId ?: ((System.currentTimeMillis() % 100_000).toInt() + 1)
            reminderDao.upsert(
                CustomReminderEntity(
                    id = id,
                    title = title,
                    hour = hour,
                    minute = minute,
                    repeatDaily = repeatDaily,
                    isEnabled = true,
                    payload = title
                )
            )
            scheduler.rescheduleRollingWindow()
            messageState.value = "تم حفظ التنبيه"
        }
    }

    fun toggleReminder(id: Int, enabled: Boolean) {
        viewModelScope.launch {
            reminderDao.setEnabled(id, enabled)
            scheduler.rescheduleRollingWindow()
        }
    }

    fun deleteReminder(id: Int) {
        viewModelScope.launch {
            reminderDao.deleteById(id)
            scheduler.rescheduleRollingWindow()
            messageState.value = "تم حذف التنبيه"
        }
    }

    fun scheduleTestAdhan() {
        scheduler.scheduleTestAdhan(delaySeconds = 30)
        messageState.value = "سيعمل اختبار الأذان بعد 30 ثانية — أغلق الشاشة للتجربة"
    }
}
