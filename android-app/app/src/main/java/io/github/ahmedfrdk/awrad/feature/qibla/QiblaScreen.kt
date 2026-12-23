package io.github.ahmedfrdk.awrad.feature.qibla

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Explore
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerLocation
import io.github.ahmedfrdk.awrad.domain.qibla.QiblaCalculator
import java.util.Locale
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun QiblaScreen(
    location: PrayerLocation?,
    onPickLocation: () -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val haptic = LocalHapticFeedback.current
    var reading by remember { mutableStateOf(CompassReading()) }
    var wasAligned by remember { mutableStateOf(false) }

    val qiblaBearing = remember(location) {
        location?.let { QiblaCalculator.calculateBearingDegrees(it.latitude, it.longitude) }
    }
    val distanceKm = remember(location) {
        location?.let { QiblaCalculator.calculateDistanceKm(it.latitude, it.longitude) }
    }

    if (location != null) {
        DisposableEffect(location.latitude, location.longitude) {
            val monitor = QiblaSensorMonitor(
                context = context,
                latitude = location.latitude,
                longitude = location.longitude
            ) { next ->
                reading = next
            }
            monitor.start()
            onDispose { monitor.stop() }
        }
    }

    val isAligned = qiblaBearing != null &&
        reading.hasSensor &&
        QiblaCalculator.isAlignedToQibla(reading.azimuthDeg, qiblaBearing.toFloat(), toleranceDeg = 5f)

    LaunchedEffect(isAligned) {
        if (isAligned && !wasAligned) {
            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
        }
        wasAligned = isAligned
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("اتجاه القبلة") },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                            contentDescription = "رجوع"
                        )
                    }
                }
            )
        }
    ) { innerPadding ->
        if (location == null || qiblaBearing == null || distanceKm == null) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
                    .padding(28.dp),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Icon(
                    imageVector = Icons.Rounded.LocationOn,
                    contentDescription = null,
                    modifier = Modifier.size(64.dp),
                    tint = MaterialTheme.colorScheme.primary
                )
                Spacer(modifier = Modifier.height(14.dp))
                Text(
                    text = "حدد موقعك أولاً",
                    style = MaterialTheme.typography.titleLarge
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "يُحسب اتجاه القبلة محلياً بالكامل دون اتصال بالإنترنت انطلاقاً من إحداثيات مدينتك.",
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(20.dp))
                Button(onClick = onPickLocation) {
                    Text("تحديد المدينة أو الموقع")
                }
            }
            return@Scaffold
        }

        val cardinal = QiblaCalculator.cardinalDirectionArabic(qiblaBearing)
        val bearingText = String.format(Locale.US, "%.1f°", qiblaBearing)
        val distanceText = QiblaCalculator.formatDistanceKm(distanceKm)

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 14.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Location & alignment status chip
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = if (isAligned) {
                    MaterialTheme.colorScheme.primaryContainer
                } else {
                    MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.65f)
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = if (isAligned) Icons.Rounded.CheckCircle else Icons.Rounded.Explore,
                        contentDescription = null,
                        tint = if (isAligned) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (isAligned) {
                                "الهاتف باتجاه القبلة الآن"
                            } else {
                                location.displayName
                            },
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = if (reading.isTrueNorth) {
                                "مرجع الشمال الحقيقي (مع تصحيح الانحراف المغناطيسي)"
                            } else {
                                "القبلة نحو $cardinal ($bearingText)"
                            },
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(24.dp))

            if (!reading.hasSensor) {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(20.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                ) {
                    Column(
                        modifier = Modifier.padding(22.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.WarningAmber,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.secondary,
                            modifier = Modifier.size(40.dp)
                        )
                        Spacer(modifier = Modifier.height(10.dp))
                        Text(
                            text = "هذا الجهاز لا يحتوي على مستشعر بوصلة",
                            style = MaterialTheme.typography.titleMedium,
                            textAlign = TextAlign.Center
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = "يمكنك توجيه نفسك يدوياً نحو الشمال ثم الدوران بزاوية $bearingText نحو $cardinal.",
                            style = MaterialTheme.typography.bodyLarge,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            textAlign = TextAlign.Center
                        )
                    }
                }
            } else {
                QiblaDialCanvas(
                    azimuthDeg = reading.azimuthDeg,
                    qiblaBearingDeg = qiblaBearing.toFloat(),
                    isAligned = isAligned,
                    modifier = Modifier
                        .size(290.dp)
                        .semantics {
                            contentDescription = "بوصلة القبلة، الاتجاه $bearingText نحو $cardinal، الزاوية الحالية ${reading.azimuthDeg.roundToInt()} درجة"
                        }
                )
            }

            Spacer(modifier = Modifier.height(24.dp))

            // Metrics row
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                MetricTile(
                    label = "زاوية القبلة",
                    value = bearingText,
                    subLabel = cardinal,
                    modifier = Modifier.weight(1f)
                )
                MetricTile(
                    label = "المسافة إلى الكعبة",
                    value = distanceText,
                    subLabel = "خط مستقيم",
                    modifier = Modifier.weight(1f)
                )
            }

            if (reading.hasSensor && reading.needsCalibration) {
                Spacer(modifier = Modifier.height(16.dp))
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.65f),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.WarningAmber,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onSecondaryContainer
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Text(
                            text = "دقة البوصلة منخفضة — حرّك الهاتف في شكل رقم (8) بعيداً عن المعادن والمغناطيس.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSecondaryContainer
                        )
                    }
                }
            } else {
                Spacer(modifier = Modifier.height(16.dp))
                Text(
                    text = "ضع الهاتف مسطحاً بعيداً عن الحافظات المغناطيسية للحصول على أدق قراءة.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center
                )
            }
        }
    }
}

