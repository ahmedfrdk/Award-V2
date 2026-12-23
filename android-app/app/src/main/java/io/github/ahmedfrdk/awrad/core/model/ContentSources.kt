package io.github.ahmedfrdk.awrad.core.model

data class ContentSourceItem(
    val title: String,
    val sourceName: String,
    val licenseOrNote: String,
    val url: String? = null
)

object ContentSources {
    val items: List<ContentSourceItem> = listOf(
        ContentSourceItem(
            title = "القرآن الكريم",
            sourceName = "مشروع تنزيل (Tanzil Project) — quran-uthmani و quran-simple-clean",
            licenseOrNote = "مضمّن للعمل دون اتصال بنص مطابق حرفياً دون تعديل (CC BY 3.0 مع الإشارة إلى المصدر).",
            url = "https://tanzil.net"
        ),
        ContentSourceItem(
            title = "التفسير",
            sourceName = "التفسير الميسر",
            licenseOrNote = "إعداد نخبة من العلماء بإشراف وزارة الشؤون الإسلامية ومجمع الملك فهد — مضمّن بالكامل (6236 آية) للعمل دون اتصال."
        ),
        ContentSourceItem(
            title = "الأذكار والأدعية",
            sourceName = "حصن المسلم — الشيخ سعيد بن علي بن وهف القحطاني",
            licenseOrNote = "مضمّن بنموذج موحّد للعمل دون اتصال (10 أقسام، 102 ذكراً ودعاءً) دون تعديل النص."
        ),
        ContentSourceItem(
            title = "الحديث الشريف",
            sourceName = "الكتب التسعة والأربعون النووية (عبر فهرسة sunnah.com / AhmedBaset/hadith-json)",
            licenseOrNote = "تحميل عند الطلب وفهرسة محلية دون اتصال في Room FTS4. يُشار إلى الكتاب والباب ورقم الحديث دون اختلاق درجات تصحيح أو تضعيف غير موجودة في المصدر.",
            url = "https://github.com/AhmedBaset/hadith-json"
        ),
        ContentSourceItem(
            title = "مواقيت الصلاة",
            sourceName = "مكتبة Batoul Apps Adhan (خوارزميات Jean Meeus الفلكية)",
            licenseOrNote = "رخصة MIT — تدعم معظم الهيئات الفلكية العالمية والمذهبين الشافعي والحنفي.",
            url = "https://github.com/batoulapps/adhan-java"
        ),
        ContentSourceItem(
            title = "التلاوات الصوتية",
            sourceName = "mp3quran.net (السور الكاملة) و everyayah.com (تلاوة الآيات)",
            licenseOrNote = "بث وتحميل عند طلب المستخدم فقط مع إمكانية الحفظ للتشغيل دون اتصال.",
            url = "https://mp3quran.net"
        )
    )
}
