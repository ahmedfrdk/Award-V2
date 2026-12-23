package io.github.ahmedfrdk.awrad.domain.quran

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class QuranTextHelperTest {

    @Test
    fun normalizeArabicForSearch_stripsDiacriticsAndUnifiesLetters() {
        assertEquals(
            "بسم الله الرحمن الرحيم",
            QuranTextHelper.normalizeArabicForSearch("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ")
        )
        assertEquals("اهدي", QuranTextHelper.normalizeArabicForSearch("إِهْدَى"))
        assertEquals("رحمه", QuranTextHelper.normalizeArabicForSearch("رَحْمَةٌ"))
        assertEquals("مومن", QuranTextHelper.normalizeArabicForSearch("مُؤْمِن"))
    }

    @Test
    fun buildFtsPrefixQuery_sanitizesAndAddsWildcards() {
        assertNull(QuranTextHelper.buildFtsPrefixQuery(""))
        assertNull(QuranTextHelper.buildFtsPrefixQuery("ا"))
        assertEquals(
            "الرحم*",
            QuranTextHelper.buildFtsPrefixQuery("الرَّحْمَ")
        )
        assertEquals(
            "الحمد* لله*",
            QuranTextHelper.buildFtsPrefixQuery("الحمدُ للهِ!!")
        )
    }

    @Test
    fun extractDisplayBody_usesOnlyPreVerifiedOffsetAndNeverMutatesInvalid() {
        val withPrefix = AyahInfo(
            globalNumber = 8,
            surahNumber = 2,
            ayahNumber = 1,
            pageNumber = 2,
            juzNumber = 1,
            hizbQuarter = 1,
            isSajda = false,
            textUthmani = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ الٓمٓ",
            textClean = "بسم الله الرحمن الرحيم الم",
            basmalaPrefixLen = 39
        )
        assertEquals("الٓمٓ", QuranTextHelper.extractDisplayBody(withPrefix))

        val withoutPrefix = withPrefix.copy(basmalaPrefixLen = 0)
        assertEquals(withPrefix.textUthmani, QuranTextHelper.extractDisplayBody(withoutPrefix))

        val outOfBounds = withPrefix.copy(basmalaPrefixLen = 999)
        assertEquals(withPrefix.textUthmani, QuranTextHelper.extractDisplayBody(outOfBounds))
    }

    @Test
    fun toArabicDigits_andAyahMarker() {
        assertEquals("٠", QuranTextHelper.toArabicDigits(0))
        assertEquals("١٢٣", QuranTextHelper.toArabicDigits(123))
        assertEquals("٦٠٤", QuranTextHelper.toArabicDigits(604))
        assertEquals("\u06DD٧", QuranTextHelper.ayahMarker(7))
    }

    @Test
    fun groupPageIntoSegments_splitsMultiSurahPageCorrectly() {
        val s112 = SurahInfo(112, "سُورَةُ الإِخۡلَاصِ", "Al-Ikhlaas", "Meccan", 4, 604, 604, true)
        val s113 = SurahInfo(113, "سُورَةُ الفَلَقِ", "Al-Falaq", "Meccan", 5, 604, 604, true)
        val ayahs = listOf(
            AyahInfo(6222, 112, 1, 604, 30, 240, false, "A", "A", 0),
            AyahInfo(6223, 112, 2, 604, 30, 240, false, "B", "B", 0),
            AyahInfo(6226, 113, 1, 604, 30, 240, false, "C", "C", 0)
        )
        val segments = QuranTextHelper.groupPageIntoSegments(ayahs, mapOf(112 to s112, 113 to s113))
        assertEquals(2, segments.size)
        assertEquals(112, segments[0].surah.id)
        assertTrue(segments[0].showSurahHeader)
        assertTrue(segments[0].showBasmalaHeader)
        assertEquals(2, segments[0].ayahs.size)

        assertEquals(113, segments[1].surah.id)
        assertTrue(segments[1].showSurahHeader)
        assertTrue(segments[1].showBasmalaHeader)
        assertEquals(1, segments[1].ayahs.size)

        val midSurah = listOf(
            AyahInfo(9, 2, 2, 2, 1, 1, false, "X", "X", 0)
        )
        val midSegments = QuranTextHelper.groupPageIntoSegments(midSurah, emptyMap())
        assertFalse(midSegments.first().showSurahHeader)
        assertFalse(midSegments.first().showBasmalaHeader)
    }
}
