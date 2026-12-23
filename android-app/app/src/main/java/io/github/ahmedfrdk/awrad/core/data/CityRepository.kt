package io.github.ahmedfrdk.awrad.core.data

import android.content.Context
import dagger.hilt.android.qualifiers.ApplicationContext
import io.github.ahmedfrdk.awrad.domain.prayer.CityLookup
import io.github.ahmedfrdk.awrad.domain.prayer.CityRecord
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class CityRepository @Inject constructor(
    @ApplicationContext private val context: Context
) {
    @Volatile
    private var cachedCities: List<CityRecord>? = null

    suspend fun getAllCities(): List<CityRecord> {
        cachedCities?.let { return it }
        return withContext(Dispatchers.IO) {
            cachedCities?.let { return@withContext it }
            val json = context.assets.open("world_cities.json").bufferedReader().use { it.readText() }
            val array = JSONArray(json)
            val result = ArrayList<CityRecord>(array.length())
            for (i in 0 until array.length()) {
                val obj = array.getJSONObject(i)
                result.add(
                    CityRecord(
                        city = obj.getString("city"),
                        cityEn = obj.optString("cityEn", ""),
                        country = obj.getString("country"),
                        countryEn = obj.optString("countryEn", ""),
                        isoCode = obj.optString("isoCode", ""),
                        lat = obj.getDouble("lat"),
                        long = obj.getDouble("long")
                    )
                )
            }
            cachedCities = result
            result
        }
    }

    suspend fun search(query: String): List<CityRecord> {
        val all = getAllCities()
        return CityLookup.search(all, query)
    }

    suspend fun findNearest(lat: Double, lon: Double): CityRecord? {
        val all = getAllCities()
        return CityLookup.findNearest(all, lat, lon)
    }
}
