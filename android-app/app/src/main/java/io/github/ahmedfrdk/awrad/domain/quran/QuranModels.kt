package io.github.ahmedfrdk.awrad.domain.quran

enum class QuranPaperMode(val arabicName: String) {
    PARCHMENT("ورقي دافئ"),
    CRISP("أبيض ناصع"),
    SEPIA("سيبيا هادئ"),
    NIGHT("ليلي");

    companion object {
        fun fromStorage(raw: String?): QuranPaperMode =
            entries.firstOrNull { it.name == raw } ?: PARCHMENT
    }
}

enum class HighlightColor(val key: String, val arabicName: String) {
    GOLD("GOLD", "ذهبي"),
    EMERALD("EMERALD", "زمردي"),
    SKY("SKY", "أزرق هادئ"),
    ROSE("ROSE", "وردي خفيف");

    companion object {
        fun fromKey(key: String?): HighlightColor =
            entries.firstOrNull { it.key == key } ?: GOLD
    }
}

data class SurahInfo(
    val id: Int,
    val name: String,
    val englishName: String,
    val revelationType: String,
    val ayahCount: Int,
    val startPage: Int,
    val endPage: Int,
    val hasBasmalaHeader: Boolean
) {
    val revelationArabic: String
        get() = if (revelationType.equals("Meccan", ignoreCase = true)) "مكية" else "مدنية"
}

data class AyahInfo(
    val globalNumber: Int,
    val surahNumber: Int,
    val ayahNumber: Int,
    val pageNumber: Int,
    val juzNumber: Int,
    val hizbQuarter: Int,
    val isSajda: Boolean,
    /** Verbatim Uthmani text — never modified or stripped in storage. */
    val textUthmani: String,
    val textClean: String,
    /** Pre-verified character offset after Basmala on ayah 1 (0 if none). */
    val basmalaPrefixLen: Int
)

data class PageSegment(
    val surah: SurahInfo,
    val showSurahHeader: Boolean,
    val showBasmalaHeader: Boolean,
    val ayahs: List<AyahInfo>
)

data class JuzInfo(
    val juzNumber: Int,
    val startPage: Int,
    val startSurahName: String
)

data class QuranSearchResult(
    val ayah: AyahInfo,
    val surahName: String
)

data class QuranBookmark(
    val pageNumber: Int,
    val label: String,
    val surahNumber: Int,
    val ayahNumber: Int,
    val createdAtMillis: Long
)

data class QuranHighlight(
    val id: Int,
    val surahNumber: Int,
    val ayahNumber: Int,
    val pageNumber: Int,
    val color: HighlightColor,
    val note: String,
    val createdAtMillis: Long
)
