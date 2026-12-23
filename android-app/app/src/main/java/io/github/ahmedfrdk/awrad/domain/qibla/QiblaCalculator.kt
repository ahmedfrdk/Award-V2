package io.github.ahmedfrdk.awrad.domain.qibla

import java.util.Locale
import kotlin.math.PI
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Pure Kotlin great-circle Qibla calculator (zero network or Android framework deps).
 */
object QiblaCalculator {
    const val KAABA_LATITUDE = 21.422487
    const val KAABA_LONGITUDE = 39.826206
    private const val EARTH_RADIUS_KM = 6371.0088

    /**
     * Returns initial true-north bearing in degrees [0.0, 360.0) toward the Kaaba.
     */
    fun calculateBearingDegrees(latitude: Double, longitude: Double): Double {
        val distance = calculateDistanceKm(latitude, longitude)
        if (distance < 0.05) return 0.0

        val lat1 = Math.toRadians(latitude)
        val lat2 = Math.toRadians(KAABA_LATITUDE)
        val dLng = Math.toRadians(KAABA_LONGITUDE - longitude)

        val y = sin(dLng)
        val x = cos(lat1) * kotlin.math.tan(lat2) - sin(lat1) * cos(dLng)
        val bearingRad = atan2(y, x)
        return normalizeDegrees(Math.toDegrees(bearingRad))
    }

    /**
     * Returns great-circle Haversine distance in kilometers to the Kaaba.
     */
    fun calculateDistanceKm(latitude: Double, longitude: Double): Double {
        val dLat = Math.toRadians(KAABA_LATITUDE - latitude)
        val dLng = Math.toRadians(KAABA_LONGITUDE - longitude)
        val lat1 = Math.toRadians(latitude)
        val lat2 = Math.toRadians(KAABA_LATITUDE)

        val sinDLat = sin(dLat / 2.0)
        val sinDLng = sin(dLng / 2.0)
        val a = sinDLat * sinDLat + cos(lat1) * cos(lat2) * sinDLng * sinDLng
        val c = 2.0 * atan2(sqrt(a), sqrt((1.0 - a).coerceAtLeast(0.0)))
        return EARTH_RADIUS_KM * c
    }

    fun normalizeDegrees(degrees: Double): Double {
        val mod = degrees % 360.0
        return if (mod < 0.0) mod + 360.0 else mod
    }

    fun normalizeDegrees(degrees: Float): Float {
        val mod = degrees % 360f
        return if (mod < 0f) mod + 360f else mod
    }

    /**
     * Returns signed shortest delta in degrees (-180.0, 180.0] from [fromDeg] to [toDeg].
     */
    fun shortestAngleDelta(fromDeg: Float, toDeg: Float): Float {
        var diff = (toDeg - fromDeg) % 360f
        if (diff > 180f) diff -= 360f
        if (diff <= -180f) diff += 360f
        return diff
    }

    /**
     * Smoothly interpolates compass heading while handling 359° <-> 1° wrap-around.
     */
    fun lowPassSmoothAngle(currentDeg: Float, targetDeg: Float, alpha: Float = 0.16f): Float {
        val delta = shortestAngleDelta(currentDeg, targetDeg)
        return normalizeDegrees(currentDeg + delta * alpha.coerceIn(0.01f, 1f))
    }

    fun isAlignedToQibla(
        headingDeg: Float,
        qiblaBearingDeg: Float,
        toleranceDeg: Float = 5f
    ): Boolean {
        return kotlin.math.abs(shortestAngleDelta(headingDeg, qiblaBearingDeg)) <= toleranceDeg
    }

    fun cardinalDirectionArabic(degrees: Double): String {
        val norm = normalizeDegrees(degrees)
        return when {
            norm < 22.5 || norm >= 337.5 -> "شمال"
            norm < 67.5 -> "شمال شرق"
            norm < 112.5 -> "شرق"
            norm < 157.5 -> "جنوب شرق"
            norm < 202.5 -> "جنوب"
            norm < 247.5 -> "جنوب غرب"
            norm < 292.5 -> "غرب"
            else -> "شمال غرب"
        }
    }

    fun formatDistanceKm(distanceKm: Double): String = when {
        distanceKm < 1.0 -> String.format(Locale.US, "%.0f م", distanceKm * 1000.0)
        distanceKm < 100.0 -> String.format(Locale.US, "%.1f كم", distanceKm)
        else -> String.format(Locale.US, "%.0f كم", distanceKm)
    }

    /**
     * Converts polar angle (0°=North, clockwise) to Compose Canvas radians (0=East, clockwise).
     */
    fun compassAngleToCanvasRad(degrees: Float): Double = (degrees - 90.0) * (PI / 180.0)
}
