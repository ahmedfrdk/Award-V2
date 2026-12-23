package io.github.ahmedfrdk.awrad.core.data.hadith

import android.content.Context
import dagger.hilt.android.qualifiers.ApplicationContext
import io.github.ahmedfrdk.awrad.domain.hadith.HadithHelper
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicBoolean
import javax.inject.Inject
import javax.inject.Singleton

data class DownloadedTempFile(
    val file: File,
    val sizeBytes: Long
)

@Singleton
class HadithBookDownloader @Inject constructor(
    @ApplicationContext private val context: Context
) {
    private val cancelFlags = ConcurrentHashMap<String, AtomicBoolean>()

    private fun downloadsDir(): File = File(context.cacheDir, "hadith_downloads").apply { mkdirs() }

    fun requestCancel(bookId: String) {
        cancelFlags[bookId]?.set(true)
    }

    suspend fun fetchRemoteSizeBytes(url: String): Long? = withContext(Dispatchers.IO) {
        if (!HadithHelper.isAllowedDownloadUrl(url)) return@withContext null
        var conn: HttpURLConnection? = null
        try {
            conn = (URL(url).openConnection() as HttpURLConnection).apply {
                requestMethod = "HEAD"
                connectTimeout = 8_000
                readTimeout = 8_000
                instanceFollowRedirects = true
            }
            if (conn.responseCode in 200..299) {
                val len = conn.contentLengthLong
                if (len > 0L) len else null
            } else {
                null
            }
        } catch (_: Exception) {
            null
        } finally {
            conn?.disconnect()
        }
    }

    suspend fun downloadToTempFile(
        bookId: String,
        url: String,
        onProgress: (bytesRead: Long, totalBytes: Long) -> Unit
    ): DownloadedTempFile = withContext(Dispatchers.IO) {
        require(HadithHelper.isAllowedDownloadUrl(url)) {
            "رابط التحميل غير موثوق."
        }

        val cancelFlag = AtomicBoolean(false)
        cancelFlags[bookId] = cancelFlag
        val partFile = File(downloadsDir(), "$bookId.json.part")
        if (partFile.exists()) partFile.delete()

        var conn: HttpURLConnection? = null
        try {
            conn = (URL(url).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 15_000
                readTimeout = 30_000
                instanceFollowRedirects = true
            }

            val code = conn.responseCode
            if (code !in 200..299) {
                throw IllegalStateException("فشل التحميل: الخادم لم يستجب (كود $code).")
            }

            val totalBytes = conn.contentLengthLong
            var bytesRead = 0L
            var lastEmitMillis = 0L
            val buffer = ByteArray(16 * 1024)

            conn.inputStream.buffered().use { input ->
                FileOutputStream(partFile).use { output ->
                    while (true) {
                        currentCoroutineContext().ensureActive()
                        if (cancelFlag.get()) {
                            throw CancellationException("تم إلغاء التحميل.")
                        }
                        val count = input.read(buffer)
                        if (count == -1) break
                        output.write(buffer, 0, count)
                        bytesRead += count

                        val now = System.currentTimeMillis()
                        if (now - lastEmitMillis >= 120L) {
                            lastEmitMillis = now
                            onProgress(bytesRead, totalBytes)
                        }
                    }
                    output.flush()
                }
            }

            if (bytesRead <= 0L) {
                throw IllegalStateException("الملف المحمّل فارغ.")
            }

            onProgress(bytesRead, if (totalBytes > 0L) totalBytes else bytesRead)
            DownloadedTempFile(file = partFile, sizeBytes = bytesRead)
        } catch (t: Throwable) {
            if (partFile.exists()) partFile.delete()
            throw t
        } finally {
            conn?.disconnect()
            cancelFlags.remove(bookId)
        }
    }
}
