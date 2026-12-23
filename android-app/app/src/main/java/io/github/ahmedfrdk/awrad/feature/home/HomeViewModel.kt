package io.github.ahmedfrdk.awrad.feature.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import io.github.ahmedfrdk.awrad.core.alarm.AlarmHealthEvaluator
import io.github.ahmedfrdk.awrad.core.alarm.AlarmHealthReport
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPreferencesDataStore
import io.github.ahmedfrdk.awrad.domain.home.AzkarPeriod
import io.github.ahmedfrdk.awrad.domain.home.DailyDhikr
import io.github.ahmedfrdk.awrad.domain.home.HomeDashboardLogic
import io.github.ahmedfrdk.awrad.domain.home.VerifiedDailyDhikrCatalog
import io.github.ahmedfrdk.awrad.domain.home.WirdProgress
import io.github.ahmedfrdk.awrad.domain.prayer.HijriDateFormatter
import io.github.ahmedfrdk.awrad.domain.prayer.NextPrayerInfo
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerScheduleCalculator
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

data class HomeUiState(
    val greeting: String = "أوراد",
    val hijriDateText: String = "",
    val gregorianDateText: String = "",
    val locationLabel: String? = null,
    val nextPrayer: NextPrayerInfo? = null,
    val nextPrayerTimeText: String = "",
    val countdownText: String = "",
    val prayerProgressRatio: Float = 0f,
    val azkarPeriod: AzkarPeriod = AzkarPeriod.GENERAL,
    val isCurrentAzkarDone: Boolean = false,
    val showFridayKahfCard: Boolean = false,
    val wirdProgress: WirdProgress = WirdProgress(lastPage = 1, pagesReadToday = 0, dailyGoalPages = 4),
    val dailyDhikr: DailyDhikr = VerifiedDailyDhikrCatalog.entries.first(),
    val healthReport: AlarmHealthReport? = null
)

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val prefsDataStore: UserPreferencesDataStore,
    private val calculator: PrayerScheduleCalculator,
    private val healthEvaluator: AlarmHealthEvaluator
) : ViewModel() {

    private val ticker = MutableStateFlow(Instant.now())
    private val healthState = MutableStateFlow(healthEvaluator.evaluate())

    val uiState: StateFlow<HomeUiState> = combine(
        prefsDataStore.prefsFlow,
        ticker,
        healthState
    ) { prefs, now, health ->
        val zoneId = ZoneId.systemDefault()
        val zonedNow = now.atZone(zoneId)
        val today: LocalDate = zonedNow.toLocalDate()
        val todayIso = today.toString()

        val todaySchedule = prefs.location?.let { loc ->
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

        val azkarPeriod = HomeDashboardLogic.resolveAzkarPeriod(now, zoneId, todaySchedule)
        val isAzkarDone = when (azkarPeriod) {
            AzkarPeriod.MORNING -> prefs.morningAzkarDoneDateIso == todayIso
            AzkarPeriod.EVENING -> prefs.eveningAzkarDoneDateIso == todayIso
            AzkarPeriod.SLEEP -> prefs.sleepAzkarDoneDateIso == todayIso
            AzkarPeriod.GENERAL -> false
        }

        HomeUiState(
            greeting = HomeDashboardLogic.greetingForHour(zonedNow.hour),
            hijriDateText = HijriDateFormatter.formatHijri(today, prefs.hijriOffsetDays),
            gregorianDateText = HijriDateFormatter.formatGregorian(today),
            locationLabel = prefs.location?.displayName,
            nextPrayer = next,
            nextPrayerTimeText = next?.let { HijriDateFormatter.formatTime12Arabic(it.instant, zoneId) }.orEmpty(),
            countdownText = next?.let { calculator.formatCountdownArabic(now, it.instant) }.orEmpty(),
            prayerProgressRatio = HomeDashboardLogic.computePrayerProgressRatio(
                now = now,
                todaySchedule = todaySchedule,
                nextPrayerInstant = next?.instant
            ),
            azkarPeriod = azkarPeriod,
            isCurrentAzkarDone = isAzkarDone,
            showFridayKahfCard = HomeDashboardLogic.isFridayKahfReminder(today),
            wirdProgress = HomeDashboardLogic.computeWirdProgress(
                lastPage = prefs.wirdLastPage,
                dailyGoalPages = prefs.wirdDailyGoalPages,
                storedPagesReadToday = prefs.wirdPagesReadToday,
                storedLastReadDateIso = prefs.wirdLastReadDateIso,
                todayIso = todayIso
            ),
            dailyDhikr = VerifiedDailyDhikrCatalog.forDayOfYear(today.dayOfYear),
            healthReport = health
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = HomeUiState(healthReport = healthEvaluator.evaluate())
    )

    init {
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

    fun logWirdPageRead() {
        viewModelScope.launch {
            val todayIso = LocalDate.now().toString()
            prefsDataStore.incrementWirdProgress(todayIso = todayIso, deltaPages = 1)
        }
    }

    fun toggleCurrentAzkarDone(period: AzkarPeriod, completed: Boolean) {
        if (!period.trackableToday) return
        viewModelScope.launch {
            val todayIso = LocalDate.now().toString()
            prefsDataStore.setAzkarPeriodCompleted(period.key, todayIso, completed)
        }
    }
}
