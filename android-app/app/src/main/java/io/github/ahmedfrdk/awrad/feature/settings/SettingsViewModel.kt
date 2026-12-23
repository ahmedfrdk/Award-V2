package io.github.ahmedfrdk.awrad.feature.settings

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import io.github.ahmedfrdk.awrad.core.alarm.AdhanAlarmScheduler
import io.github.ahmedfrdk.awrad.core.alarm.AlarmHealthEvaluator
import io.github.ahmedfrdk.awrad.core.alarm.AlarmHealthReport
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPreferencesDataStore
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPrefs
import io.github.ahmedfrdk.awrad.domain.prayer.ThemeMode
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.LocalDate
import javax.inject.Inject

data class SettingsUiState(
    val prefs: UserPrefs = UserPrefs(),
    val healthReport: AlarmHealthReport? = null,
    val message: String? = null
)

@HiltViewModel
class SettingsViewModel @Inject constructor(
    private val prefsDataStore: UserPreferencesDataStore,
    private val scheduler: AdhanAlarmScheduler,
    private val healthEvaluator: AlarmHealthEvaluator
) : ViewModel() {

    private val healthState = MutableStateFlow(healthEvaluator.evaluate())
    private val messageState = MutableStateFlow<String?>(null)

    val uiState: StateFlow<SettingsUiState> = combine(
        prefsDataStore.prefsFlow,
        healthState,
        messageState
    ) { prefs, health, message ->
        SettingsUiState(
            prefs = prefs,
            healthReport = health,
            message = message
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = SettingsUiState(healthReport = healthEvaluator.evaluate())
    )

    fun refreshHealth() {
        healthState.value = healthEvaluator.evaluate()
    }

    fun clearMessage() {
        messageState.value = null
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

    fun setThemeMode(mode: ThemeMode) {
        viewModelScope.launch { prefsDataStore.setThemeMode(mode) }
    }

    fun setFontScale(scale: Float) {
        viewModelScope.launch { prefsDataStore.setFontScale(scale) }
    }

    fun adjustWirdGoal(delta: Int) {
        viewModelScope.launch {
            val current = prefsDataStore.current().wirdDailyGoalPages
            prefsDataStore.setWirdDailyGoalPages((current + delta).coerceIn(1, 40))
        }
    }

    fun resetWirdToday() {
        viewModelScope.launch {
            prefsDataStore.resetWirdToday(LocalDate.now().toString())
            messageState.value = "تم تصفير إنجاز الورد لهذا اليوم"
        }
    }
}
