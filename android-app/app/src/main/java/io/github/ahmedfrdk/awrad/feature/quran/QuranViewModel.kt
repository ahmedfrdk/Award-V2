package io.github.ahmedfrdk.awrad.feature.quran

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPreferencesDataStore
import io.github.ahmedfrdk.awrad.core.data.quran.QuranRepository
import io.github.ahmedfrdk.awrad.core.data.quran.QuranSeedState
import io.github.ahmedfrdk.awrad.domain.quran.AyahInfo
import io.github.ahmedfrdk.awrad.domain.quran.HighlightColor
import io.github.ahmedfrdk.awrad.domain.quran.JuzInfo
import io.github.ahmedfrdk.awrad.domain.quran.PageSegment
import io.github.ahmedfrdk.awrad.domain.quran.QuranBookmark
import io.github.ahmedfrdk.awrad.domain.quran.QuranHighlight
import io.github.ahmedfrdk.awrad.domain.quran.QuranPaperMode
import io.github.ahmedfrdk.awrad.domain.quran.QuranSearchResult
import io.github.ahmedfrdk.awrad.domain.quran.QuranTextHelper
import io.github.ahmedfrdk.awrad.domain.quran.SurahInfo
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.LocalDate
import javax.inject.Inject

data class SelectedAyahSheet(
    val ayah: AyahInfo,
    val surahName: String,
    val tafsirText: String,
    val isLoadingTafsir: Boolean,
    val existingHighlight: QuranHighlight?
)

data class QuranUiState(
    val seedState: QuranSeedState = QuranSeedState.Idle,
    val searchQuery: String = "",
    val surahs: List<SurahInfo> = emptyList(),
    val filteredSurahs: List<SurahInfo> = emptyList(),
    val juzList: List<JuzInfo> = emptyList(),
    val verseResults: List<QuranSearchResult> = emptyList(),
    val isSearchingVerses: Boolean = false,
    val bookmarks: List<QuranBookmark> = emptyList(),
    val highlights: List<QuranHighlight> = emptyList(),
    val lastReadPage: Int = 1,
    val paperMode: QuranPaperMode = QuranPaperMode.PARCHMENT,
    val quranFontSizeSp: Float = 26f,
    val activeReaderPage: Int? = null,
    val selectedAyah: SelectedAyahSheet? = null,
    val message: String? = null
)

