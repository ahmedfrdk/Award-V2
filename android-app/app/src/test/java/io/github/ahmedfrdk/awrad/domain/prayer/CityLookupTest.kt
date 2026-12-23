package io.github.ahmedfrdk.awrad.domain.prayer

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class CityLookupTest {

    private val sampleCities = listOf(
        CityRecord("القاهرة", "Cairo", "مصر", "Egypt", "EG", 30.0444, 31.2357),
        CityRecord("الإسكندرية", "Alexandria", "مصر", "Egypt", "EG", 31.2001, 29.9187),
        CityRecord("مكة المكرمة", "Makkah", "السعودية", "Saudi Arabia", "SA", 21.3891, 39.8579),
        CityRecord("لندن", "London", "المملكة المتحدة", "United Kingdom", "GB", 51.5072, -0.1276)
    )

    @Test
    fun `search supports normalized Arabic and English queries`() {
        assertEquals("الإسكندرية", CityLookup.search(sampleCities, "الاسكندريه").single().city)
        assertEquals("مكة المكرمة", CityLookup.search(sampleCities, "makkah").single().city)
        assertEquals(2, CityLookup.search(sampleCities, "مصر").size)
    }

    @Test
    fun `findNearest returns closest city using offline haversine distance`() {
        // Near Giza pyramids (close to Cairo)
        val nearest = CityLookup.findNearest(sampleCities, 29.9792, 31.1342)
        assertEquals("القاهرة", nearest?.city)
        assertTrue(CityLookup.haversineKm(30.0444, 31.2357, 31.2001, 29.9187) in 170.0..190.0)
    }
}
