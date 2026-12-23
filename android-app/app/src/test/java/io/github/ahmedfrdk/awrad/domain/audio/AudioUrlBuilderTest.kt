package io.github.ahmedfrdk.awrad.domain.audio

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class AudioUrlBuilderTest {

    @Test
    fun surahUrl_padsAndClampsSurahNumber() {
        val reciter = ReciterCatalog.findSurahReciter("Alafasy_128kbps")
        assertEquals("https://server8.mp3quran.net/afs/001.mp3", AudioUrlBuilder.surahUrl(reciter, 1))
        assertEquals("https://server8.mp3quran.net/afs/018.mp3", AudioUrlBuilder.surahUrl(reciter, 18))
        assertEquals("https://server8.mp3quran.net/afs/114.mp3", AudioUrlBuilder.surahUrl(reciter, 114))
        assertEquals("https://server8.mp3quran.net/afs/001.mp3", AudioUrlBuilder.surahUrl(reciter, -5))
        assertEquals("https://server8.mp3quran.net/afs/114.mp3", AudioUrlBuilder.surahUrl(reciter, 999))
    }

    @Test
    fun ayahUrl_formatsEveryAyahAndFallsBackForSurahOnlyReciter() {
        assertEquals(
            "https://everyayah.com/data/Husary_128kbps/002255.mp3",
            AudioUrlBuilder.ayahUrl("Husary_128kbps", 2, 255)
        )
        // Saad_AlGhamdi is surah-only -> safely falls back to Alafasy_128kbps
        assertEquals(
            "https://everyayah.com/data/Alafasy_128kbps/001007.mp3",
            AudioUrlBuilder.ayahUrl("Saad_AlGhamdi", 1, 7)
        )
    }

    @Test
    fun downloadFileName_sanitizesReciterId() {
        assertEquals(
            "quran_Alafasy_128kbps_018.mp3",
            AudioUrlBuilder.downloadFileName("Alafasy_128kbps", 18)
        )
        assertEquals(
            "quran_bad_id__name_001.mp3",
            AudioUrlBuilder.downloadFileName("bad/id name", 1)
        )
    }

    @Test
    fun nextAndPreviousSurah_wrapAroundCleanly() {
        assertEquals(2, AudioUrlBuilder.nextSurahId(1))
        assertEquals(1, AudioUrlBuilder.nextSurahId(114))
        assertEquals(114, AudioUrlBuilder.previousSurahId(1))
        assertEquals(113, AudioUrlBuilder.previousSurahId(114))
    }

    @Test
    fun formatTimeMs_formatsMinutesAndHours() {
        assertEquals("00:00", AudioUrlBuilder.formatTimeMs(-1000L))
        assertEquals("00:45", AudioUrlBuilder.formatTimeMs(45_000L))
        assertEquals("05:09", AudioUrlBuilder.formatTimeMs(309_000L))
        assertEquals("1:02:03", AudioUrlBuilder.formatTimeMs(3_723_000L))
    }

    @Test
    fun formatMegabytes_outputsArabicUnit() {
        val label = AudioUrlBuilder.formatMegabytes(5L * 1024L * 1024L)
        assertTrue(label.contains("5.0") || label.contains("5,0"))
        assertTrue(label.endsWith("م.ب"))
    }
}
