package io.github.ahmedfrdk.awrad.domain.audio

object AudioUrlBuilder {

    private val SAFE_ID_REGEX = Regex("[^A-Za-z0-9_-]")

    fun surahUrl(reciter: ReciterInfo, surahNumber: Int): String {
        val safeSurah = surahNumber.coerceIn(1, 114)
        val padded = safeSurah.toString().padStart(3, '0')
        val base = reciter.surahServerBaseUrl
            ?: ReciterCatalog.findSurahReciter(reciter.id).surahServerBaseUrl
            ?: "https://server8.mp3quran.net/afs/"
        val normalizedBase = if (base.endsWith("/")) base else "$base/"
        return "$normalizedBase$padded.mp3"
    }

    fun ayahUrl(preferredReciterId: String?, surahNumber: Int, ayahNumber: Int): String {
        val reciter = ReciterCatalog.resolveAyahReciter(preferredReciterId)
        val paddedSurah = surahNumber.coerceIn(1, 114).toString().padStart(3, '0')
        val paddedAyah = ayahNumber.coerceIn(1, 286).toString().padStart(3, '0')
        return "https://everyayah.com/data/${reciter.id}/$paddedSurah$paddedAyah.mp3"
    }

    fun downloadKey(reciterId: String, surahNumber: Int): String {
        val safeReciter = SAFE_ID_REGEX.replace(reciterId, "_")
        val safeSurah = surahNumber.coerceIn(1, 114).toString().padStart(3, '0')
        return "${safeReciter}_$safeSurah"
    }

    fun downloadFileName(reciterId: String, surahNumber: Int): String =
        "quran_${downloadKey(reciterId, surahNumber)}.mp3"

    fun nextSurahId(currentSurah: Int): Int =
        if (currentSurah >= 114) 1 else (currentSurah.coerceAtLeast(1) + 1)

    fun previousSurahId(currentSurah: Int): Int =
        if (currentSurah <= 1) 114 else (currentSurah.coerceAtMost(114) - 1)

    fun formatTimeMs(durationMs: Long): String {
        val totalSeconds = (durationMs.coerceAtLeast(0L) / 1000L)
        val hours = totalSeconds / 3600L
        val minutes = (totalSeconds % 3600L) / 60L
        val seconds = totalSeconds % 60L
        return if (hours > 0L) {
            "%d:%02d:%02d".format(hours, minutes, seconds)
        } else {
            "%02d:%02d".format(minutes, seconds)
        }
    }

    fun formatMegabytes(bytes: Long): String {
        val mb = bytes.coerceAtLeast(0L) / (1024.0 * 1024.0)
        return "%.1f م.ب".format(mb)
    }
}
