package io.github.ahmedfrdk.awrad.domain.prayer

import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

object CityLookup {

    fun search(cities: List<CityRecord>, query: String): List<CityRecord> {
        val trimmed = query.trim()
        if (trimmed.isEmpty()) return cities
        val lower = trimmed.lowercase()
        val normalizedQuery = normalizeArabic(trimmed)

        return cities.filter { c ->
            normalizeArabic(c.city).contains(normalizedQuery) ||
                normalizeArabic(c.country).contains(normalizedQuery) ||
                c.cityEn.lowercase().contains(lower) ||
                c.countryEn.lowercase().contains(lower)
        }
    }

    fun findNearest(cities: List<CityRecord>, latitude: Double, longitude: Double): CityRecord? {
        return cities.minByOrNull { haversineKm(latitude, longitude, it.lat, it.long) }
    }

    fun haversineKm(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double {
        val r = 6371.0
        val dLat = Math.toRadians(lat2 - lat1)
        val dLon = Math.toRadians(lon2 - lon1)
        val a = sin(dLat / 2) * sin(dLat / 2) +
            cos(Math.toRadians(lat1)) * cos(Math.toRadians(lat2)) *
            sin(dLon / 2) * sin(dLon / 2)
        val c = 2 * atan2(sqrt(a), sqrt(1 - a))
        return r * c
    }

    private fun normalizeArabic(text: String): String = text
        .replace(Regex("[\\u064B-\\u065F\\u0670]"), "")
        .replace(Regex("[أإآٱ]"), "ا")
        .replace('ى', 'ي')
        .replace('ة', 'ه')
        .trim()
}
