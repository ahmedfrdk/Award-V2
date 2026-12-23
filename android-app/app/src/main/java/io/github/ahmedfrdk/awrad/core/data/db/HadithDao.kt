package io.github.ahmedfrdk.awrad.core.data.db

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

data class HadithSearchRow(
    val rowId: Long,
    val bookId: String,
    val bookTitle: String,
    val chapterNumber: Int,
    val chapterTitle: String,
    val hadithNumber: Int,
    val textArabic: String
)

@Dao
interface HadithDao {

    @Query("SELECT * FROM hadith_books ORDER BY downloadedAtMillis DESC")
    fun observeDownloadedBooks(): Flow<List<HadithBookEntity>>

    @Query("SELECT * FROM hadith_books WHERE id = :bookId LIMIT 1")
    suspend fun getBook(bookId: String): HadithBookEntity?

    @Upsert
    suspend fun upsertBook(book: HadithBookEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertChapters(chapters: List<HadithChapterEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertHadiths(hadiths: List<HadithEntity>)

    @Query("DELETE FROM hadiths WHERE bookId = :bookId")
    suspend fun deleteHadithsByBook(bookId: String)

    @Query("DELETE FROM hadith_chapters WHERE bookId = :bookId")
    suspend fun deleteChaptersByBook(bookId: String)

    @Query("DELETE FROM hadith_books WHERE id = :bookId")
    suspend fun deleteBookRecord(bookId: String)

    @Query("SELECT * FROM hadith_chapters WHERE bookId = :bookId ORDER BY chapterNumber ASC")
    suspend fun getChapters(bookId: String): List<HadithChapterEntity>

    @Query(
        """
        SELECT * FROM hadiths
        WHERE bookId = :bookId AND chapterNumber = :chapterNumber
        ORDER BY hadithNumber ASC, rowid ASC
        """
    )
    suspend fun getHadithsByChapter(bookId: String, chapterNumber: Int): List<HadithEntity>

    @Query(
        """
        SELECT
            h.rowid AS rowId,
            h.bookId AS bookId,
            b.title AS bookTitle,
            h.chapterNumber AS chapterNumber,
            COALESCE(c.title, 'أحاديث الكتاب') AS chapterTitle,
            h.hadithNumber AS hadithNumber,
            h.textArabic AS textArabic
        FROM hadiths h
        JOIN hadiths_fts f ON h.rowid = f.rowid
        JOIN hadith_books b ON b.id = h.bookId
        LEFT JOIN hadith_chapters c ON c.bookId = h.bookId AND c.chapterNumber = h.chapterNumber
        WHERE hadiths_fts MATCH :ftsQuery
          AND (:bookId IS NULL OR h.bookId = :bookId)
        ORDER BY h.bookId ASC, h.hadithNumber ASC
        LIMIT :limit
        """
    )
    suspend fun searchHadithsFts(
        ftsQuery: String,
        bookId: String?,
        limit: Int = 80
    ): List<HadithSearchRow>

    @Query(
        """
        SELECT
            h.rowid AS rowId,
            h.bookId AS bookId,
            b.title AS bookTitle,
            h.chapterNumber AS chapterNumber,
            COALESCE(c.title, 'أحاديث الكتاب') AS chapterTitle,
            h.hadithNumber AS hadithNumber,
            h.textArabic AS textArabic
        FROM hadiths h
        JOIN hadith_books b ON b.id = h.bookId
        LEFT JOIN hadith_chapters c ON c.bookId = h.bookId AND c.chapterNumber = h.chapterNumber
        WHERE h.textNormalized LIKE '%' || :normalizedQuery || '%'
          AND (:bookId IS NULL OR h.bookId = :bookId)
        ORDER BY h.bookId ASC, h.hadithNumber ASC
        LIMIT :limit
        """
    )
    suspend fun searchHadithsLike(
        normalizedQuery: String,
        bookId: String?,
        limit: Int = 80
    ): List<HadithSearchRow>

    @Query("SELECT * FROM hadith_favorites ORDER BY createdAtMillis DESC")
    fun observeFavorites(): Flow<List<HadithFavoriteEntity>>

    @Query("SELECT * FROM hadith_favorites WHERE bookId = :bookId AND hadithNumber = :hadithNumber LIMIT 1")
    suspend fun getFavorite(bookId: String, hadithNumber: Int): HadithFavoriteEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertFavorite(favorite: HadithFavoriteEntity)

    @Query("UPDATE hadith_favorites SET note = :note WHERE bookId = :bookId AND hadithNumber = :hadithNumber")
    suspend fun updateFavoriteNote(bookId: String, hadithNumber: Int, note: String)

    @Query("DELETE FROM hadith_favorites WHERE bookId = :bookId AND hadithNumber = :hadithNumber")
    suspend fun deleteFavorite(bookId: String, hadithNumber: Int)
}
