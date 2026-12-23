package io.github.ahmedfrdk.awrad.domain.prayer

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.chrono.HijrahDate
import java.time.temporal.ChronoField

object HijriDateFormatter {

    private val ARABIC_MONTHS = listOf(
        "",
        "محرم",
        "صفر",
        "ربيع الأول",
        "ربيع الثاني",
        "جمادى الأولى",
        "جمادى الآخرة",
        "رجب",
        "شعبان",
        "رمضان",
        "شوال",
        "ذو القعدة",
        "ذو الحجة"
    )

    private val ARABIC_WEEKDAYS = mapOf(
        1 to "الإثنين",
        2 to "الثلاثاء",
        3 to "الأربعاء",
        4 to "الخميس",
        5 to "الجمعة",
        6 to "السبت",
        7 to "الأحد"
    )

    private val GREGORIAN_MONTHS = listOf(
        "",
        "يناير",
        "فبراير",
        "مارس",
        "أبريل",
        "مايو",
        "يونيو",
        "يوليو",
        "أغسطس",
        "سبتمبر",
        "أكتوبر",
        "نوفمبر",
        "ديسمبر"
    )

    fun formatHijri(date: LocalDate, offsetDays: Int = 0): String {
        val adjusted = date.plusDays(offsetDays.toLong())
        val hijri = HijrahDate.from(adjusted)
        val day = hijri.get(ChronoField.DAY_OF_MONTH)
        val month = hijri.get(ChronoField.MONTH_OF_YEAR)
        val year = hijri.get(ChronoField.YEAR)
        val monthName = ARABIC_MONTHS.getOrElse(month) { "" }
        return "$day $monthName $year هـ"
    }

    fun formatGregorian(date: LocalDate): String {
        val weekday = ARABIC_WEEKDAYS[date.dayOfWeek.value].orEmpty()
        val monthName = GREGORIAN_MONTHS.getOrElse(date.monthValue) { "" }
        return "$weekday، ${date.dayOfMonth} $monthName ${date.year}"
    }

    fun formatTime12Arabic(instant: Instant, zoneId: ZoneId): String {
        val lt = instant.atZone(zoneId).toLocalTime()
        return formatTime12Arabic(lt.hour, lt.minute)
    }

    fun formatTime12Arabic(hour24: Int, minute: Int): String {
        val period = if (hour24 >= 12) "م" else "ص"
        val h12 = if (hour24 % 12 == 0) 12 else hour24 % 12
        val mm = minute.toString().padStart(2, '0')
        return "$h12:$mm $period"
    }
}
