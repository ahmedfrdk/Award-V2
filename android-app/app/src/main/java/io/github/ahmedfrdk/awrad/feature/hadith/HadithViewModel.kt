package io.github.ahmedfrdk.awrad.feature.hadith

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import io.github.ahmedfrdk.awrad.core.data.hadith.HadithRepository
import io.github.ahmedfrdk.awrad.domain.hadith.HadithBookSpec
import io.github.ahmedfrdk.awrad.domain.hadith.HadithCatalog
import io.github.ahmedfrdk.awrad.domain.hadith.HadithChapterInfo
import io.github.ahmedfrdk.awrad.domain.hadith.HadithDownloadState
import io.github.ahmedfrdk.awrad.domain.hadith.HadithDownloadedBookInfo
import io.github.ahmedfrdk.awrad.domain.hadith.HadithFavoriteInfo
import io.github.ahmedfrdk.awrad.domain.hadith.HadithHelper
import io.github.ahmedfrdk.awrad.domain.hadith.HadithInfo
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class HadithUiState(
    val downloadedBooks: List<HadithDownloadedBookInfo> = emptyList(),
    val downloads: Map<String, HadithDownloadState> = emptyMap(),
    val remoteSizes: Map<String, Long> = emptyMap(),
    val favorites: List<HadithFavoriteInfo> = emptyList(),
    val favoriteKeys: Set<String> = emptySet(),
    val activeBook: HadithDownloadedBookInfo? = null,
    val chapters: List<HadithChapterInfo> = emptyList(),
    val isLoadingChapters: Boolean = false,
    val activeChapter: HadithChapterInfo? = null,
    val hadiths: List<HadithInfo> = emptyList(),
    val isLoadingHadiths: Boolean = false,
    val showSearch: Boolean = false,
    val searchQuery: String = "",
    val searchBookFilter: String? = null,
    val searchResults: List<HadithInfo> = emptyList(),
    val isSearching: Boolean = false,
    val readingFontSizeSp: Float = 20f,
    val message: String? = null
) {
    val totalDownloadedBytes: Long
        get() = downloadedBooks.sumOf { it.sizeBytes }
}

