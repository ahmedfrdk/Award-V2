package io.github.ahmedfrdk.awrad.feature.azkar

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import io.github.ahmedfrdk.awrad.core.data.azkar.AzkarRepository
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPreferencesDataStore
import io.github.ahmedfrdk.awrad.domain.azkar.AzkarCategoryInfo
import io.github.ahmedfrdk.awrad.domain.azkar.AzkarItemInfo
import io.github.ahmedfrdk.awrad.domain.azkar.CustomAzkarDraftItem
import io.github.ahmedfrdk.awrad.domain.azkar.TasbeehPhraseInfo
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.LocalDate
import javax.inject.Inject

data class AzkarUiState(
    val categories: List<AzkarCategoryInfo> = emptyList(),
    val activeCategory: AzkarCategoryInfo? = null,
    val activeItems: List<AzkarItemInfo> = emptyList(),
    val showTasbeeh: Boolean = false,
    val tasbeehPhrases: List<TasbeehPhraseInfo> = emptyList(),
    val selectedTasbeehId: Int? = null,
    val hapticsEnabled: Boolean = true,
    val message: String? = null
) {
    val activeTasbeehPhrase: TasbeehPhraseInfo?
        get() = tasbeehPhrases.firstOrNull { it.id == selectedTasbeehId } ?: tasbeehPhrases.firstOrNull()

    val lifetimeTasbeehTotal: Long
        get() = tasbeehPhrases.sumOf { it.totalLifetimeCount }
}

@OptIn(ExperimentalCoroutinesApi::class)
@HiltViewModel
class AzkarViewModel @Inject constructor(
    private val repository: AzkarRepository,
    private val prefsDataStore: UserPreferencesDataStore
) : ViewModel() {

    private val activeCategoryIdState = MutableStateFlow<Int?>(null)
    private val showTasbeehState = MutableStateFlow(false)
    private val selectedTasbeehIdState = MutableStateFlow<Int?>(null)
    private val messageState = MutableStateFlow<String?>(null)

    private val activeItemsFlow = activeCategoryIdState.flatMapLatest { id ->
        if (id == null) flowOf(emptyList())
        else repository.observeItems(id, LocalDate.now().toString())
    }

    val uiState: StateFlow<AzkarUiState> = combine(
        combine(
            repository.observeCategories(),
            activeCategoryIdState,
            activeItemsFlow
        ) { cats, activeId, items -> Triple(cats, activeId, items) },
        combine(
            repository.observeTasbeehPhrases(),
            selectedTasbeehIdState,
            showTasbeehState,
            prefsDataStore.prefsFlow
        ) { phrases, selectedId, showTasbeeh, prefs ->
            TasbeehBundle(phrases, selectedId, showTasbeeh, prefs.tasbeehHapticsEnabled)
        },
        messageState
    ) { catTriple, tasbeeh, msg ->
        AzkarUiState(
            categories = catTriple.first,
            activeCategory = catTriple.first.firstOrNull { it.id == catTriple.second },
            activeItems = catTriple.third,
            showTasbeeh = tasbeeh.showTasbeeh,
            tasbeehPhrases = tasbeeh.phrases,
            selectedTasbeehId = tasbeeh.selectedId,
            hapticsEnabled = tasbeeh.hapticsEnabled,
            message = msg
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = AzkarUiState()
    )

    init {
        viewModelScope.launch {
            repository.ensureSeeded()
        }
    }

    fun openCategory(categoryId: Int) {
        showTasbeehState.value = false
        activeCategoryIdState.value = categoryId
    }

    fun openCategoryByPeriod(periodKey: String) {
        viewModelScope.launch {
            val id = repository.findCategoryIdByPeriod(periodKey)
            if (id != null) {
                showTasbeehState.value = false
                activeCategoryIdState.value = id
            }
        }
    }

    fun closeCategory() {
        activeCategoryIdState.value = null
    }

    fun openTasbeeh() {
        activeCategoryIdState.value = null
        showTasbeehState.value = true
    }

    fun closeTasbeeh() {
        showTasbeehState.value = false
    }

    fun incrementItem(item: AzkarItemInfo, onCompleted: () -> Unit = {}) {
        viewModelScope.launch {
            val completed = repository.incrementItem(item, LocalDate.now().toString())
            if (completed) onCompleted()
        }
    }

    fun resetActiveCategory() {
        val id = activeCategoryIdState.value ?: return
        viewModelScope.launch {
            repository.resetCategory(id, LocalDate.now().toString())
            messageState.value = "تم إعادة ضبط عدادات هذا القسم لليوم"
        }
    }

    fun createCustomCategory(title: String, items: List<CustomAzkarDraftItem>) {
        viewModelScope.launch {
            repository.createCustomCategory(title, items)
            messageState.value = "تم حفظ الذكر المخصص"
        }
    }

    fun deleteCustomCategory(categoryId: Int) {
        viewModelScope.launch {
            repository.deleteCustomCategory(categoryId)
            if (activeCategoryIdState.value == categoryId) {
                activeCategoryIdState.value = null
            }
            messageState.value = "تم حذف القسم المخصص"
        }
    }

    fun selectTasbeehPhrase(id: Int) {
        selectedTasbeehIdState.value = id
    }

    fun incrementTasbeeh(phrase: TasbeehPhraseInfo, onCycleComplete: () -> Unit) {
        viewModelScope.launch {
            val cycleDone = repository.incrementTasbeeh(phrase)
            if (cycleDone) onCycleComplete()
        }
    }

    fun resetTasbeehSession(phraseId: Int) {
        viewModelScope.launch {
            repository.resetTasbeehSession(phraseId)
        }
    }

    fun updateTasbeehTarget(phraseId: Int, target: Int) {
        viewModelScope.launch {
            repository.updateTasbeehTarget(phraseId, target)
        }
    }

    fun addCustomTasbeehPhrase(text: String, targetCount: Int) {
        viewModelScope.launch {
            val newId = repository.addCustomTasbeehPhrase(text, targetCount)
            if (newId > 0) {
                selectedTasbeehIdState.value = newId
                messageState.value = "تمت إضافة عبارة التسبيح"
            }
        }
    }

    fun deleteCustomTasbeehPhrase(phraseId: Int) {
        viewModelScope.launch {
            repository.deleteCustomTasbeehPhrase(phraseId)
            if (selectedTasbeehIdState.value == phraseId) {
                selectedTasbeehIdState.value = null
            }
        }
    }

    fun toggleHaptics() {
        val next = !uiState.value.hapticsEnabled
        viewModelScope.launch {
            prefsDataStore.setTasbeehHapticsEnabled(next)
        }
    }

    fun clearMessage() {
        messageState.value = null
    }
}

private data class TasbeehBundle(
    val phrases: List<TasbeehPhraseInfo>,
    val selectedId: Int?,
    val showTasbeeh: Boolean,
    val hapticsEnabled: Boolean
)
