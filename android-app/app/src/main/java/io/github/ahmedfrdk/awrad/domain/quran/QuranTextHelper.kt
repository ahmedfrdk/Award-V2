package io.github.ahmedfrdk.awrad.domain.quran

object QuranTextHelper {

    private val DIACRITICS_REGEX = Regex(
        "[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uFEFF]"
    )
    private val WHITESPACE_REGEX = Regex("\\s+")
    private val NON_SEARCHABLE_REGEX = Regex("[^\\p{L}\\p{N}\\s]")
    private val ARABIC_DIGITS = charArrayOf('٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩')

    /**
     * Normalizes Arabic text strictly for offline search indexing and queries.
     * Never used to alter displayed Quran, tafsir, hadith, or azkar text.
     */
    fun normalizeArabicForSearch(input: String): String {
        if (input.isBlank()) return ""
        val stripped = DIACRITICS_REGEX.replace(input, "")
        val sb = StringBuilder(stripped.length)
        for (ch in stripped) {
            when (ch) {
                'أ', 'إ', 'آ', 'ٱ' -> sb.append('ا')
                'ى' -> sb.append('ي')
                'ة' -> sb.append('ه')
                'ؤ' -> sb.append('و')
                'ئ' -> sb.append('ي')
                else -> sb.append(ch)
            }
        }
        return WHITESPACE_REGEX.replace(sb.toString().trim(), " ")
    }

    /**
     * Builds a safe SQLite FTS4 prefix query so partial Arabic words match immediately.
     * Returns null when the normalized query has fewer than 2 characters.
     */
    fun buildFtsPrefixQuery(userQuery: String): String? {
        val normalized = normalizeArabicForSearch(userQuery)
        val cleaned = NON_SEARCHABLE_REGEX.replace(normalized, " ")
        val tokens = WHITESPACE_REGEX.split(cleaned.trim()).filter { it.isNotBlank() }
        if (tokens.isEmpty() || tokens.joinToString("").length < 2) return null
        return tokens.joinToString(" ") { "$it*" }
    }

    /**
     * Returns the display body for an ayah when a pre-verified Basmala header is drawn
     * separately above Ayah 1. Never runs heuristic string splitting and never alters storage.
     */
    fun extractDisplayBody(ayah: AyahInfo): String {
        val offset = ayah.basmalaPrefixLen
        if (offset in 1 until ayah.textUthmani.length) {
            return ayah.textUthmani.substring(offset).trimStart()
        }
        return ayah.textUthmani
    }

    fun toArabicDigits(number: Int): String {
        if (number == 0) return ARABIC_DIGITS[0].toString()
        val raw = number.toString()
        val sb = StringBuilder(raw.length)
        for (ch in raw) {
            if (ch in '0'..'9') {
                sb.append(ARABIC_DIGITS[ch - '0'])
            } else {
                sb.append(ch)
            }
        }
        return sb.toString()
    }

    fun ayahMarker(ayahNumber: Int): String = "\u06DD${toArabicDigits(ayahNumber)}"

    fun groupPageIntoSegments(
        ayahs: List<AyahInfo>,
        surahMap: Map<Int, SurahInfo>
    ): List<PageSegment> {
        if (ayahs.isEmpty()) return emptyList()
        val segments = mutableListOf<PageSegment>()
        var currentSurahId = ayahs.first().surahNumber
        var bucket = mutableListOf<AyahInfo>()

        fun flush() {
            if (bucket.isEmpty()) return
            val info = surahMap[currentSurahId] ?: SurahInfo(
                id = currentSurahId,
                name = "سورة $currentSurahId",
                englishName = "Surah $currentSurahId",
                revelationType = "Meccan",
                ayahCount = bucket.size,
                startPage = bucket.first().pageNumber,
                endPage = bucket.last().pageNumber,
                hasBasmalaHeader = currentSurahId != 1 && currentSurahId != 9
            )
            val startsAtAyahOne = bucket.first().ayahNumber == 1
            segments.add(
                PageSegment(
                    surah = info,
                    showSurahHeader = startsAtAyahOne,
                    showBasmalaHeader = startsAtAyahOne && info.hasBasmalaHeader,
                    ayahs = bucket.toList()
                )
            )
        }

        for (ayah in ayahs) {
            if (ayah.surahNumber != currentSurahId) {
                flush()
                currentSurahId = ayah.surahNumber
                bucket = mutableListOf()
            }
            bucket.add(ayah)
        }
        flush()
        return segments
    }
}