@Composable
private fun MetricTile(
    label: String,
    value: String,
    subLabel: String,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier,
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = value,
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.primary
            )
            Text(
                text = subLabel,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

@Composable
private fun QiblaDialCanvas(
    azimuthDeg: Float,
    qiblaBearingDeg: Float,
    isAligned: Boolean,
    modifier: Modifier = Modifier
) {
    val primary = MaterialTheme.colorScheme.primary
    val gold = MaterialTheme.colorScheme.secondary
    val ringBg = MaterialTheme.colorScheme.surface
    val tickColor = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.4f)
    val alignedGlow = primary.copy(alpha = 0.14f)

    Box(modifier = modifier, contentAlignment = Alignment.Center) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val center = Offset(size.width / 2f, size.height / 2f)
            val radius = size.minDimension / 2f - 12f

            // Outer ring fill & border
            drawCircle(color = if (isAligned) alignedGlow else ringBg, radius = radius, center = center)
            drawCircle(
                color = if (isAligned) primary else tickColor,
                radius = radius,
                center = center,
                style = Stroke(width = if (isAligned) 8f else 4f)
            )

            // Rotating compass ticks (relative to phone heading)
            rotate(degrees = -azimuthDeg, pivot = center) {
                for (deg in 0 until 360 step 15) {
                    val isCardinal = deg % 90 == 0
                    val rad = QiblaCalculator.compassAngleToCanvasRad(deg.toFloat())
                    val outer = radius - 14f
                    val inner = if (isCardinal) outer - 22f else outer - 11f
                    drawLine(
                        color = if (deg == 0) Color(0xFFB3261E) else tickColor,
                        start = Offset(
                            center.x + (inner * cos(rad)).toFloat(),
                            center.y + (inner * sin(rad)).toFloat()
                        ),
                        end = Offset(
                            center.x + (outer * cos(rad)).toFloat(),
                            center.y + (outer * sin(rad)).toFloat()
                        ),
                        strokeWidth = if (isCardinal) 5f else 2.5f
                    )
                }

                // Kaaba marker dot on ring at exact qiblaBearing
                val qiblaRad = QiblaCalculator.compassAngleToCanvasRad(qiblaBearingDeg)
                val markerDist = radius - 42f
                val markerPos = Offset(
                    center.x + (markerDist * cos(qiblaRad)).toFloat(),
                    center.y + (markerDist * sin(qiblaRad)).toFloat()
                )
                drawCircle(color = gold, radius = 16f, center = markerPos)
                drawCircle(color = Color(0xFF1A1A1A), radius = 9f, center = markerPos)
            }

            // Needle pointing toward Qibla relative to top of device
            val needleRotation = qiblaBearingDeg - azimuthDeg
            rotate(degrees = needleRotation, pivot = center) {
                val needlePath = Path().apply {
                    moveTo(center.x, center.y - (radius - 68f))
                    lineTo(center.x - 16f, center.y + 12f)
                    lineTo(center.x + 16f, center.y + 12f)
                    close()
                }
                drawPath(path = needlePath, color = if (isAligned) primary else gold)

                val tailPath = Path().apply {
                    moveTo(center.x, center.y + 52f)
                    lineTo(center.x - 11f, center.y + 12f)
                    lineTo(center.x + 11f, center.y + 12f)
                    close()
                }
                drawPath(path = tailPath, color = tickColor)
            }

            // Center pivot cap
            drawCircle(color = primary, radius = 12f, center = center)
            drawCircle(color = ringBg, radius = 5f, center = center)
        }

        // Fixed top reference pointer (phone forward direction)
        Text(
            text = "▲",
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = if (isAligned) primary else gold,
            modifier = Modifier
                .align(Alignment.TopCenter)
                .padding(top = 0.dp)
        )
    }
}
