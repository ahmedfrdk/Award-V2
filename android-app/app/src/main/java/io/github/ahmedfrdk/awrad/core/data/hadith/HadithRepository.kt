package io.github.ahmedfrdk.awrad.core.data.hadith

import androidx.room.withTransaction
import io.github.ahmedfrdk.awrad.core.data.db.AwradDatabase
import io.github.ahmedfrdk.awrad.core.data.db.HadithBookEntity
import io.github.ahmedfrdk.awrad.core.data.db.HadithDao
import io.github.ahmedfrdk.awrad.core.data.db.HadithFavoriteEntity
import io.github.ahmedfrdk.awrad.domain.hadith.HadithBookSpec
import io.github.ahmedfrdk.awrad.domain.hadith.HadithCatalog
import io.github.ahmedfrdk.awrad.domain.hadith.HadithChapterInfo
import io.github.ahmedfrdk.awrad.domain.hadith.HadithDownloadPhase
import io.github.ahmedfrdk.awrad.domain.hadith.HadithDownloadState
import io.github.ahmedfrdk.awrad.domain.hadith.HadithDownloadedBookInfo
import io.github.ahmedfrdk.awrad.domain.hadith.HadithFavoriteInfo
import io.github.ahmedfrdk.awrad.domain.hadith.HadithHelper
import io.github.ahmedfrdk.awrad.domain.hadith.HadithInfo
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.concurrent.ConcurrentHashMap
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class HadithRepository @Inject constructor(
    private val database: AwradDatabase,
    private val dao: HadithDao,
    private val downloader: HadithBookDownloader,
    private val parser: HadithJsonStreamParser
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val activeJobs = ConcurrentHashMap<String, Job>()

    private val _downloads = MutableStateFlow<Map<String, HadithDownloadState>>(emptyMap())
    val downloads: StateFlow<Map<String, HadithDownloadState>> = _downloads.asStateFlow()

    private val _remoteSizes = MutableStateFlow<Map<String, Long>>(emptyMap())
    val remoteSizes: StateFlow<Map<String, Long>> = _remoteSizes.asStateFlow()

    private val _events = MutableSharedFlow<String>(extraBufferCapacity = 8)
    val events: SharedFlow<String> = _events.asSharedFlow()

    fun observeDownloadedBooks(): Flow<List<HadithDownloadedBookInfo>> =
        dao.observeDownloadedBooks().map { rows ->
            rows.mapNotNull { row ->
                val spec = HadithCatalog.findById(row.id) ?: return@mapNotNull null
                HadithDownloadedBookInfo(
                    id = row.id,
                    title = row.title.ifBlank { spec.title },
                    author = spec.author,
                    group = spec.group,
                    chapterCount = row.chapterCount,
                    hadithCount = row.hadithCount,
                    sizeBytes = row.sizeBytes,
                    downloadedAtMillis = row.downloadedAtMillis,
                    gradingNote = spec.gradingNote
                )
            }
        }

    fun observeFavorites(): Flow<List<HadithFavoriteInfo>> =
        dao.observeFavorites().map { rows ->
            rows.map {
                HadithFavoriteInfo(
                    bookId = it.bookId,
                    bookTitle = it.bookTitle,
                    chapterNumber = it.chapterNumber,
                    chapterTitle = it.chapterTitle,
                    hadithNumber = it.hadithNumber,
                    textArabic = it.textArabic,
                    note = it.note,
                    createdAtMillis = it.createdAtMillis
                )
            }
        }

    fun prefetchRemoteSizes() {
        HadithCatalog.books.forEach { spec ->
            if (_remoteSizes.value.containsKey(spec.id)) return@forEach
            scope.launch {
                val size = downloader.fetchRemoteSizeBytes(spec.downloadUrl) ?: return@launch
                _remoteSizes.update { current -> current + (spec.id to size) }
            }
        }
    }

    fun startDownload(spec: HadithBookSpec) {
        if (activeJobs[spec.id]?.isActive == true) return
        val job = scope.launch {
            var tempFile: DownloadedTempFile? = null
            try {
                _downloads.update {
                    it + (spec.id to HadithDownloadState(
                        bookId = spec.id,
                        phase = HadithDownloadPhase.DOWNLOADING,
                        progress = 0f
                    ))
                }

                tempFile = downloader.downloadToTempFile(
                    bookId = spec.id,
                    url = spec.downloadUrl
                ) { read, total ->
                    _downloads.update { current ->
                        current + (spec.id to HadithDownloadState(
                            bookId = spec.id,
                            phase = HadithDownloadPhase.DOWNLOADING,
                            progress = HadithHelper.computeDownloadFraction(read, total),
                            bytesRead = read,
                            totalBytes = total
                        ))
                    }
                }

                _downloads.update { current ->
                    current + (spec.id to HadithDownloadState(
                        bookId = spec.id,
                        phase = HadithDownloadPhase.INDEXING,
                        progress = -1f,
                        bytesRead = tempFile.sizeBytes,
                        totalBytes = tempFile.sizeBytes
                    ))
                }

                database.withTransaction {
                    dao.deleteHadithsByBook(spec.id)
                    dao.deleteChaptersByBook(spec.id)

                    val summary = parser.parseAndEmit(
                        file = tempFile.file,
                        bookId = spec.id,
                        fallbackTitle = spec.title
                    ) { batch, totalSoFar ->
                        dao.insertHadiths(batch)
                        if (totalSoFar % 1500 == 0 || totalSoFar == 500) {
                            _downloads.update { current ->
                                current + (spec.id to HadithDownloadState(
                                    bookId = spec.id,
                                    phase = HadithDownloadPhase.INDEXING,
                                    progress = -1f,
                                    bytesRead = tempFile.sizeBytes,
                                    totalBytes = tempFile.sizeBytes,
                                    indexedCount = totalSoFar
                                ))
                            }
                        }
                    }

                    dao.insertChapters(summary.chapters)
                    dao.upsertBook(
                        HadithBookEntity(
                            id = spec.id,
                            title = summary.title,
                            chapterCount = summary.chapters.size,
                            hadithCount = summary.hadithCount,
                            sizeBytes = tempFile.sizeBytes,
                            downloadedAtMillis = System.currentTimeMillis()
                        )
                    )
                }

                _events.tryEmit("تم تحميل وفهرسة ${spec.title} بنجاح")
            } catch (_: CancellationException) {
                _events.tryEmit("تم إلغاء تحميل ${spec.title}")
            } catch (e: Exception) {
                _events.tryEmit(e.message ?: "تعذّر تحميل ${spec.title}، تحقق من الاتصال بالإنترنت")
            } finally {
                tempFile?.file?.takeIf { it.exists() }?.delete()
                _downloads.update { it - spec.id }
                activeJobs.remove(spec.id)
            }
        }
        activeJobs[spec.id] = job
    }

    fun cancelDownload(bookId: String) {
        downloader.requestCancel(bookId)
        activeJobs[bookId]?.cancel()
    }

    suspend fun deleteBook(bookId: String) = withContext(Dispatchers.IO) {
        database.withTransaction {
            dao.deleteHadithsByBook(bookId)
            dao.deleteChaptersByBook(bookId)
            dao.deleteBookRecord(bookId)
        }
        _events.tryEmit("تم حذف الكتاب مع بقاء الأحاديث المفضلة محفوظة")
    }

    suspend fun getChapters(bookId: String): List<HadithChapterInfo> = withContext(Dispatchers.IO) {
        dao.getChapters(bookId).map {
            HadithChapterInfo(
                bookId = it.bookId,
                chapterNumber = it.chapterNumber,
                title = it.title,
                hadithCount = it.hadithCount
            )
        }
    }

    suspend fun getHadithsByChapter(
        bookId: String,
        bookTitle: String,
        chapterNumber: Int,
        chapterTitle: String
    ): List<HadithInfo> = withContext(Dispatchers.IO) {
        dao.getHadithsByChapter(bookId, chapterNumber).map {
            HadithInfo(
                bookId = it.bookId,
                bookTitle = bookTitle,
                chapterNumber = it.chapterNumber,
                chapterTitle = chapterTitle,
                hadithNumber = it.hadithNumber,
                textArabic = it.textArabic
            )
        }
    }

    suspend fun searchHadiths(query: String, bookIdFilter: String? = null): List<HadithInfo> =
        withContext(Dispatchers.IO) {
            val ftsQuery = HadithHelper.buildFtsQuery(query) ?: return@withContext emptyList()
            val normalized = HadithHelper.normalizeForSearch(query)
            val rows = try {
                dao.searchHadithsFts(ftsQuery, bookIdFilter, limit = 80)
            } catch (_: Exception) {
                dao.searchHadithsLike(normalized, bookIdFilter, limit = 80)
            }
            rows.map {
                HadithInfo(
                    bookId = it.bookId,
                    bookTitle = it.bookTitle,
                    chapterNumber = it.chapterNumber,
                    chapterTitle = it.chapterTitle,
                    hadithNumber = it.hadithNumber,
                    textArabic = it.textArabic
                )
            }
        }

    suspend fun toggleFavorite(hadith: HadithInfo): Boolean = withContext(Dispatchers.IO) {
        val existing = dao.getFavorite(hadith.bookId, hadith.hadithNumber)
        if (existing != null) {
            dao.deleteFavorite(hadith.bookId, hadith.hadithNumber)
            false
        } else {
            dao.upsertFavorite(
                HadithFavoriteEntity(
                    bookId = hadith.bookId,
                    bookTitle = hadith.bookTitle,
                    chapterTitle = hadith.chapterTitle,
                    chapterNumber = hadith.chapterNumber,
                    hadithNumber = hadith.hadithNumber,
                    textArabic = hadith.textArabic,
                    note = "",
                    createdAtMillis = System.currentTimeMillis()
                )
            )
            true
        }
    }

    suspend fun updateFavoriteNote(bookId: String, hadithNumber: Int, note: String) =
        withContext(Dispatchers.IO) {
            dao.updateFavoriteNote(bookId, hadithNumber, note.trim())
        }

    suspend fun removeFavorite(bookId: String, hadithNumber: Int) =
        withContext(Dispatchers.IO) {
            dao.deleteFavorite(bookId, hadithNumber)
        }
}
