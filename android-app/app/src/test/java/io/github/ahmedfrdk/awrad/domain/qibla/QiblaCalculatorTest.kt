package io.github.ahmedfrdk.awrad.domain.qibla

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class QiblaCalculatorTest {

    @Test
    fun bearingsMatchKnownMajorCities() {
        // Cairo -> ~136° SE
        val cairo = QiblaCalculator.calculateBearingDegrees(30.0444, 31.2357)
        assertEquals(136.1, cairo, 1.5)

        // London -> ~119° ESE
        val london = QiblaCalculator.calculateBearingDegrees(51.5074, -0.1278)
        assertEquals(119.0, london, 1.5)

        // Riyadh -> ~244° WSW
        val riyadh = QiblaCalculator.calculateBearingDegrees(24.7136, 46.6753)
        assertEquals(244.0, riyadh, 1.5)

        // Jakarta -> ~295° WNW
        val jakarta = QiblaCalculator.calculateBearingDegrees(-6.2088, 106.8456)
        assertEquals(295.2, jakarta, 1.5)

        // Toronto -> ~54.6° NE
        val toronto = QiblaCalculator.calculateBearingDegrees(43.6532, -79.3832)
        assertEquals(54.6, toronto, 1.5)
    }

    @Test
    fun kaabaCoordinatesHaveZeroDistance() {
        val distance = QiblaCalculator.calculateDistanceKm(
            QiblaCalculator.KAABA_LATITUDE,
            QiblaCalculator.KAABA_LONGITUDE
        )
        assertEquals(0.0, distance, 0.01)
    }

    @Test
    fun cairoDistanceToMakkahIsApproximate() {
        val distance = QiblaCalculator.calculateDistanceKm(30.0444, 31.2357)
        assertEquals(1285.0, distance, 25.0)
    }

    @Test
    fun shortestAngleDeltaHandlesWrapAround() {
        assertEquals(2f, QiblaCalculator.shortestAngleDelta(359f, 1f), 0.001f)
        assertEquals(-2f, QiblaCalculator.shortestAngleDelta(1f, 359f), 0.001f)
        assertEquals(180f, QiblaCalculator.shortestAngleDelta(0f, 180f), 0.001f)
    }

    @Test
    fun lowPassSmoothAngleNeverJumpsAcrossNorth() {
        val smoothed = QiblaCalculator.lowPassSmoothAngle(currentDeg = 359f, targetDeg = 1f, alpha = 0.5f)
        assertEquals(0f, smoothed, 0.01f)
    }

    @Test
    fun alignmentRespectsToleranceAcrossWrapAround() {
        assertTrue(QiblaCalculator.isAlignedToQibla(headingDeg = 358f, qiblaBearingDeg = 2f, toleranceDeg = 5f))
        assertFalse(QiblaCalculator.isAlignedToQibla(headingDeg = 350f, qiblaBearingDeg = 2f, toleranceDeg = 5f))
    }

    @Test
    fun cardinalLabelsAndDistanceFormattingWork() {
        assertEquals("شمال", QiblaCalculator.cardinalDirectionArabic(0.0))
        assertEquals("شرق", QiblaCalculator.cardinalDirectionArabic(90.0))
        assertEquals("جنوب شرق", QiblaCalculator.cardinalDirectionArabic(136.0))
        assertEquals("غرب", QiblaCalculator.cardinalDirectionArabic(270.0))
        assertEquals("500 م", QiblaCalculator.formatDistanceKm(0.5))
        assertEquals("42.3 كم", QiblaCalculator.formatDistanceKm(42.3))
        assertEquals("1285 كم", QiblaCalculator.formatDistanceKm(1285.2))
    }
}
