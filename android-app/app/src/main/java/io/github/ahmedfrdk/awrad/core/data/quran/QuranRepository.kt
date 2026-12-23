package io.github.ahmedfrdk.awrad.core.data.quran

import android.content.Context
import androidx.room.withTransaction
import dagger.hilt.android.qualifiers.ApplicationContext
import io.github.ahmedfrdk.awrad.core.data.db.AyahEntity
import io.github.ahmedfrdk.awrad.core.data.db.AwradDatabase
import io.github.ahmedfrdk.awrad.core.data.db.QuranBookmarkEntity
import io.github.ahmedfrdk.awrad.core.data.db.QuranDao
import io.github.ahmedfrdk.awrad.core.data.db.QuranHighlightEntity
import io.github.ahmedfrdk.awrad.core.data.db.SurahEntity
import io.github.ahmedfrdk.awrad.core.data.db.TafsirEntity
import io.github.ahmedfrdk.awrad.domain.quran.AyahInfo
import io.github.ahmedfrdk.awrad.domain.quran.HighlightColor
import io.github.ahmedfrdk.awrad.domain.quran.JuzInfo
import io.github.ahmedfrdk.awrad.domain.quran.PageSegment
import io.github.ahmedfrdk.awrad.domain.quran.QuranBookmark
import io.github.ahmedfrdk.awrad.domain.quran.QuranHighlight
import io.github.ahmedfrdk.awrad.domain.quran.QuranSearchResult
import io.github.ahmedfrdk.awrad.domain.quran.QuranTextHelper
import io.github.ahmedfrdk.awrad.domain.quran.SurahInfo
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import javax.inject.Inject
import javax.inject.Singleton

sealed interface QuranSeedState {
    data object Idle : QuranSeedState
    data class Seeding(val message: String) : QuranSeedState
    data object Ready : QuranSeedState
    data class Error(val message: String) : QuranSeedState
}

