package io.github.ahmedfrdk.awrad.core.data.db

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.Fts4
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(tableName = "surahs")
data class SurahEntity(
    @PrimaryKey val id: Int,
    val name: String,
    val englishName: String,
    val revelationType: String,
    val ayahCount: Int,
    val startPage: Int,
    val endPage: Int,
    val hasBasmalaHeader: Boolean
)

@Entity(
    tableName = "ayahs",
    indices = [
        Index(value = ["pageNumber"]),
        Index(value = ["surahNumber"]),
        Index(value = ["juzNumber"])
    ]
)
data class AyahEntity(
    @PrimaryKey
    @ColumnInfo(name = "rowid")
    val globalNumber: Int,
    val surahNumber: Int,
    val ayahNumber: Int,
    val pageNumber: Int,
    val juzNumber: Int,
    val hizbQuarter: Int,
    val isSajda: Boolean,
    val textUthmani: String,
    val textClean: String,
    val textNormalized: String,
    val basmalaPrefixLen: Int
)

/**
 * External-content FTS4 index pointing at `ayahs.textNormalized`
 * so full-text search adds zero duplicate Quran text to the database.
 */
@Fts4(contentEntity = AyahEntity::class)
@Entity(tableName = "ayahs_fts")
data class AyahFtsEntity(
    val textNormalized: String
)

@Entity(
    tableName = "tafsir",
    primaryKeys = ["surahNumber", "ayahNumber"]
)
data class TafsirEntity(
    val surahNumber: Int,
    val ayahNumber: Int,
    val text: String
)

@Entity(tableName = "quran_bookmarks")
data class QuranBookmarkEntity(
    @PrimaryKey val pageNumber: Int,
    val label: String,
    val surahNumber: Int,
    val ayahNumber: Int,
    val createdAtMillis: Long
)

@Entity(
    tableName = "quran_highlights",
    indices = [
        Index(value = ["pageNumber"]),
        Index(value = ["surahNumber", "ayahNumber"], unique = true)
    ]
)
data class QuranHighlightEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val surahNumber: Int,
    val ayahNumber: Int,
    val pageNumber: Int,
    val colorKey: String,
    val note: String,
    val createdAtMillis: Long
)
