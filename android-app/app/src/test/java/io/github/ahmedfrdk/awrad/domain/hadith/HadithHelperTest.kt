package io.github.ahmedfrdk.awrad.domain.hadith

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class HadithHelperTest {

    @Test
    fun catalogHasTenUniqueBooksWithAllowedHttpsUrls() {
        val books = HadithCatalog.books
        assertEquals(10, books.size)
        assertEquals(10, books.map { it.id }.toSet().size)
        books.forEach { spec ->
            assertTrue("Expected allowed HTTPS URL for ${spec.id}", HadithHelper.isAllowedDownloadUrl(spec.downloadUrl))
            assertTrue("Expected non-blank Arabic title for ${spec.id}", spec.title.isNotBlank())
            assertTrue("Expected non-blank grading note for ${spec.id}", spec.gradingNote.isNotBlank())
        }
    }

    @Test
    fun isAllowedDownloadUrlRejectsUntrustedHosts() {
        assertFalse(HadithHelper.isAllowedDownloadUrl("http://raw.githubusercontent.com/a/b.json"))
        assertFalse(HadithHelper.isAllowedDownloadUrl("https://evil.example.com/hadith.json"))
        assertTrue(
            HadithHelper.isAllowedDownloadUrl(
                "https://raw.githubusercontent.com/AhmedBaset/hadith-json/refs/heads/main/db/by_book/forties/nawawi40.json"
            )
        )
    }

    @Test
    fun buildFtsQueryNormalizesArabicDiacriticsAndHamzas() {
        assertNull(HadithHelper.buildFtsQuery("ا"))
        assertNull(HadithHelper.buildFtsQuery("   "))
        val q = HadithHelper.buildFtsQuery("إِنَّمَا الأَعْمَالُ")
        assertNotNull(q)
        assertEquals("انما* الاعمال*", q)
    }

    @Test
    fun formatShareTextIncludesCitationWithoutFabricatedGrades() {
        val shared = HadithHelper.formatShareText(
            bookTitle = "صحيح البخاري",
            chapterTitle = "بدء الوحي",
            hadithNumber = 1,
            textArabic = "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ"
        )
        assertTrue(shared.contains("إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ"))
        assertTrue(shared.contains("صحيح البخاري"))
        assertTrue(shared.contains("بدء الوحي"))
        assertTrue(shared.contains("(رقم 1)"))
        assertFalse(shared.contains("صحيح لغيره"))
        assertFalse(shared.contains("ضعيف"))
    }

    @Test
    fun formatShareTextOmitsGenericFallbackChapter() {
        val shared = HadithHelper.formatShareText(
            bookTitle = "الأربعون النووية",
            chapterTitle = "أحاديث الكتاب",
            hadithNumber = 5,
            textArabic = "مَنْ أَحْدَثَ"
        )
        assertFalse(shared.contains("أحاديث الكتاب"))
        assertTrue(shared.contains("الأربعون النووية (رقم 5)"))
    }

    @Test
    fun filterChaptersMatchesNormalizedTitleAndNumber() {
        val chapters = listOf(
            HadithChapterInfo("bukhari", 1, "كتاب بدء الوحي", 7),
            HadithChapterInfo("bukhari", 2, "كتاب الإيمان", 52),
            HadithChapterInfo("bukhari", 3, "كتاب العلم", 76)
        )
        assertEquals(3, HadithHelper.filterChapters(chapters, "").size)
        assertEquals(listOf(2), HadithHelper.filterChapters(chapters, "الايمان").map { it.chapterNumber })
        assertEquals(listOf(3), HadithHelper.filterChapters(chapters, "3").map { it.chapterNumber })
        assertTrue(HadithHelper.filterChapters(chapters, "الصيام").isEmpty())
    }

    @Test
    fun computeDownloadFractionHandlesUnknownLengthAndClamps() {
        assertEquals(-1f, HadithHelper.computeDownloadFraction(1024L, -1L), 0.0001f)
        assertEquals(-1f, HadithHelper.computeDownloadFraction(1024L, 0L), 0.0001f)
        assertEquals(0.5f, HadithHelper.computeDownloadFraction(500L, 1000L), 0.0001f)
        assertEquals(1f, HadithHelper.computeDownloadFraction(1500L, 1000L), 0.0001f)
    }

    @Test
    fun formatFileSizeFormatsKilobytesAndMegabytes() {
        assertEquals("غير معروف", HadithHelper.formatFileSize(0L))
        assertEquals("512 KB", HadithHelper.formatFileSize(512L * 1024L))
        assertEquals("2.5 MB", HadithHelper.formatFileSize((2.5 * 1024 * 1024).toLong()))
    }

    @Test
    fun arabicCountLabelsHandleDualAndPluralRules() {
        assertEquals("حديث واحد", HadithHelper.formatHadithCountLabel(1))
        assertEquals("حديثان", HadithHelper.formatHadithCountLabel(2))
        assertEquals("7 أحاديث", HadithHelper.formatHadithCountLabel(7))
        assertEquals("42 حديثاً", HadithHelper.formatHadithCountLabel(42))
        assertEquals("باب واحد", HadithHelper.formatChapterCountLabel(1))
        assertEquals("بابان", HadithHelper.formatChapterCountLabel(2))
    }
}
