package io.github.ahmedfrdk.awrad.feature.qibla

import android.content.Context
import android.hardware.GeomagneticField
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import io.github.ahmedfrdk.awrad.domain.qibla.QiblaCalculator

data class CompassReading(
    val azimuthDeg: Float = 0f,
    val hasSensor: Boolean = true,
    val isTrueNorth: Boolean = false,
    val needsCalibration: Boolean = false
)

/**
 * Lifecycle-safe compass sensor monitor.
 * Prefers Sensor.TYPE_ROTATION_VECTOR and falls back to Accelerometer + Magnetometer,
 * applying GeomagneticField declination to align magnetic north with true north.
 */
class QiblaSensorMonitor(
    context: Context,
    private val latitude: Double?,
    private val longitude: Double?,
    private val onReading: (CompassReading) -> Unit
) : SensorEventListener {

    private val sensorManager = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
    private val rotationVector = sensorManager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
    private val accelerometer = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
    private val magnetometer = sensorManager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)

    private val rotationMatrix = FloatArray(9)
    private val orientationAngles = FloatArray(3)
    private val gravity = FloatArray(3)
    private val geomagnetic = FloatArray(3)
    private var hasGravity = false
    private var hasMagnetic = false
    private var smoothedAzimuth: Float? = null
    private var needsCalibration = false

    private val declinationDeg: Float = if (latitude != null && longitude != null) {
        try {
            GeomagneticField(
                latitude.toFloat(),
                longitude.toFloat(),
                0f,
                System.currentTimeMillis()
            ).declination
        } catch (_: Exception) {
            0f
        }
    } else {
        0f
    }

    private val isTrueNorth = latitude != null && longitude != null

    val hasCompassSensor: Boolean
        get() = rotationVector != null || (accelerometer != null && magnetometer != null)

    fun start() {
        if (!hasCompassSensor) {
            onReading(CompassReading(hasSensor = false))
            return
        }
        if (rotationVector != null) {
            sensorManager.registerListener(this, rotationVector, SensorManager.SENSOR_DELAY_UI)
        } else {
            accelerometer?.let {
                sensorManager.registerListener(this, it, SensorManager.SENSOR_DELAY_UI)
            }
            magnetometer?.let {
                sensorManager.registerListener(this, it, SensorManager.SENSOR_DELAY_UI)
            }
        }
    }

    fun stop() {
        sensorManager.unregisterListener(this)
    }

    override fun onSensorChanged(event: SensorEvent) {
        var rawAzimuth: Float? = null

        when (event.sensor.type) {
            Sensor.TYPE_ROTATION_VECTOR -> {
                SensorManager.getRotationMatrixFromVector(rotationMatrix, event.values)
                SensorManager.getOrientation(rotationMatrix, orientationAngles)
                rawAzimuth = Math.toDegrees(orientationAngles[0].toDouble()).toFloat()
            }
            Sensor.TYPE_ACCELEROMETER -> {
                System.arraycopy(event.values, 0, gravity, 0, 3)
                hasGravity = true
            }
            Sensor.TYPE_MAGNETIC_FIELD -> {
                System.arraycopy(event.values, 0, geomagnetic, 0, 3)
                hasMagnetic = true
            }
        }

        if (rawAzimuth == null && hasGravity && hasMagnetic) {
            val ok = SensorManager.getRotationMatrix(rotationMatrix, null, gravity, geomagnetic)
            if (ok) {
                SensorManager.getOrientation(rotationMatrix, orientationAngles)
                rawAzimuth = Math.toDegrees(orientationAngles[0].toDouble()).toFloat()
            }
        }

        val azimuth = rawAzimuth ?: return
        val trueAzimuth = QiblaCalculator.normalizeDegrees(azimuth + declinationDeg)
        val prev = smoothedAzimuth
        val next = if (prev == null) {
            trueAzimuth
        } else {
            QiblaCalculator.lowPassSmoothAngle(prev, trueAzimuth, alpha = 0.18f)
        }
        smoothedAzimuth = next

        onReading(
            CompassReading(
                azimuthDeg = next,
                hasSensor = true,
                isTrueNorth = isTrueNorth,
                needsCalibration = needsCalibration
            )
        )
    }

    override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) {
        if (sensor.type == Sensor.TYPE_MAGNETIC_FIELD || sensor.type == Sensor.TYPE_ROTATION_VECTOR) {
            needsCalibration = accuracy == SensorManager.SENSOR_STATUS_UNRELIABLE ||
                accuracy == SensorManager.SENSOR_STATUS_ACCURACY_LOW
        }
    }
}