@HiltViewModel
class HadithViewModel @Inject constructor(
    private val repository: HadithRepository
) : ViewModel() {

    private val _uiState = MutableStateFlow(HadithUiState())
    val uiState: StateFlow<HadithUiState> = _uiState.asStateFlow()

    private var searchJob: Job? = null

    init {
        viewModelScope.launch {
            repository.observeDownloadedBooks().collect { books ->
                _uiState.update { state ->
                    val updatedActiveBook = state.activeBook?.let { active ->
                        books.firstOrNull { it.id == active.id }
                    }
                    state.copy(
                        downloadedBooks = books,
                        activeBook = updatedActiveBook,
                        activeChapter = if (updatedActiveBook == null) null else state.activeChapter,
                        chapters = if (updatedActiveBook == null) emptyList() else state.chapters,
                        hadiths = if (updatedActiveBook == null) emptyList() else state.hadiths
                    )
                }
            }
        }
        viewModelScope.launch {
            repository.downloads.collect { map ->
                _uiState.update { it.copy(downloads = map) }
            }
        }
        viewModelScope.launch {
            repository.remoteSizes.collect { sizes ->
                _uiState.update { it.copy(remoteSizes = sizes) }
            }
        }
        viewModelScope.launch {
            repository.observeFavorites().collect { favs ->
                val keys = favs.mapTo(HashSet()) { HadithHelper.favoriteKey(it.bookId, it.hadithNumber) }
                _uiState.update { it.copy(favorites = favs, favoriteKeys = keys) }
            }
        }
        viewModelScope.launch {
            repository.events.collect { msg ->
                _uiState.update { it.copy(message = msg) }
            }
        }
    }

    fun prefetchCatalogSizes() {
        repository.prefetchRemoteSizes()
    }

    fun downloadBook(spec: HadithBookSpec) {
        repository.startDownload(spec)
    }

    fun cancelDownload(bookId: String) {
        repository.cancelDownload(bookId)
    }

    fun deleteBook(bookId: String) {
        viewModelScope.launch {
            repository.deleteBook(bookId)
        }
    }

    fun openBook(book: HadithDownloadedBookInfo) {
        _uiState.update {
            it.copy(
                activeBook = book,
                activeChapter = null,
                hadiths = emptyList(),
                isLoadingChapters = true
            )
        }
        viewModelScope.launch {
            val chapters = repository.getChapters(book.id)
            _uiState.update {
                if (it.activeBook?.id == book.id) {
                    it.copy(chapters = chapters, isLoadingChapters = false)
                } else {
                    it
                }
            }
        }
    }

    fun closeBook() {
        _uiState.update {
            it.copy(
                activeBook = null,
                chapters = emptyList(),
                activeChapter = null,
                hadiths = emptyList(),
                isLoadingChapters = false,
                isLoadingHadiths = false
            )
        }
    }

    fun openChapter(chapter: HadithChapterInfo) {
        val book = _uiState.value.activeBook ?: return
        _uiState.update {
            it.copy(
                activeChapter = chapter,
                hadiths = emptyList(),
                isLoadingHadiths = true
            )
        }
        viewModelScope.launch {
            val items = repository.getHadithsByChapter(
                bookId = book.id,
                bookTitle = book.title,
                chapterNumber = chapter.chapterNumber,
                chapterTitle = chapter.title
            )
            _uiState.update {
                if (it.activeChapter?.chapterNumber == chapter.chapterNumber &&
                    it.activeBook?.id == book.id
                ) {
                    it.copy(hadiths = items, isLoadingHadiths = false)
                } else {
                    it
                }
            }
        }
    }

    fun openChapterFromSearch(result: HadithInfo) {
        val book = _uiState.value.downloadedBooks.firstOrNull { it.id == result.bookId } ?: return
        _uiState.update {
            it.copy(
                showSearch = false,
                activeBook = book,
                isLoadingChapters = true,
                isLoadingHadiths = true
            )
        }
        viewModelScope.launch {
            val chapters = repository.getChapters(book.id)
            val matched = chapters.firstOrNull { it.chapterNumber == result.chapterNumber }
                ?: HadithChapterInfo(
                    bookId = book.id,
                    chapterNumber = result.chapterNumber,
                    title = result.chapterTitle,
                    hadithCount = 0
                )
            val items = repository.getHadithsByChapter(
                bookId = book.id,
                bookTitle = book.title,
                chapterNumber = matched.chapterNumber,
                chapterTitle = matched.title
            )
            _uiState.update {
                it.copy(
                    chapters = chapters,
                    activeChapter = matched,
                    hadiths = items,
                    isLoadingChapters = false,
                    isLoadingHadiths = false
                )
            }
        }
    }

    fun navigateChapterDelta(delta: Int) {
        val state = _uiState.value
        val current = state.activeChapter ?: return
        val idx = state.chapters.indexOfFirst { it.chapterNumber == current.chapterNumber }
        if (idx == -1) return
        val next = state.chapters.getOrNull(idx + delta) ?: return
        openChapter(next)
    }

    fun closeChapter() {
        _uiState.update {
            it.copy(activeChapter = null, hadiths = emptyList(), isLoadingHadiths = false)
        }
    }

    fun openSearch() {
        _uiState.update { it.copy(showSearch = true) }
    }

    fun closeSearch() {
        searchJob?.cancel()
        _uiState.update {
            it.copy(
                showSearch = false,
                searchQuery = "",
                searchResults = emptyList(),
                isSearching = false,
                searchBookFilter = null
            )
        }
    }

    fun updateSearchQuery(query: String) {
        _uiState.update { it.copy(searchQuery = query) }
        runSearchDebounced()
    }

    fun updateSearchBookFilter(bookId: String?) {
        _uiState.update { it.copy(searchBookFilter = bookId) }
        runSearchDebounced(immediate = true)
    }

    private fun runSearchDebounced(immediate: Boolean = false) {
        searchJob?.cancel()
        val query = _uiState.value.searchQuery
        val bookFilter = _uiState.value.searchBookFilter
        if (HadithHelper.buildFtsQuery(query) == null) {
            _uiState.update { it.copy(searchResults = emptyList(), isSearching = false) }
            return
        }
        searchJob = viewModelScope.launch {
            if (!immediate) delay(280L)
            _uiState.update { it.copy(isSearching = true) }
            val results = repository.searchHadiths(query, bookFilter)
            _uiState.update { it.copy(searchResults = results, isSearching = false) }
        }
    }

    fun toggleFavorite(hadith: HadithInfo) {
        viewModelScope.launch {
            val added = repository.toggleFavorite(hadith)
            _uiState.update {
                it.copy(message = if (added) "أُضيف إلى المفضلة" else "أُزيل من المفضلة")
            }
        }
    }

    fun updateFavoriteNote(bookId: String, hadithNumber: Int, note: String) {
        viewModelScope.launch {
            repository.updateFavoriteNote(bookId, hadithNumber, note)
            _uiState.update { it.copy(message = "تم حفظ الملاحظة") }
        }
    }

    fun removeFavorite(bookId: String, hadithNumber: Int) {
        viewModelScope.launch {
            repository.removeFavorite(bookId, hadithNumber)
            _uiState.update { it.copy(message = "تمت إزالة الحديث من المفضلة") }
        }
    }

    fun adjustReadingFontSize(deltaSp: Float) {
        _uiState.update {
            it.copy(readingFontSizeSp = (it.readingFontSizeSp + deltaSp).coerceIn(16f, 28f))
        }
    }

    fun clearMessage() {
        _uiState.update { it.copy(message = null) }
    }

    fun catalog(): List<HadithBookSpec> = HadithCatalog.books
}