@HiltViewModel
class QuranViewModel @Inject constructor(
    private val repository: QuranRepository,
    private val prefsDataStore: UserPreferencesDataStore
) : ViewModel() {

    private val searchQueryState = MutableStateFlow("")
    private val juzListState = MutableStateFlow<List<JuzInfo>>(emptyList())
    private val verseResultsState = MutableStateFlow<List<QuranSearchResult>>(emptyList())
    private val isSearchingState = MutableStateFlow(false)
    private val activeReaderPageState = MutableStateFlow<Int?>(null)
    private val selectedAyahState = MutableStateFlow<SelectedAyahSheet?>(null)
    private val messageState = MutableStateFlow<String?>(null)

    private var searchJob: Job? = null

    val uiState: StateFlow<QuranUiState> = combine(
        combine(
            repository.seedState,
            repository.observeSurahs(),
            juzListState,
            prefsDataStore.prefsFlow
        ) { seed, surahs, juzList, prefs -> Quad(seed, surahs, juzList, prefs) },
        combine(
            repository.observeBookmarks(),
            repository.observeAllHighlights(),
            searchQueryState,
            verseResultsState
        ) { bookmarks, highlights, query, verseResults ->
            Quad(bookmarks, highlights, query, verseResults)
        },
        combine(
            isSearchingState,
            activeReaderPageState,
            selectedAyahState,
            messageState
        ) { isSearching, activePage, selectedAyah, msg ->
            Quad(isSearching, activePage, selectedAyah, msg)
        }
    ) { first, second, third ->
        val seed = first.a
        val surahs = first.b
        val juzList = first.c
        val prefs = first.d

        val bookmarks = second.a
        val highlights = second.b
        val query = second.c
        val verseResults = second.d

        val isSearching = third.a
        val activePage = third.b
        val selectedAyah = third.c
        val message = third.d

        val normQuery = QuranTextHelper.normalizeArabicForSearch(query)
        val filteredSurahs = if (normQuery.isBlank()) {
            surahs
        } else {
            val lower = query.trim().lowercase()
            surahs.filter { s ->
                QuranTextHelper.normalizeArabicForSearch(s.name).contains(normQuery) ||
                    s.englishName.lowercase().contains(lower) ||
                    s.id.toString() == query.trim()
            }
        }

        QuranUiState(
            seedState = seed,
            searchQuery = query,
            surahs = surahs,
            filteredSurahs = filteredSurahs,
            juzList = juzList,
            verseResults = verseResults,
            isSearchingVerses = isSearching,
            bookmarks = bookmarks,
            highlights = highlights,
            lastReadPage = prefs.wirdLastPage,
            paperMode = QuranPaperMode.fromStorage(prefs.quranPaperMode),
            quranFontSizeSp = prefs.quranFontSizeSp,
            activeReaderPage = activePage,
            selectedAyah = selectedAyah,
            message = message
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = QuranUiState()
    )

    init {
        retrySeed()
    }

    fun retrySeed() {
        viewModelScope.launch {
            repository.ensureSeeded()
            if (repository.seedState.value == QuranSeedState.Ready) {
                juzListState.value = repository.getJuzList()
            }
        }
    }

    fun updateSearchQuery(query: String) {
        searchQueryState.value = query
        searchJob?.cancel()
        val trimmed = query.trim()
        if (trimmed.length < 2) {
            verseResultsState.value = emptyList()
            isSearchingState.value = false
            return
        }
        searchJob = viewModelScope.launch {
            isSearchingState.value = true
            delay(250L)
            verseResultsState.value = repository.searchAyahs(trimmed, limit = 50)
            isSearchingState.value = false
        }
    }

    fun openPage(pageNumber: Int) {
        val safePage = pageNumber.coerceIn(1, 604)
        activeReaderPageState.value = safePage
        viewModelScope.launch {
            repository.ensureSeeded()
            prefsDataStore.setWirdLastPage(safePage)
        }
    }

    fun closeReader() {
        activeReaderPageState.value = null
        selectedAyahState.value = null
    }

    fun onPageSettled(pageNumber: Int) {
        val safePage = pageNumber.coerceIn(1, 604)
        if (activeReaderPageState.value != safePage) {
            activeReaderPageState.value = safePage
        }
        viewModelScope.launch {
            prefsDataStore.setWirdLastPage(safePage)
        }
    }

    suspend fun loadPageSegments(pageNumber: Int): List<PageSegment> =
        repository.getPageSegments(pageNumber)

    fun openAyahSheet(ayah: AyahInfo, surahName: String) {
        val existing = uiState.value.highlights.firstOrNull {
            it.surahNumber == ayah.surahNumber && it.ayahNumber == ayah.ayahNumber
        }
        selectedAyahState.value = SelectedAyahSheet(
            ayah = ayah,
            surahName = surahName,
            tafsirText = "",
            isLoadingTafsir = true,
            existingHighlight = existing
        )
        viewModelScope.launch {
            val tafsir = repository.getTafsir(ayah.surahNumber, ayah.ayahNumber)
            val current = selectedAyahState.value
            if (current != null &&
                current.ayah.surahNumber == ayah.surahNumber &&
                current.ayah.ayahNumber == ayah.ayahNumber
            ) {
                selectedAyahState.value = current.copy(
                    tafsirText = tafsir,
                    isLoadingTafsir = false
                )
            }
        }
    }

    fun dismissAyahSheet() {
        selectedAyahState.value = null
    }

    fun saveHighlight(ayah: AyahInfo, color: HighlightColor, note: String) {
        viewModelScope.launch {
            repository.saveHighlight(
                surahNumber = ayah.surahNumber,
                ayahNumber = ayah.ayahNumber,
                pageNumber = ayah.pageNumber,
                color = color,
                note = note
            )
            val updated = uiState.value.highlights.firstOrNull {
                it.surahNumber == ayah.surahNumber && it.ayahNumber == ayah.ayahNumber
            } ?: QuranHighlight(
                id = 0,
                surahNumber = ayah.surahNumber,
                ayahNumber = ayah.ayahNumber,
                pageNumber = ayah.pageNumber,
                color = color,
                note = note.trim(),
                createdAtMillis = System.currentTimeMillis()
            )
            selectedAyahState.value = selectedAyahState.value?.copy(existingHighlight = updated)
            messageState.value = "تم حفظ التظليل والملاحظة"
        }
    }

    fun deleteHighlight(id: Int) {
        viewModelScope.launch {
            repository.deleteHighlight(id)
            selectedAyahState.value = selectedAyahState.value?.copy(existingHighlight = null)
            messageState.value = "تم إزالة التظليل"
        }
    }

    fun toggleBookmark(pageNumber: Int, label: String, surahNumber: Int, ayahNumber: Int) {
        viewModelScope.launch {
            val added = repository.toggleBookmark(
                pageNumber = pageNumber,
                surahNumber = surahNumber,
                ayahNumber = ayahNumber,
                label = label
            )
            messageState.value = if (added) "تم حفظ علامة الصفحة $pageNumber" else "تم إزالة علامة الصفحة $pageNumber"
        }
    }

    fun logPageForWird() {
        viewModelScope.launch {
            prefsDataStore.incrementWirdProgress(LocalDate.now().toString(), deltaPages = 1)
            messageState.value = "تم تسجيل صفحة في ورد اليوم"
        }
    }

    fun setPaperMode(mode: QuranPaperMode) {
        viewModelScope.launch {
            prefsDataStore.setQuranPaperMode(mode.name)
        }
    }

    fun setQuranFontSizeSp(sizeSp: Float) {
        viewModelScope.launch {
            prefsDataStore.setQuranFontSizeSp(sizeSp)
        }
    }

    fun clearMessage() {
        messageState.value = null
    }
}

private data class Quad<A, B, C, D>(val a: A, val b: B, val c: C, val d: D)
