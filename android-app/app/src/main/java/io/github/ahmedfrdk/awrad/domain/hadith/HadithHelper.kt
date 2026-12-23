package io.github.ahmedfrdk.awrad.domain.hadith

import io.github.ahmedfrdk.awrad.domain.quran.QuranTextHelper
import java.util.Locale

object HadithHelper {

    fun buildFtsQuery(userQuery: String): String? =
        QuranTextHelper.buildFtsPrefixQuery(userQuery)

    fun normalizeForSearch(text: String): String =
        QuranTextHelper.normalizeArabicForSearch(text)

    fun computeDownloadFraction(bytesRead: Long, totalBytes: Long): Float {
        if (totalBytes <= 0L) return -1f
        return (bytesRead.toDouble() / totalBytes.toDouble()).toFloat().coerceIn(0f, 1f)
    }

    fun formatFileSize(bytes: Long): String {
        if (bytes <= 0L) return "غير معروف"
        val kb = bytes / 1024.0
        if (kb < 1024.0) return String.format(Locale.US, "%.0f KB", kb)
        val mb = kb / 1024.0
        return String.format(Locale.US, "%.1f MB", mb)
    }

    fun formatHadithCountLabel(count: Int): String = when {
        count <= 0 -> "لا توجد أحاديث"
        count == 1 -> "حديث واحد"
        count == 2 -> "حديثان"
        count in 3..10 -> "$count أحاديث"
        else -> "$count حديثاً"
    }

    fun formatChapterCountLabel(count: Int): String = when {
        count <= 0 -> "بدون أبواب"
        count == 1 -> "باب واحد"
        count == 2 -> "بابان"
        count in 3..10 -> "$count أبواب"
        else -> "$count باباً"
    }

    /**
     * Formats a verbatim hadith with transparent source citation for Copy and Share.
     * Never appends fabricated authenticity grades.
     */
    fun formatShareText(
        bookTitle: String,
        chapterTitle: String,
        hadithNumber: Int,
        textArabic: String
    ): String {
        val header = buildString {
            append(textArabic.trim())
            append("\n\n— ")
            append(bookTitle.trim())
            if (chapterTitle.isNotBlank() && chapterTitle != "أحاديث الكتاب") {
                append(" | ")
                append(chapterTitle.trim())
            }
            if (hadithNumber > 0) {
                append(" (رقم ")
                append(hadithNumber)
                append(")")
            }
        }
        return header
    }

    fun isAllowedDownloadUrl(url: String): Boolean =
        url.startsWith("https://raw.githubusercontent.com/")

    fun filterChapters(
        chapters: List<HadithChapterInfo>,
        query: String
    ): List<HadithChapterInfo> {
        val clean = normalizeForSearch(query)
        if (clean.isEmpty()) return chapters
        return chapters.filter { ch ->
            normalizeForSearch(ch.title).contains(clean) ||
                ch.chapterNumber.toString() == clean
        }
    }

    fun favoriteKey(bookId: String, hadithNumber: Int): String = "$bookId:$hadithNumber"
}
