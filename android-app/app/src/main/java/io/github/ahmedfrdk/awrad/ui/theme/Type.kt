package io.github.ahmedfrdk.awrad.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import io.github.ahmedfrdk.awrad.R

val TajawalFont = FontFamily(
    Font(R.font.tajawal_regular, FontWeight.Normal),
    Font(R.font.tajawal_regular, FontWeight.Medium),
    Font(R.font.tajawal_bold, FontWeight.SemiBold),
    Font(R.font.tajawal_bold, FontWeight.Bold)
)

val AmiriFont = FontFamily(
    Font(R.font.amiri_regular, FontWeight.Normal),
    Font(R.font.amiri_bold, FontWeight.Bold)
)

val UthmanicFont = FontFamily(
    Font(R.font.uthmanic_hafs_v22, FontWeight.Normal)
)

fun buildAwradTypography(scale: Float = 1f): Typography {
    val s = scale.coerceIn(0.85f, 1.35f)
    return Typography(
        displayLarge = TextStyle(
            fontFamily = TajawalFont,
            fontWeight = FontWeight.Bold,
            fontSize = (40 * s).sp,
            lineHeight = (50 * s).sp
        ),
        headlineMedium = TextStyle(
            fontFamily = TajawalFont,
            fontWeight = FontWeight.Bold,
            fontSize = (24 * s).sp,
            lineHeight = (34 * s).sp
        ),
        titleLarge = TextStyle(
            fontFamily = TajawalFont,
            fontWeight = FontWeight.Bold,
            fontSize = (20 * s).sp,
            lineHeight = (28 * s).sp
        ),
        titleMedium = TextStyle(
            fontFamily = TajawalFont,
            fontWeight = FontWeight.Bold,
            fontSize = (16 * s).sp,
            lineHeight = (24 * s).sp
        ),
        bodyLarge = TextStyle(
            fontFamily = TajawalFont,
            fontWeight = FontWeight.Normal,
            fontSize = (15 * s).sp,
            lineHeight = (24 * s).sp
        ),
        bodyMedium = TextStyle(
            fontFamily = TajawalFont,
            fontWeight = FontWeight.Normal,
            fontSize = (13 * s).sp,
            lineHeight = (20 * s).sp
        ),
        labelLarge = TextStyle(
            fontFamily = TajawalFont,
            fontWeight = FontWeight.Bold,
            fontSize = (14 * s).sp,
            lineHeight = (20 * s).sp
        ),
        labelMedium = TextStyle(
            fontFamily = TajawalFont,
            fontWeight = FontWeight.Medium,
            fontSize = (12 * s).sp,
            lineHeight = (16 * s).sp
        )
    )
}
