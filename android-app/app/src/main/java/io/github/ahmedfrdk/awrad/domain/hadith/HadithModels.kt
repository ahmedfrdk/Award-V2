package io.github.ahmedfrdk.awrad.domain.hadith

enum class HadithCollectionGroup(val label: String) {
    SAHIHAYN("الصحيحان"),
    SUNAN("السنن"),
    OTHER("المسانيد والموطأ"),
    FORTIES("الأربعون")
}

data class HadithBookSpec(
    val id: String,
    val title: String,
    val author: String,
    val group: HadithCollectionGroup,
    val downloadUrl: String,
    val gradingNote: String
)

data class HadithDownloadedBookInfo(
    val id: String,
    val title: String,
    val author: String,
    val group: HadithCollectionGroup,
    val chapterCount: Int,
    val hadithCount: Int,
    val sizeBytes: Long,
    val downloadedAtMillis: Long,
    val gradingNote: String
)

data class HadithChapterInfo(
    val bookId: String,
    val chapterNumber: Int,
    val title: String,
    val hadithCount: Int
)

data class HadithInfo(
    val bookId: String,
    val bookTitle: String,
    val chapterNumber: Int,
    val chapterTitle: String,
    val hadithNumber: Int,
    val textArabic: String
)

data class HadithFavoriteInfo(
    val bookId: String,
    val bookTitle: String,
    val chapterNumber: Int,
    val chapterTitle: String,
    val hadithNumber: Int,
    val textArabic: String,
    val note: String,
    val createdAtMillis: Long
)

enum class HadithDownloadPhase {
    DOWNLOADING,
    INDEXING
}

data class HadithDownloadState(
    val bookId: String,
    val phase: HadithDownloadPhase,
    val progress: Float,
    val bytesRead: Long = 0L,
    val totalBytes: Long = -1L,
    val indexedCount: Int = 0
)

/**
 * Verified catalog of the 9 classical books + Al-Nawawi's 40 Hadith.
 * URLs match the original Awrad repository's upstream corpus (sunnah.com via AhmedBaset/hadith-json).
 * No per-hadith authenticity grades are fabricated when absent from the upstream corpus.
 */
object HadithCatalog {
    private const val BASE_URL =
        "https://raw.githubusercontent.com/AhmedBaset/hadith-json/refs/heads/main/db/by_book"

    private const val NOTE_NO_PER_HADITH_GRADE =
        "نص عربي من المصدر دون إضافة أحكام فردية على الأسانيد."

    val books: List<HadithBookSpec> = listOf(
        HadithBookSpec(
            id = "nawawi40",
            title = "الأربعون النووية",
            author = "الإمام يحيى بن شرف النووي",
            group = HadithCollectionGroup.FORTIES,
            downloadUrl = "$BASE_URL/forties/nawawi40.json",
            gradingNote = "مجموعة مختصرة ومناسبة كأول تحميل سريع — $NOTE_NO_PER_HADITH_GRADE"
        ),
        HadithBookSpec(
            id = "bukhari",
            title = "صحيح البخاري",
            author = "الإمام محمد بن إسماعيل البخاري",
            group = HadithCollectionGroup.SAHIHAYN,
            downloadUrl = "$BASE_URL/the_9_books/bukhari.json",
            gradingNote = "من الصحيحين — النص منقول من طبعة المصدر دون تعديل."
        ),
        HadithBookSpec(
            id = "muslim",
            title = "صحيح مسلم",
            author = "الإمام مسلم بن الحجاج النيسابوري",
            group = HadithCollectionGroup.SAHIHAYN,
            downloadUrl = "$BASE_URL/the_9_books/muslim.json",
            gradingNote = "من الصحيحين — النص منقول من طبعة المصدر دون تعديل."
        ),
        HadithBookSpec(
            id = "abudawud",
            title = "سنن أبي داود",
            author = "الإمام أبو داود السجستاني",
            group = HadithCollectionGroup.SUNAN,
            downloadUrl = "$BASE_URL/the_9_books/abudawud.json",
            gradingNote = NOTE_NO_PER_HADITH_GRADE
        ),
        HadithBookSpec(
            id = "tirmidhi",
            title = "جامع الترمذي",
            author = "الإمام أبو عيسى الترمذي",
            group = HadithCollectionGroup.SUNAN,
            downloadUrl = "$BASE_URL/the_9_books/tirmidhi.json",
            gradingNote = NOTE_NO_PER_HADITH_GRADE
        ),
        HadithBookSpec(
            id = "nasai",
            title = "سنن النسائي",
            author = "الإمام أحمد بن شعيب النسائي",
            group = HadithCollectionGroup.SUNAN,
            downloadUrl = "$BASE_URL/the_9_books/nasai.json",
            gradingNote = NOTE_NO_PER_HADITH_GRADE
        ),
        HadithBookSpec(
            id = "ibnmajah",
            title = "سنن ابن ماجه",
            author = "الإمام محمد بن يزيد ابن ماجه",
            group = HadithCollectionGroup.SUNAN,
            downloadUrl = "$BASE_URL/the_9_books/ibnmajah.json",
            gradingNote = NOTE_NO_PER_HADITH_GRADE
        ),
        HadithBookSpec(
            id = "malik",
            title = "موطأ مالك",
            author = "الإمام مالك بن أنس",
            group = HadithCollectionGroup.OTHER,
            downloadUrl = "$BASE_URL/the_9_books/malik.json",
            gradingNote = NOTE_NO_PER_HADITH_GRADE
        ),
        HadithBookSpec(
            id = "darimi",
            title = "سنن الدارمي",
            author = "الإمام عبد الله بن عبد الرحمن الدارمي",
            group = HadithCollectionGroup.SUNAN,
            downloadUrl = "$BASE_URL/the_9_books/darimi.json",
            gradingNote = NOTE_NO_PER_HADITH_GRADE
        ),
        HadithBookSpec(
            id = "ahmed",
            title = "مسند أحمد",
            author = "الإمام أحمد بن حنبل",
            group = HadithCollectionGroup.OTHER,
            downloadUrl = "$BASE_URL/the_9_books/ahmed.json",
            gradingNote = "كتاب كبير الحجم يُفهرس على دفعات لتقليل استهلاك الذاكرة — $NOTE_NO_PER_HADITH_GRADE"
        )
    )

    fun findById(bookId: String): HadithBookSpec? = books.firstOrNull { it.id == bookId }
}
