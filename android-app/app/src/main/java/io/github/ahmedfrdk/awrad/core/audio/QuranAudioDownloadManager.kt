package io.github.ahmedfrdk.awrad.core.audio

import android.content.Context
import dagger.hilt.android.qualifiers.ApplicationContext
import io.github.ahmedfrdk.awrad.domain.audio.AudioUrlBuilder
import io.github.ahmedfrdk.awrad.domain.audio.ReciterInfo
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.ConcurrentHashMap
import javax.inject.Inject
import javax.inject.Singleton

data class DownloadsSnapshot(
    val downloadedKeys: Set<String> = emptySet(),
    val activeProgress: Map<String, Float> = emptyMap(),
    val totalBytes: Long = 0L,
    val lastError: String? = null
) {
    fun isDownloaded(reciterId: String, surahNumber: Int): Boolean =
        AudioUrlBuilder.downloadKey(reciterId, surahNumber) in downloadedKeys

    fun progressFor(reciterId: String, surahNumber: Int): Float? =
        activeProgress[AudioUrlBuilder.downloadKey(reciterId, surahNumber)]

    fun downloadedSurahsFor(reciterId: String): List<Int> {
        val prefix = "${AudioUrlBuilder.downloadKey(reciterId, 1).substringBeforeLast('_')}_"
        return downloadedKeys
            .filter { it.startsWith(prefix) }
            .mapNotNull { it.removePrefix(prefix).toIntOrNull() }
            .sorted()
    }
}

@Singleton
class QuranAudioDownloadManager @Inject constructor(
    @ApplicationContext private val context: Context
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val activeJobs = ConcurrentHashMap<String, Job>()

    private val audioDir: File
        get() = File(context.filesDir, "quran_audio").apply { if (!exists()) mkdirs() }

    private val _snapshot = MutableStateFlow(DownloadsSnapshot())
    val snapshot: StateFlow<DownloadsSnapshot> = _snapshot.asStateFlow()

    init {
        scope.launch { refreshIndex() }
    }

    fun getLocalFile(reciterId: String, surahNumber: Int): File? {
        val file = File(audioDir, AudioUrlBuilder.downloadFileName(reciterId, surahNumber))
        return if (file.exists() && file.length() > 1024L) file else null
    }

    suspend fun refreshIndex() = withContext(Dispatchers.IO) {
        val files = audioDir.listFiles().orEmpty()
            .filter { it.isFile && it.name.startsWith("quran_") && it.name.endsWith(".mp3") && it.length() > 1024L }
        val keys = files.map { it.name.removePrefix("quran_").removeSuffix(".mp3") }.toSet()
        val total = files.sumOf { it.length() }
        _snapshot.update { it.copy(downloadedKeys = keys, totalBytes = total) }
    }

    fun downloadSurah(reciter: ReciterInfo, surahNumber: Int) {
        val key = AudioUrlBuilder.downloadKey(reciter.id, surahNumber)
        if (activeJobs.containsKey(key)) return

        val job = scope.launch {
            val target = File(audioDir, AudioUrlBuilder.downloadFileName(reciter.id, surahNumber))
            val part = File(audioDir, "${target.name}.part")
            var conn: HttpURLConnection? = null
            try {
                _snapshot.update { it.copy(activeProgress = it.activeProgress + (key to 0f), lastError = null) }
                val url = URL(AudioUrlBuilder.surahUrl(reciter, surahNumber))
                conn = (url.openConnection() as HttpURLConnection).apply {
                    connectTimeout = 15_000
                    readTimeout = 30_000
                    instanceFollowRedirects = true
                }
                val code = conn.responseCode
                if (code !in 200..299) {
                    throw IllegalStateException("تعذر التحميل (رمز $code)")
                }
                val totalLength = conn.contentLengthLong
                var downloaded = 0L
                var lastEmitTime = 0L

                conn.inputStream.use { input ->
                    part.outputStream().use { output ->
                        val buffer = ByteArray(16 * 1024)
                        while (isActive) {
                            val read = input.read(buffer)
                            if (read == -1) break
                            output.write(buffer, 0, read)
                            downloaded += read
                            val now = System.currentTimeMillis()
                            if (now - lastEmitTime >= 150L) {
                                lastEmitTime = now
                                val ratio = if (totalLength > 0L) {
                                    (downloaded.toFloat() / totalLength.toFloat()).coerceIn(0f, 0.99f)
                                } else {
                                    0.1f
                                }
                                _snapshot.update { it.copy(activeProgress = it.activeProgress + (key to ratio)) }
                            }
                        }
                    }
                }

                if (!isActive) {
                    part.delete()
                    return@launch
                }

                if (target.exists()) target.delete()
                if (!part.renameTo(target)) {
                    part.copyTo(target, overwrite = true)
                    part.delete()
                }
                refreshIndex()
            } catch (_: CancellationException) {
                part.delete()
            } catch (t: Throwable) {
                part.delete()
                _snapshot.update {
                    it.copy(lastError = t.localizedMessage ?: "تعذر تحميل السورة. تحقق من اتصال الإنترنت.")
                }
            } finally {
                conn?.disconnect()
                activeJobs.remove(key)
                _snapshot.update { it.copy(activeProgress = it.activeProgress - key) }
            }
        }
        activeJobs[key] = job
    }

    fun cancelDownload(reciterId: String, surahNumber: Int) {
        val key = AudioUrlBuilder.downloadKey(reciterId, surahNumber)
        activeJobs.remove(key)?.cancel()
        _snapshot.update { it.copy(activeProgress = it.activeProgress - key) }
    }

    fun deleteSurah(reciterId: String, surahNumber: Int) {
        scope.launch {
            cancelDownload(reciterId, surahNumber)
            File(audioDir, AudioUrlBuilder.downloadFileName(reciterId, surahNumber)).delete()
            refreshIndex()
        }
    }

    fun clearError() {
        _snapshot.update { it.copy(lastError = null) }
    }
}
