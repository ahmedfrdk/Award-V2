package io.github.ahmedfrdk.awrad.core.data.db

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.Fts4
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(tableName = "hadith_books")
data class HadithBookEntity(
    @PrimaryKey val id: String,
    val title: String,
    val chapterCount: Int,
    val hadithCount: Int,
    val sizeBytes: Long,
    val downloadedAtMillis: Long
)

@Entity(
    tableName = "hadith_chapters",
    indices = [
        Index(value = ["bookId", "chapterNumber"], unique = true),
        Index(value = ["bookId"])
    ]
)
data class HadithChapterEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val bookId: String,
    val chapterNumber: Int,
    val title: String,
    val hadithCount: Int
)

@Entity(
    tableName = "hadiths",
    indices = [
        Index(value = ["bookId", "chapterNumber"]),
        Index(value = ["bookId", "hadithNumber"])
    ]
)
data class HadithEntity(
    @PrimaryKey(autoGenerate = true)
    @ColumnInfo(name = "rowid")
    val rowId: Long = 0,
    val bookId: String,
    val chapterNumber: Int,
    val hadithNumber: Int,
    val textArabic: String,
    val textNormalized: String
)

/**
 * External-content FTS4 index pointing at `hadiths.textNormalized`
 * so full-text search adds zero duplicate hadith text to SQLite.
 */
@Fts4(contentEntity = HadithEntity::class)
@Entity(tableName = "hadiths_fts")
data class HadithFtsEntity(
    val textNormalized: String
)

/**
 * Stored independently from downloaded books so user favorites and notes
 * remain intact even when a book is deleted to free storage space.
 */
@Entity(
    tableName = "hadith_favorites",
    indices = [
        Index(value = ["bookId", "hadithNumber"], unique = true)
    ]
)
data class HadithFavoriteEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val bookId: String,
    val bookTitle: String,
    val chapterTitle: String,
    val chapterNumber: Int,
    val hadithNumber: Int,
    val textArabic: String,
    val note: String,
    val createdAtMillis: Long
)
