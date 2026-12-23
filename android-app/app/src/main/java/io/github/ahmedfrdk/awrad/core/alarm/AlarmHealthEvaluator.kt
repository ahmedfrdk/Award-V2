package io.github.ahmedfrdk.awrad.core.alarm

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.PowerManager
import androidx.core.content.ContextCompat
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton

data class OemGuidance(
    val brandTitle: String,
    val steps: List<String>
)

data class AlarmHealthReport(
    val notificationsGranted: Boolean,
    val exactAlarmsGranted: Boolean,
    val fullScreenIntentGranted: Boolean,
    val batteryOptimizationIgnored: Boolean,
    val manufacturerName: String,
    val oemGuidance: OemGuidance
) {
    val allHealthy: Boolean
        get() = notificationsGranted &&
            exactAlarmsGranted &&
            fullScreenIntentGranted &&
            batteryOptimizationIgnored

    val issueCount: Int
        get() = listOf(
            notificationsGranted,
            exactAlarmsGranted,
            fullScreenIntentGranted,
            batteryOptimizationIgnored
        ).count { !it }
}

@Singleton
class AlarmHealthEvaluator @Inject constructor(
    @ApplicationContext private val context: Context,
    private val alarmManager: AlarmManager,
    private val notificationManager: NotificationManager
) {
    fun evaluate(): AlarmHealthReport {
        val notificationsGranted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED && notificationManager.areNotificationsEnabled()
        } else {
            notificationManager.areNotificationsEnabled()
        }

        val exactAlarmsGranted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            alarmManager.canScheduleExactAlarms()
        } else {
            true
        }

        val fullScreenIntentGranted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            notificationManager.canUseFullScreenIntent()
        } else {
            true
        }

        val powerManager = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        val batteryIgnored = powerManager.isIgnoringBatteryOptimizations(context.packageName)

        val manufacturer = Build.MANUFACTURER.orEmpty()
        return AlarmHealthReport(
            notificationsGranted = notificationsGranted,
            exactAlarmsGranted = exactAlarmsGranted,
            fullScreenIntentGranted = fullScreenIntentGranted,
            batteryOptimizationIgnored = batteryIgnored,
            manufacturerName = manufacturer,
            oemGuidance = guidanceForManufacturer(manufacturer)
        )
    }

    companion object {
        fun guidanceForManufacturer(manufacturer: String): OemGuidance {
            val m = manufacturer.lowercase()
            return when {
                m.contains("xiaomi") || m.contains("redmi") || m.contains("poco") -> OemGuidance(
                    brandTitle = "إعدادات شاومي (HyperOS / MIUI)",
                    steps = listOf(
                        "الإعدادات ← التطبيقات ← الأذونات ← التشغيل التلقائي بالخلفية ← فعّل أوراد.",
                        "الإعدادات ← التطبيقات ← إدارة التطبيقات ← أوراد ← توفير البطارية ← بدون قيود.",
                        "من شاشة التطبيقات الحديثة، اضغط مطولاً على بطاقة أوراد واختر أيقونة القفل."
                    )
                )
                m.contains("realme") || m.contains("oppo") || m.contains("oneplus") -> OemGuidance(
                    brandTitle = "إعدادات ريلمي / أوبو (Realme UI / ColorOS)",
                    steps = listOf(
                        "الإعدادات ← التطبيقات ← إدارة التطبيقات ← أوراد ← استخدام البطارية ← اسمح بالنشاط في الخلفية.",
                        "فعّل خيار التشغيل التلقائي (Auto-launch) لتطبيق أوراد.",
                        "أوقف التجميد السريع للتطبيقات أو تحسين وضع السكون عن أوراد."
                    )
                )
                m.contains("samsung") -> OemGuidance(
                    brandTitle = "إعدادات سامسونج (One UI)",
                    steps = listOf(
                        "معلومات التطبيق ← البطارية ← اختر غير مقيّد (Unrestricted).",
                        "الإعدادات ← البطارية ← حدود استخدام الخلفية ← التطبيقات التي لا تدخل في وضع السكون أبداً ← أضف أوراد."
                    )
                )
                m.contains("huawei") || m.contains("honor") -> OemGuidance(
                    brandTitle = "إعدادات هواوي / هونر",
                    steps = listOf(
                        "الإعدادات ← البطارية ← تشغيل التطبيقات ← عطّل الإدارة التلقائية لأوراد وفعّل جميع الخيارات الثلاثة يدوياً."
                    )
                )
                m.contains("vivo") || m.contains("iqoo") -> OemGuidance(
                    brandTitle = "إعدادات فيفو (FuntouchOS)",
                    steps = listOf(
                        "الإعدادات ← البطارية ← استهلاك الطاقة العالي بالخلفية ← اسمح لأوراد.",
                        "فعّل التشغيل التلقائي من مدير التطبيقات."
                    )
                )
                else -> OemGuidance(
                    brandTitle = "إعدادات عامة لموثوقية الأذان",
                    steps = listOf(
                        "تأكد من تعطيل تحسين البطارية لتطبيق أوراد من إعدادات النظام.",
                        "اترك إذن المنبهات الدقيقة وإشعارات ملء الشاشة مفعّلاً.",
                        "استخدم زر (اختبار الأذان بعد 30 ثانية) وأغلق الشاشة للتأكد من عمله."
                    )
                )
            }
        }
    }
}
