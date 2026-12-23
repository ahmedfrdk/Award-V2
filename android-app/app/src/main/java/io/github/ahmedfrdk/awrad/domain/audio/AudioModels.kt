package io.github.ahmedfrdk.awrad.domain.audio

data class ReciterInfo(
    val id: String,
    val arabicName: String,
    val surahServerBaseUrl: String? = null,
    val supportsAyahPlayback: Boolean = false
)

enum class SleepTimerOption(val minutes: Int, val arabicLabel: String) {
    OFF(0, "إيقاف"),
    MIN_10(10, "10 د"),
    MIN_20(20, "20 د"),
    MIN_30(30, "30 د"),
    MIN_45(45, "45 د"),
    MIN_60(60, "ساعة")
}

enum class AudioRepeatMode(val arabicLabel: String) {
    OFF("بدون تكرار"),
    REPEAT_ONE("تكرار السورة"),
    REPEAT_ALL("تشغيل متواصل")
}

enum class AyahRepeatOption(val count: Int, val arabicLabel: String) {
    ONCE(1, "1×"),
    TWICE(2, "2×"),
    THREE(3, "3×"),
    FIVE(5, "5×")
}

data class AudioPlaybackState(
    val isConnected: Boolean = false,
    val isVisible: Boolean = false,
    val isPlaying: Boolean = false,
    val isBuffering: Boolean = false,
    val isAyahMode: Boolean = false,
    val reciter: ReciterInfo = ReciterCatalog.defaultReciter,
    val surahNumber: Int? = null,
    val surahName: String = "",
    val ayahNumber: Int? = null,
    val ayahRepeatTarget: Int = 1,
    val ayahRepeatCurrent: Int = 1,
    val positionMs: Long = 0L,
    val durationMs: Long = 0L,
    val playbackSpeed: Float = 1.0f,
    val repeatMode: AudioRepeatMode = AudioRepeatMode.REPEAT_ALL,
    val sleepTimerRemainingSec: Int = 0,
    val isPlayingOfflineFile: Boolean = false,
    val errorMessage: String? = null
)

/**
 * Verified recitation catalogs preserving the exact servers from the original Awrad app.
 */
object ReciterCatalog {
    val surahReciters: List<ReciterInfo> = listOf(
        ReciterInfo("Alafasy_128kbps", "مشاري العفاسي", "https://server8.mp3quran.net/afs/", supportsAyahPlayback = true),
        ReciterInfo("Abdurrahmaan_As-Sudais_192kbps", "عبد الرحمن السديس", "https://server11.mp3quran.net/sds/", supportsAyahPlayback = true),
        ReciterInfo("Saad_AlGhamdi", "سعد الغامدي", "https://server7.mp3quran.net/s_gmd/"),
        ReciterInfo("MaherAlMuaiqly128kbps", "ماهر المعيقلي", "https://server12.mp3quran.net/maher/", supportsAyahPlayback = true),
        ReciterInfo("Ahmed_Al_Ajmi_User", "أحمد العجمي", "https://server10.mp3quran.net/ajm/"),
        ReciterInfo("Yasser_Ad-Dussary_128kbps", "ياسر الدوسري", "https://server11.mp3quran.net/yasser/", supportsAyahPlayback = true),
        ReciterInfo("Minshawy_Murattal_128kbps", "محمد صديق المنشاوي (مرتل)", "https://server10.mp3quran.net/minsh/", supportsAyahPlayback = true),
        ReciterInfo("Minshawy_Mujawwad_Fixed", "محمد صديق المنشاوي (مجود)", "https://server10.mp3quran.net/minsh/Almusshaf-Al-Mojawwad/"),
        ReciterInfo("Abdul_Basit_Murattal_192kbps", "عبد الباسط عبد الصمد (مرتل)", "https://server7.mp3quran.net/basit/", supportsAyahPlayback = true),
        ReciterInfo("Abdul_Basit_Mujawwad_Fixed", "عبد الباسط عبد الصمد (مجود)", "https://server7.mp3quran.net/basit/Almusshaf-Al-Mojawwad/"),
        ReciterInfo("Husary_Murattal_13", "محمود خليل الحصري (مرتل)", "https://server13.mp3quran.net/husr/"),
        ReciterInfo("Husary_Mujawwad_13", "محمود خليل الحصري (مجود)", "https://server13.mp3quran.net/husr/Almusshaf-Al-Mojawwad/"),
        ReciterInfo("a_jbr", "علي جابر", "https://server11.mp3quran.net/a_jbr/"),
        ReciterInfo("bna", "محمود علي البنا (مرتل)", "https://server8.mp3quran.net/bna/"),
        ReciterInfo("bna_mjwd", "محمود علي البنا (مجود)", "https://server8.mp3quran.net/bna/Almusshaf-Al-Mojawwad/")
    )

    val ayahReciters: List<ReciterInfo> = listOf(
        ReciterInfo("Alafasy_128kbps", "مشاري العفاسي", supportsAyahPlayback = true),
        ReciterInfo("Husary_128kbps", "محمود خليل الحصري", supportsAyahPlayback = true),
        ReciterInfo("Minshawy_Murattal_128kbps", "محمد صديق المنشاوي (مرتل)", supportsAyahPlayback = true),
        ReciterInfo("Abdurrahmaan_As-Sudais_192kbps", "عبد الرحمن السديس", supportsAyahPlayback = true),
        ReciterInfo("Yasser_Ad-Dussary_128kbps", "ياسر الدوسري", supportsAyahPlayback = true),
        ReciterInfo("Abdul_Basit_Murattal_192kbps", "عبد الباسط عبد الصمد (مرتل)", supportsAyahPlayback = true),
        ReciterInfo("MaherAlMuaiqly128kbps", "ماهر المعيقلي", supportsAyahPlayback = true),
        ReciterInfo("Mahmoud_Ali_al_Banna_32kbps", "محمود علي البنا (مرتل)", supportsAyahPlayback = true)
    )

    val defaultReciter: ReciterInfo = surahReciters.first()

    fun findSurahReciter(id: String?): ReciterInfo =
        surahReciters.firstOrNull { it.id == id } ?: defaultReciter

    fun resolveAyahReciter(preferredId: String?): ReciterInfo =
        ayahReciters.firstOrNull { it.id == preferredId } ?: ayahReciters.first()
}
