package io.github.ahmedfrdk.awrad.domain.home

enum class AzkarPeriod(
    val key: String,
    val arabicTitle: String,
    val arabicSubtitle: String,
    val trackableToday: Boolean
) {
    MORNING(
        key = "MORNING",
        arabicTitle = "أذكار الصباح",
        arabicSubtitle = "وقت مستحب من بعد صلاة الفجر حتى قبل الظهر",
        trackableToday = true
    ),
    EVENING(
        key = "EVENING",
        arabicTitle = "أذكار المساء",
        arabicSubtitle = "وقت مستحب من بعد صلاة العصر إلى أول الليل",
        trackableToday = true
    ),
    SLEEP(
        key = "SLEEP",
        arabicTitle = "أذكار النوم",
        arabicSubtitle = "تحصّن بأذكار النوم قبل أن تنام",
        trackableToday = true
    ),
    GENERAL(
        key = "GENERAL",
        arabicTitle = "الأذكار والتسبيح",
        arabicSubtitle = "أذكار بعد الصلاة وأدعية اليوم والليلة",
        trackableToday = false
    )
}

data class WirdProgress(
    val lastPage: Int,
    val pagesReadToday: Int,
    val dailyGoalPages: Int
) {
    val progressRatio: Float
        get() = if (dailyGoalPages <= 0) 0f else (pagesReadToday.toFloat() / dailyGoalPages).coerceIn(0f, 1f)

    val remainingPages: Int
        get() = (dailyGoalPages - pagesReadToday).coerceAtLeast(0)

    val isGoalComplete: Boolean
        get() = pagesReadToday >= dailyGoalPages
}

data class DailyDhikr(
    val text: String,
    val source: String,
    val repeatNote: String,
    val benefit: String
)

/**
 * Verbatim entries taken directly from the repository's bundled azkar_sabah.json.
 * Never paraphrased or modified.
 */
object VerifiedDailyDhikrCatalog {
    val entries: List<DailyDhikr> = listOf(
        DailyDhikr(
            text = "رَضيـتُ بِاللهِ رَبَّـاً وَبِالإسْلامِ ديـناً وَبِمُحَـمَّدٍ صلى الله عليه وسلم نَبِيّـاً.",
            source = "حصن المسلم — أذكار الصباح والمساء",
            repeatNote = "3 مرات",
            benefit = "من قالها حين يصبح وحين يمسى كان حقا على الله أن يرضيه يوم القيامة."
        ),
        DailyDhikr(
            text = "حَسْبِـيَ اللّهُ لا إلهَ إلاّ هُوَ عَلَـيهِ تَوَكَّـلتُ وَهُوَ رَبُّ العَرْشِ العَظـيم.",
            source = "حصن المسلم — أذكار الصباح والمساء",
            repeatNote = "7 مرات",
            benefit = "من قالها كفاه الله ما أهمه من أمر الدنيا والأخرة."
        ),
        DailyDhikr(
            text = "بِسـمِ اللهِ الذي لا يَضُـرُّ مَعَ اسمِـهِ شَيءٌ في الأرْضِ وَلا في السّمـاءِ وَهـوَ السّمـيعُ العَلـيم.",
            source = "حصن المسلم — أذكار الصباح والمساء",
            repeatNote = "3 مرات",
            benefit = "لم يضره من الله شيء."
        ),
        DailyDhikr(
            text = "اللّهُـمَّ بِكَ أَصْـبَحْنا وَبِكَ أَمْسَـينا ، وَبِكَ نَحْـيا وَبِكَ نَمُـوتُ وَإِلَـيْكَ النُّـشُور.",
            source = "حصن المسلم — أذكار الصباح",
            repeatNote = "مرة واحدة",
            benefit = ""
        )
    )

    fun forDayOfYear(dayOfYear: Int): DailyDhikr {
        val index = Math.floorMod(dayOfYear, entries.size)
        return entries[index]
    }
}
