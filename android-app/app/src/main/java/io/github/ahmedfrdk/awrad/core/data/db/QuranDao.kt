package io.github.ahmedfrdk.awrad.core.data.db

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

@Dao
interface QuranDao {

    @Query("SELECT COUNT(*) FROM surahs")
    suspend fun countSurahs(): Int

    @Query("SELECT COUNT(*) FROM ayahs")
    suspend fun countAyahs(): Int

    @Query("SELECT COUNT(*) FROM tafsir")
    suspend fun countTafsir(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertSurahs(items: List<SurahEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAyahs(items: List<AyahEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTafsir(items: List<TafsirEntity>)

    @Query("SELECT * FROM surahs ORDER BY id ASC")
    fun observeSurahs(): Flow<List<SurahEntity>>

    @Query("SELECT * FROM surahs ORDER BY id ASC")
    suspend fun getAllSurahs(): List<SurahEntity>

    @Query("SELECT * FROM ayahs WHERE pageNumber = :pageNumber ORDER BY rowid ASC")
    suspend fun getAyahsByPage(pageNumber: Int): List<AyahEntity>

    @Query(
        """
        SELECT juzNumber, pageNumber AS startPage, surahNumber AS startSurah
        FROM ayahs
        WHERE rowid IN (SELECT MIN(rowid) FROM ayahs GROUP BY juzNumber)
        ORDER BY juzNumber ASC
        """
    )
    suspend fun getJuzStarts(): List<JuzStartRow>

    @Query(
        """
        SELECT a.* FROM ayahs a
        JOIN ayahs_fts f ON a.rowid = f.rowid
        WHERE ayahs_fts MATCH :ftsQuery
        ORDER BY a.rowid ASC
        LIMIT :limit
        """
    )
    suspend fun searchAyahsFts(ftsQuery: String, limit: Int = 50): List<AyahEntity>

    @Query(
        """
        SELECT * FROM ayahs
        WHERE textNormalized LIKE '%' || :normalizedQuery || '%'
        ORDER BY rowid ASC
        LIMIT :limit
        """
    )
    suspend fun searchAyahsLike(normalizedQuery: String, limit: Int = 50): List<AyahEntity>

    @Query("SELECT text FROM tafsir WHERE surahNumber = :surahNumber AND ayahNumber = :ayahNumber LIMIT 1")
    suspend fun getTafsirText(surahNumber: Int, ayahNumber: Int): String?

    @Query("SELECT * FROM quran_bookmarks ORDER BY createdAtMillis DESC")
    fun observeBookmarks(): Flow<List<QuranBookmarkEntity>>

    @Query("SELECT * FROM quran_bookmarks WHERE pageNumber = :pageNumber LIMIT 1")
    suspend fun getBookmark(pageNumber: Int): QuranBookmarkEntity?

    @Upsert
    suspend fun upsertBookmark(bookmark: QuranBookmarkEntity)

    @Query("DELETE FROM quran_bookmarks WHERE pageNumber = :pageNumber")
    suspend fun deleteBookmark(pageNumber: Int)

    @Query("SELECT * FROM quran_highlights ORDER BY createdAtMillis DESC")
    fun observeAllHighlights(): Flow<List<QuranHighlightEntity>>

    @Query("SELECT * FROM quran_highlights WHERE pageNumber = :pageNumber ORDER BY ayahNumber ASC")
    fun observeHighlightsForPage(pageNumber: Int): Flow<List<QuranHighlightEntity>>

    @Query("SELECT * FROM quran_highlights WHERE surahNumber = :surahNumber AND ayahNumber = :ayahNumber LIMIT 1")
    suspend fun getHighlight(surahNumber: Int, ayahNumber: Int): QuranHighlightEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertHighlight(highlight: QuranHighlightEntity)

    @Query("DELETE FROM quran_highlights WHERE id = :id")
    suspend fun deleteHighlightById(id: Int)
}

data class JuzStartRow(
    val juzNumber: Int,
    val startPage: Int,
    val startSurah: Int
)
