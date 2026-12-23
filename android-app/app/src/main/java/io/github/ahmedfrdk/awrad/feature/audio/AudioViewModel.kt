package io.github.ahmedfrdk.awrad.feature.audio

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import io.github.ahmedfrdk.awrad.core.audio.DownloadsSnapshot
import io.github.ahmedfrdk.awrad.core.audio.QuranAudioController
import io.github.ahmedfrdk.awrad.core.audio.QuranAudioDownloadManager
import io.github.ahmedfrdk.awrad.core.data.quran.QuranRepository
import io.github.ahmedfrdk.awrad.domain.audio.AudioPlaybackState
import io.github.ahmedfrdk.awrad.domain.audio.ReciterCatalog
import io.github.ahmedfrdk.awrad.domain.audio.ReciterInfo
import io.github.ahmedfrdk.awrad.domain.quran.SurahInfo
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import javax.inject.Inject

data class AudioUiState(
    val playback: AudioPlaybackState = AudioPlaybackState(),
    val downloads: DownloadsSnapshot = DownloadsSnapshot(),
    val surahs: List<SurahInfo> = emptyList(),
    val reciters: List<ReciterInfo> = ReciterCatalog.surahReciters
)

@HiltViewModel
class AudioViewModel @Inject constructor(
    private val controller: QuranAudioController,
    private val downloadManager: QuranAudioDownloadManager,
    quranRepository: QuranRepository
) : ViewModel() {

    val uiState: StateFlow<AudioUiState> = combine(
        controller.state,
        downloadManager.snapshot,
        quranRepository.observeSurahs()
    ) { playback, downloads, surahs ->
        val surahMap = surahs.associateBy { it.id }
        controller.setSurahNameResolver { id -> surahMap[id]?.name ?: "سورة $id" }
        AudioUiState(
            playback = playback,
            downloads = downloads,
            surahs = surahs
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = AudioUiState()
    )

    fun selectReciter(reciter: ReciterInfo) = controller.selectReciter(reciter)

    fun playSurah(surah: SurahInfo) {
        controller.playSurah(
            reciter = uiState.value.playback.reciter,
            surahNumber = surah.id,
            surahName = surah.name
        )
    }

    fun playDownloadedPlaylist(reciter: ReciterInfo, startSurahId: Int? = null) {
        val downloadedIds = uiState.value.downloads.downloadedSurahsFor(reciter.id)
        if (downloadedIds.isEmpty()) return
        val surahMap = uiState.value.surahs.associateBy { it.id }
        val playlist = downloadedIds.map { id -> id to (surahMap[id]?.name ?: "سورة $id") }
        val target = startSurahId?.takeIf { it in downloadedIds } ?: downloadedIds.first()
        controller.playSurah(
            reciter = reciter,
            surahNumber = target,
            surahName = surahMap[target]?.name ?: "سورة $target",
            playlistSurahs = playlist
        )
    }

    fun playAyah(surahNumber: Int, ayahNumber: Int, surahName: String, repeatCount: Int) {
        controller.playAyah(
            surahNumber = surahNumber,
            ayahNumber = ayahNumber,
            surahName = surahName,
            repeatCount = repeatCount
        )
    }

    fun togglePlayPause() = controller.togglePlayPause()
    fun seekTo(positionMs: Long) = controller.seekTo(positionMs)
    fun playNext() = controller.playNext()
    fun playPrevious() = controller.playPrevious()
    fun setPlaybackSpeed(speed: Float) = controller.setPlaybackSpeed(speed)
    fun cycleRepeatMode() = controller.cycleRepeatMode()
    fun setSleepTimerMinutes(minutes: Int) = controller.setSleepTimerMinutes(minutes)
    fun stopAndHide() = controller.stopAndHide()
    fun clearPlaybackError() = controller.clearError()

    fun downloadSurah(reciter: ReciterInfo, surahNumber: Int) = downloadManager.downloadSurah(reciter, surahNumber)
    fun cancelDownload(reciterId: String, surahNumber: Int) = downloadManager.cancelDownload(reciterId, surahNumber)
    fun deleteDownload(reciterId: String, surahNumber: Int) = downloadManager.deleteSurah(reciterId, surahNumber)
    fun clearDownloadError() = downloadManager.clearError()
}
