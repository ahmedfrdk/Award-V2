package io.github.ahmedfrdk.awrad.core.audio

import android.content.ComponentName
import android.content.Context
import android.net.Uri
import androidx.core.content.ContextCompat
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import dagger.hilt.android.qualifiers.ApplicationContext
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPreferencesDataStore
import io.github.ahmedfrdk.awrad.domain.audio.AudioPlaybackState
import io.github.ahmedfrdk.awrad.domain.audio.AudioRepeatMode
import io.github.ahmedfrdk.awrad.domain.audio.AudioUrlBuilder
import io.github.ahmedfrdk.awrad.domain.audio.ReciterCatalog
import io.github.ahmedfrdk.awrad.domain.audio.ReciterInfo
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class QuranAudioController @Inject constructor(
    @ApplicationContext private val context: Context,
    private val downloadManager: QuranAudioDownloadManager,
    private val prefsDataStore: UserPreferencesDataStore
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var controller: MediaController? = null
    private var pendingAction: ((MediaController) -> Unit)? = null
    private var progressJob: Job? = null
    private var sleepTimerJob: Job? = null

    private var playlist: List<Pair<Int, String>> = emptyList()
    private var playlistIndex: Int = -1
    private var surahNameResolver: (Int) -> String = { "سورة $it" }

    private val _state = MutableStateFlow(AudioPlaybackState())
    val state: StateFlow<AudioPlaybackState> = _state.asStateFlow()

    init {
        scope.launch {
            val prefs = prefsDataStore.current()
            val savedReciter = ReciterCatalog.findSurahReciter(prefs.lastReciterId)
            _state.update {
                it.copy(
                    reciter = savedReciter,
                    playbackSpeed = prefs.audioPlaybackSpeed
                )
            }
        }
    }

    fun setSurahNameResolver(resolver: (Int) -> String) {
        surahNameResolver = resolver
    }

    private fun ensureConnected(onReady: (MediaController) -> Unit) {
        val existing = controller
        if (existing != null) {
            onReady(existing)
            return
        }
        pendingAction = onReady
        val token = SessionToken(context, ComponentName(context, QuranAudioService::class.java))
        val future = MediaController.Builder(context, token).buildAsync()
        future.addListener(
            {
                runCatching { future.get() }.onSuccess { mc ->
                    controller = mc
                    mc.addListener(playerListener)
                    mc.setPlaybackSpeed(_state.value.playbackSpeed)
                    _state.update { it.copy(isConnected = true) }
                    pendingAction?.invoke(mc)
                    pendingAction = null
                }.onFailure { err ->
                    _state.update {
                        it.copy(
                            isBuffering = false,
                            errorMessage = err.localizedMessage ?: "تعذر تشغيل خدمة الصوت"
                        )
                    }
                    pendingAction = null
                }
            },
            ContextCompat.getMainExecutor(context)
        )
    }

    private val playerListener = object : Player.Listener {
        override fun onIsPlayingChanged(isPlaying: Boolean) {
            _state.update { it.copy(isPlaying = isPlaying) }
            if (isPlaying) startProgressPolling() else stopProgressPolling()
        }

        override fun onPlaybackStateChanged(playbackState: Int) {
            when (playbackState) {
                Player.STATE_BUFFERING -> _state.update { it.copy(isBuffering = true) }
                Player.STATE_READY -> {
                    val dur = controller?.duration?.takeIf { it != C.TIME_UNSET && it > 0L } ?: 0L
                    _state.update { it.copy(isBuffering = false, durationMs = dur, errorMessage = null) }
                }
                Player.STATE_ENDED -> handleTrackEnded()
                Player.STATE_IDLE -> _state.update { it.copy(isBuffering = false) }
            }
        }

        override fun onPlayerError(error: PlaybackException) {
            stopProgressPolling()
            _state.update {
                it.copy(
                    isPlaying = false,
                    isBuffering = false,
                    errorMessage = "تعذر تشغيل التلاوة. تحقق من الاتصال بالإنترنت أو حمّل السورة للاستماع دون اتصال."
                )
            }
        }
    }

    private fun handleTrackEnded() {
        val snap = _state.value
        if (snap.isAyahMode) {
            if (snap.ayahRepeatCurrent < snap.ayahRepeatTarget) {
                _state.update { it.copy(ayahRepeatCurrent = it.ayahRepeatCurrent + 1) }
                controller?.seekTo(0L)
                controller?.play()
            } else {
                _state.update { it.copy(isPlaying = false, positionMs = 0L) }
            }
            return
        }

        when (snap.repeatMode) {
            AudioRepeatMode.REPEAT_ONE -> {
                controller?.seekTo(0L)
                controller?.play()
            }
            AudioRepeatMode.REPEAT_ALL -> playNext()
            AudioRepeatMode.OFF -> {
                if (playlist.isNotEmpty() && playlistIndex in 0 until playlist.lastIndex) {
                    playNext()
                } else {
                    _state.update { it.copy(isPlaying = false, positionMs = 0L) }
                }
            }
        }
    }

    fun selectReciter(reciter: ReciterInfo) {
        _state.update { it.copy(reciter = reciter) }
        scope.launch { prefsDataStore.setLastReciterId(reciter.id) }
    }

    fun playSurah(
        reciter: ReciterInfo,
        surahNumber: Int,
        surahName: String,
        playlistSurahs: List<Pair<Int, String>> = emptyList()
    ) {
        playlist = playlistSurahs
        playlistIndex = if (playlistSurahs.isNotEmpty()) {
            playlistSurahs.indexOfFirst { it.first == surahNumber }.coerceAtLeast(0)
        } else {
            -1
        }
        selectReciter(reciter)

        val localFile = downloadManager.getLocalFile(reciter.id, surahNumber)
        val uri = if (localFile != null) Uri.fromFile(localFile) else Uri.parse(AudioUrlBuilder.surahUrl(reciter, surahNumber))

        _state.update {
            it.copy(
                isVisible = true,
                isAyahMode = false,
                isBuffering = true,
                reciter = reciter,
                surahNumber = surahNumber,
                surahName = surahName,
                ayahNumber = null,
                ayahRepeatTarget = 1,
                ayahRepeatCurrent = 1,
                positionMs = 0L,
                durationMs = 0L,
                isPlayingOfflineFile = localFile != null,
                errorMessage = null
            )
        }

        ensureConnected { mc ->
            val metadata = MediaMetadata.Builder()
                .setTitle(surahName)
                .setArtist(reciter.arabicName)
                .build()
            val item = MediaItem.Builder()
                .setUri(uri)
                .setMediaId("surah_${reciter.id}_$surahNumber")
                .setMediaMetadata(metadata)
                .build()
            mc.setMediaItem(item)
            mc.setPlaybackSpeed(_state.value.playbackSpeed)
            mc.prepare()
            mc.play()
        }
    }

    fun playAyah(
        surahNumber: Int,
        ayahNumber: Int,
        surahName: String,
        repeatCount: Int = 1
    ) {
        val currentReciter = _state.value.reciter
        val ayahReciter = ReciterCatalog.resolveAyahReciter(currentReciter.id)
        val url = AudioUrlBuilder.ayahUrl(ayahReciter.id, surahNumber, ayahNumber)
        val safeRepeat = repeatCount.coerceIn(1, 5)

        _state.update {
            it.copy(
                isVisible = true,
                isAyahMode = true,
                isBuffering = true,
                surahNumber = surahNumber,
                surahName = surahName,
                ayahNumber = ayahNumber,
                ayahRepeatTarget = safeRepeat,
                ayahRepeatCurrent = 1,
                positionMs = 0L,
                durationMs = 0L,
                isPlayingOfflineFile = false,
                errorMessage = null
            )
        }

        ensureConnected { mc ->
            val metadata = MediaMetadata.Builder()
                .setTitle("$surahName • آية $ayahNumber")
                .setArtist(ayahReciter.arabicName)
                .build()
            val item = MediaItem.Builder()
                .setUri(Uri.parse(url))
                .setMediaId("ayah_${ayahReciter.id}_${surahNumber}_$ayahNumber")
                .setMediaMetadata(metadata)
                .build()
            mc.setMediaItem(item)
            mc.setPlaybackSpeed(_state.value.playbackSpeed)
            mc.prepare()
            mc.play()
        }
    }

    fun togglePlayPause() {
        val mc = controller ?: return
        if (mc.isPlaying) {
            mc.pause()
        } else {
            if (mc.playbackState == Player.STATE_ENDED) {
                mc.seekTo(0L)
            }
            mc.play()
        }
    }

    fun seekTo(positionMs: Long) {
        controller?.seekTo(positionMs.coerceAtLeast(0L))
        _state.update { it.copy(positionMs = positionMs.coerceAtLeast(0L)) }
    }

    fun playNext() {
        val snap = _state.value
        if (playlist.isNotEmpty()) {
            playlistIndex = (playlistIndex + 1) % playlist.size
            val (nextId, nextName) = playlist[playlistIndex]
            playSurah(snap.reciter, nextId, nextName, playlist)
            return
        }
        val current = snap.surahNumber ?: return
        val nextId = AudioUrlBuilder.nextSurahId(current)
        playSurah(snap.reciter, nextId, surahNameResolver(nextId))
    }

    fun playPrevious() {
        val snap = _state.value
        if (playlist.isNotEmpty()) {
            playlistIndex = (playlistIndex - 1 + playlist.size) % playlist.size
            val (prevId, prevName) = playlist[playlistIndex]
            playSurah(snap.reciter, prevId, prevName, playlist)
            return
        }
        val current = snap.surahNumber ?: return
        val prevId = AudioUrlBuilder.previousSurahId(current)
        playSurah(snap.reciter, prevId, surahNameResolver(prevId))
    }

    fun setPlaybackSpeed(speed: Float) {
        val clamped = speed.coerceIn(0.75f, 1.5f)
        controller?.setPlaybackSpeed(clamped)
        _state.update { it.copy(playbackSpeed = clamped) }
        scope.launch { prefsDataStore.setAudioPlaybackSpeed(clamped) }
    }

    fun cycleRepeatMode() {
        val next = when (_state.value.repeatMode) {
            AudioRepeatMode.OFF -> AudioRepeatMode.REPEAT_ONE
            AudioRepeatMode.REPEAT_ONE -> AudioRepeatMode.REPEAT_ALL
            AudioRepeatMode.REPEAT_ALL -> AudioRepeatMode.OFF
        }
        _state.update { it.copy(repeatMode = next) }
    }

    fun setSleepTimerMinutes(minutes: Int) {
        sleepTimerJob?.cancel()
        if (minutes <= 0) {
            _state.update { it.copy(sleepTimerRemainingSec = 0) }
            return
        }
        val totalSeconds = minutes * 60
        _state.update { it.copy(sleepTimerRemainingSec = totalSeconds) }
        sleepTimerJob = scope.launch {
            var remaining = totalSeconds
            while (remaining > 0) {
                delay(1_000L)
                remaining -= 1
                _state.update { it.copy(sleepTimerRemainingSec = remaining) }
            }
            controller?.pause()
            _state.update { it.copy(sleepTimerRemainingSec = 0) }
        }
    }

    fun stopAndHide() {
        sleepTimerJob?.cancel()
        stopProgressPolling()
        controller?.stop()
        controller?.clearMediaItems()
        _state.update {
            it.copy(
                isVisible = false,
                isPlaying = false,
                isBuffering = false,
                positionMs = 0L,
                durationMs = 0L,
                sleepTimerRemainingSec = 0,
                errorMessage = null
            )
        }
    }

    fun clearError() {
        _state.update { it.copy(errorMessage = null) }
    }

    private fun startProgressPolling() {
        if (progressJob?.isActive == true) return
        progressJob = scope.launch {
            while (true) {
                val mc = controller
                if (mc != null && mc.isPlaying) {
                    val pos = mc.currentPosition.coerceAtLeast(0L)
                    val dur = mc.duration.takeIf { it != C.TIME_UNSET && it > 0L } ?: _state.value.durationMs
                    _state.update { it.copy(positionMs = pos, durationMs = dur) }
                }
                delay(500L)
            }
        }
    }

    private fun stopProgressPolling() {
        progressJob?.cancel()
        progressJob = null
    }
}