@Singleton
class QuranRepository @Inject constructor(
    @ApplicationContext private val context: Context,
    private val database: AwradDatabase,
    private val dao: QuranDao
) {
    private val seedMutex = Mutex()
    private val _seedState = MutableStateFlow<QuranSeedState>(QuranSeedState.Idle)
    val seedState: StateFlow<QuranSeedState> = _seedState.asStateFlow()

    @Volatile
    private var cachedSurahMap: Map<Int, SurahInfo> = emptyMap()

    suspend fun ensureSeeded() {
        if (_seedState.value == QuranSeedState.Ready) return
        seedMutex.withLock {
            if (_seedState.value == QuranSeedState.Ready) return
            withContext(Dispatchers.IO) {
                try {
                    val surahCount = dao.countSurahs()
                    val ayahCount = dao.countAyahs()
                    val tafsirCount = dao.countTafsir()
                    if (surahCount == 114 && ayahCount == 6236 && tafsirCount == 6236) {
                        warmSurahMap()
                        _seedState.value = QuranSeedState.Ready
                        return@withContext
                    }

                    _seedState.value = QuranSeedState.Seeding("جارٍ تجهيز المصحف والتفسير للعمل دون اتصال...")

                    val surahEntities = readSurahsFromAssets()
                    val ayahEntities = readAyahsFromAssets()
                    val tafsirEntities = readTafsirFromAssets()

                    database.withTransaction {
                        if (surahCount != 114) {
                            dao.insertSurahs(surahEntities)
                        }
                        if (ayahCount != 6236) {
                            ayahEntities.chunked(500).forEach { dao.insertAyahs(it) }
                        }
                        if (tafsirCount != 6236) {
                            tafsirEntities.chunked(500).forEach { dao.insertTafsir(it) }
                        }
                    }

                    warmSurahMap()
                    _seedState.value = QuranSeedState.Ready
                } catch (t: Throwable) {
                    _seedState.value = QuranSeedState.Error(
                        t.localizedMessage ?: "تعذر تجهيز بيانات المصحف المحلية"
                    )
                }
            }
        }
    }

    private suspend fun warmSurahMap() {
        cachedSurahMap = dao.getAllSurahs().associate { it.id to it.toDomain() }
    }

    private suspend fun surahMap(): Map<Int, SurahInfo> {
        if (cachedSurahMap.size == 114) return cachedSurahMap
        warmSurahMap()
        return cachedSurahMap
    }

    fun observeSurahs(): Flow<List<SurahInfo>> =
        dao.observeSurahs().map { list -> list.map { it.toDomain() } }

    suspend fun getJuzList(): List<JuzInfo> = withContext(Dispatchers.IO) {
        ensureSeeded()
        val map = surahMap()
        dao.getJuzStarts().map { row ->
            JuzInfo(
                juzNumber = row.juzNumber,
                startPage = row.startPage,
                startSurahName = map[row.startSurah]?.name ?: "سورة ${row.startSurah}"
            )
        }
    }

    suspend fun getPageSegments(pageNumber: Int): List<PageSegment> = withContext(Dispatchers.IO) {
        ensureSeeded()
        val safePage = pageNumber.coerceIn(1, 604)
        val ayahs = dao.getAyahsByPage(safePage).map { it.toDomain() }
        QuranTextHelper.groupPageIntoSegments(ayahs, surahMap())
    }

    suspend fun searchAyahs(query: String, limit: Int = 50): List<QuranSearchResult> =
        withContext(Dispatchers.IO) {
            ensureSeeded()
            val normalized = QuranTextHelper.normalizeArabicForSearch(query)
            if (normalized.length < 2) return@withContext emptyList()
            val ftsQuery = QuranTextHelper.buildFtsPrefixQuery(query)
            val rows = try {
                if (ftsQuery != null) dao.searchAyahsFts(ftsQuery, limit) else emptyList()
            } catch (_: Throwable) {
                dao.searchAyahsLike(normalized, limit)
            }.ifEmpty {
                dao.searchAyahsLike(normalized, limit)
            }
            val map = surahMap()
            rows.map { entity ->
                QuranSearchResult(
                    ayah = entity.toDomain(),
                    surahName = map[entity.surahNumber]?.name ?: "سورة ${entity.surahNumber}"
                )
            }
        }

    suspend fun getTafsir(surahNumber: Int, ayahNumber: Int): String = withContext(Dispatchers.IO) {
        ensureSeeded()
        dao.getTafsirText(surahNumber, ayahNumber)
            ?: "لا يتوفر تفسير مسجّل لهذه الآية حالياً."
    }

    fun observeBookmarks(): Flow<List<QuranBookmark>> =
        dao.observeBookmarks().map { list ->
            list.map {
                QuranBookmark(
                    pageNumber = it.pageNumber,
                    label = it.label,
                    surahNumber = it.surahNumber,
                    ayahNumber = it.ayahNumber,
                    createdAtMillis = it.createdAtMillis
                )
            }
        }

    suspend fun toggleBookmark(pageNumber: Int, surahNumber: Int, ayahNumber: Int, label: String): Boolean =
        withContext(Dispatchers.IO) {
            val safePage = pageNumber.coerceIn(1, 604)
            val existing = dao.getBookmark(safePage)
            if (existing != null) {
                dao.deleteBookmark(safePage)
                false
            } else {
                dao.upsertBookmark(
                    QuranBookmarkEntity(
                        pageNumber = safePage,
                        label = label,
                        surahNumber = surahNumber,
                        ayahNumber = ayahNumber,
                        createdAtMillis = System.currentTimeMillis()
                    )
                )
                true
            }
        }

    fun observeAllHighlights(): Flow<List<QuranHighlight>> =
        dao.observeAllHighlights().map { list -> list.map { it.toDomain() } }

    fun observeHighlightsForPage(pageNumber: Int): Flow<List<QuranHighlight>> =
        dao.observeHighlightsForPage(pageNumber.coerceIn(1, 604)).map { list ->
            list.map { it.toDomain() }
        }

    suspend fun saveHighlight(
        surahNumber: Int,
        ayahNumber: Int,
        pageNumber: Int,
        color: HighlightColor,
        note: String
    ) = withContext(Dispatchers.IO) {
        val existing = dao.getHighlight(surahNumber, ayahNumber)
        dao.upsertHighlight(
            QuranHighlightEntity(
                id = existing?.id ?: 0,
                surahNumber = surahNumber,
                ayahNumber = ayahNumber,
                pageNumber = pageNumber,
                colorKey = color.key,
                note = note.trim(),
                createdAtMillis = System.currentTimeMillis()
            )
        )
    }

    suspend fun deleteHighlight(id: Int) = withContext(Dispatchers.IO) {
        dao.deleteHighlightById(id)
    }

    private fun readSurahsFromAssets(): List<SurahEntity> {
        val raw = context.assets.open("surahs.json").bufferedReader(Charsets.UTF_8).use { it.readText() }
        val arr = JSONArray(raw)
        return List(arr.length()) { i ->
            val o = arr.getJSONObject(i)
            SurahEntity(
                id = o.getInt("id"),
                name = o.getString("name"),
                englishName = o.getString("englishName"),
                revelationType = o.getString("revelationType"),
                ayahCount = o.getInt("ayahCount"),
                startPage = o.getInt("startPage"),
                endPage = o.getInt("endPage"),
                hasBasmalaHeader = o.getBoolean("hasBasmalaHeader")
            )
        }
    }

    private fun readAyahsFromAssets(): List<AyahEntity> {
        val raw = context.assets.open("quran_uthmani.json").bufferedReader(Charsets.UTF_8).use { it.readText() }
        val root = JSONObject(raw)
        val arr = root.getJSONArray("ayahs")
        return List(arr.length()) { i ->
            val o = arr.getJSONObject(i)
            val clean = o.getString("c")
            AyahEntity(
                globalNumber = o.getInt("g"),
                surahNumber = o.getInt("s"),
                ayahNumber = o.getInt("a"),
                pageNumber = o.getInt("p"),
                juzNumber = o.getInt("j"),
                hizbQuarter = o.getInt("h"),
                isSajda = o.getBoolean("sj"),
                textUthmani = o.getString("u"),
                textClean = clean,
                textNormalized = QuranTextHelper.normalizeArabicForSearch(clean),
                basmalaPrefixLen = o.getInt("b")
            )
        }
    }

    private fun readTafsirFromAssets(): List<TafsirEntity> {
        val raw = context.assets.open("tafseer_muyassar.json").bufferedReader(Charsets.UTF_8).use { it.readText() }
        val arr = JSONArray(raw)
        return List(arr.length()) { i ->
            val o = arr.getJSONObject(i)
            TafsirEntity(
                surahNumber = o.getInt("s"),
                ayahNumber = o.getInt("a"),
                text = o.getString("t")
            )
        }
    }

    private fun SurahEntity.toDomain() = SurahInfo(
        id = id,
        name = name,
        englishName = englishName,
        revelationType = revelationType,
        ayahCount = ayahCount,
        startPage = startPage,
        endPage = endPage,
        hasBasmalaHeader = hasBasmalaHeader
    )

    private fun AyahEntity.toDomain() = AyahInfo(
        globalNumber = globalNumber,
        surahNumber = surahNumber,
        ayahNumber = ayahNumber,
        pageNumber = pageNumber,
        juzNumber = juzNumber,
        hizbQuarter = hizbQuarter,
        isSajda = isSajda,
        textUthmani = textUthmani,
        textClean = textClean,
        basmalaPrefixLen = basmalaPrefixLen
    )

    private fun QuranHighlightEntity.toDomain() = QuranHighlight(
        id = id,
        surahNumber = surahNumber,
        ayahNumber = ayahNumber,
        pageNumber = pageNumber,
        color = HighlightColor.fromKey(colorKey),
        note = note,
        createdAtMillis = createdAtMillis
    )
}
