package io.github.ahmedfrdk.awrad.domain.prayer

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class HijriDateFormatterTest {

    @Test
    fun `hijri formatter returns Arabic string with year suffix and responds to offset`() {
        val date = LocalDate.of(2026, 3, 20)
        val base = HijriDateFormatter.formatHijri(date, 0)
        val plusOne = HijriDateFormatter.formatHijri(date, 1)
        val minusOne = HijriDateFormatter.formatHijri(date, -1)

        assertTrue(base.endsWith("هـ"))
        assertNotEquals(base, plusOne)
        assertNotEquals(base, minusOne)
    }

    @Test
    fun `12-hour Arabic time formatter handles midnight noon and padding`() {
        assertEquals("12:00 ص", HijriDateFormatter.formatTime12Arabic(0, 0))
        assertEquals("12:05 م", HijriDateFormatter.formatTime12Arabic(12, 5))
        assertEquals("3:45 م", HijriDateFormatter.formatTime12Arabic(15, 45))
        assertEquals("5:09 ص", HijriDateFormatter.formatTime12Arabic(5, 9))
    }

    @Test
    fun `gregorian formatter outputs weekday day month and year in Arabic`() {
        val formatted = HijriDateFormatter.formatGregorian(LocalDate.of(2026, 1, 2))
        assertTrue(formatted.contains("الجمعة"))
        assertTrue(formatted.contains("يناير"))
        assertTrue(formatted.contains("2026"))
    }
}
