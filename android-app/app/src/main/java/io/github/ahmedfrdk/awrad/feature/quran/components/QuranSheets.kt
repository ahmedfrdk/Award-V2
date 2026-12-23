package io.github.ahmedfrdk.awrad.feature.quran.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.BookmarkBorder
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.ahmedfrdk.awrad.domain.audio.AyahRepeatOption
import io.github.ahmedfrdk.awrad.domain.quran.HighlightColor
import io.github.ahmedfrdk.awrad.domain.quran.QuranPaperMode
import io.github.ahmedfrdk.awrad.feature.quran.SelectedAyahSheet
import io.github.ahmedfrdk.awrad.ui.theme.AmiriFont
import io.github.ahmedfrdk.awrad.ui.theme.UthmanicFont

data class QuranPaperColors(
    val background: Color,
    val text: Color,
    val muted: Color,
    val accent: Color,
    val surface: Color
)

fun paletteForPaperMode(mode: QuranPaperMode): QuranPaperColors = when (mode) {
    QuranPaperMode.PARCHMENT -> QuranPaperColors(
        background = Color(0xFFFAF6EE),
        text = Color(0xFF1A1D1B),
        muted = Color(0xFF5A5F5C),
        accent = Color(0xFF0B4F43),
        surface = Color(0xFFF1EADF)
    )
    QuranPaperMode.CRISP -> QuranPaperColors(
        background = Color(0xFFFFFFFF),
        text = Color(0xFF151817),
        muted = Color(0xFF59605D),
        accent = Color(0xFF0B4F43),
        surface = Color(0xFFF2F5F4)
    )
    QuranPaperMode.SEPIA -> QuranPaperColors(
        background = Color(0xFFF3E7CE),
        text = Color(0xFF2D2315),
        muted = Color(0xFF6B5B44),
        accent = Color(0xFF7A5616),
        surface = Color(0xFFE8D8B8)
    )
    QuranPaperMode.NIGHT -> QuranPaperColors(
        background = Color(0xFF141817),
        text = Color(0xFFE6EBE8),
        muted = Color(0xFF9AA7A1),
        accent = Color(0xFF74C9B6),
        surface = Color(0xFF1F2725)
    )
}

fun highlightTint(color: HighlightColor, isNight: Boolean): Color = when (color) {
    HighlightColor.GOLD -> if (isNight) Color(0x55B88F3A) else Color(0x55F4D47C)
    HighlightColor.EMERALD -> if (isNight) Color(0x552E8B75) else Color(0x558ED6C4)
    HighlightColor.SKY -> if (isNight) Color(0x553B7EA1) else Color(0x559CD0EC)
    HighlightColor.ROSE -> if (isNight) Color(0x55A85263) else Color(0x55F2B8C3)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AyahTafsirSheet(
    sheet: SelectedAyahSheet,
    onPlayAyah: (repeatCount: Int) -> Unit,
    onEditHighlight: () -> Unit,
    onCopy: () -> Unit,
    onShare: () -> Unit,
    onDismiss: () -> Unit
) {
    var repeatCount by remember { mutableStateOf(1) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 560.dp)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text(
                text = "${sheet.surahName} • آية ${sheet.ayah.ayahNumber}",
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.primary
            )
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = sheet.ayah.textUthmani,
                    fontFamily = UthmanicFont,
                    fontSize = 23.sp,
                    lineHeight = 40.sp,
                    modifier = Modifier.padding(14.dp)
                )
            }

            if (sheet.existingHighlight?.note?.isNotBlank() == true) {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.secondaryContainer,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text("ملاحظتك:", style = MaterialTheme.typography.labelMedium)
                        Text(sheet.existingHighlight.note, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                FilledTonalButton(
                    onClick = onEditHighlight,
                    modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                ) {
                    Icon(Icons.Rounded.BookmarkBorder, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(if (sheet.existingHighlight != null) "تعديل" else "تظليل")
                }
                OutlinedButton(
                    onClick = onCopy,
                    modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                ) {
                    Icon(Icons.Rounded.ContentCopy, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("نسخ")
                }
                OutlinedButton(
                    onClick = onShare,
                    modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                ) {
                    Icon(Icons.Rounded.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("مشاركة")
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Button(
                    onClick = { onPlayAyah(repeatCount) },
                    modifier = Modifier.heightIn(min = 48.dp)
                ) {
                    Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("استماع")
                }
                AyahRepeatOption.entries.forEach { opt ->
                    FilterChip(
                        selected = repeatCount == opt.count,
                        onClick = { repeatCount = opt.count },
                        label = { Text(opt.arabicLabel) }
                    )
                }
            }

            HorizontalDivider()
            Text("التفسير الميسر", style = MaterialTheme.typography.titleMedium)

            if (sheet.isLoadingTafsir) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 20.dp),
                    contentAlignment = Alignment.Center
                ) {
                    CircularProgressIndicator(modifier = Modifier.size(28.dp))
                }
            } else {
                Text(
                    text = sheet.tafsirText,
                    fontFamily = AmiriFont,
                    fontSize = 19.sp,
                    lineHeight = 33.sp,
                    color = MaterialTheme.colorScheme.onSurface
                )
            }

            Text(
                text = "المصدر: التفسير الميسر — النص القرآني: مشروع تنزيل (CC BY 3.0)",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

@Composable
fun HighlightEditorDialog(
    initialColor: HighlightColor,
    initialNote: String,
    canDelete: Boolean,
    onSave: (HighlightColor, String) -> Unit,
    onDelete: () -> Unit,
    onDismiss: () -> Unit
) {
    var selectedColor by remember { mutableStateOf(initialColor) }
    var note by remember { mutableStateOf(initialNote) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("تظليل الآية وملاحظة") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("اختر اللون", style = MaterialTheme.typography.labelLarge)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceEvenly
                ) {
                    HighlightColor.entries.forEach { color ->
                        val isSelected = color == selectedColor
                        Surface(
                            modifier = Modifier
                                .size(44.dp)
                                .clip(CircleShape)
                                .clickable { selectedColor = color },
                            shape = CircleShape,
                            color = highlightTint(color, isNight = false).copy(alpha = 0.9f),
                            border = if (isSelected) {
                                BorderStroke(3.dp, MaterialTheme.colorScheme.primary)
                            } else {
                                BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
                            }
                        ) {}
                    }
                }
                OutlinedTextField(
                    value = note,
                    onValueChange = { note = it },
                    label = { Text("ملاحظة أو تدبر (اختياري)") },
                    modifier = Modifier.fillMaxWidth(),
                    minLines = 2,
                    maxLines = 4
                )
            }
        },
        confirmButton = {
            Button(onClick = { onSave(selectedColor, note) }) { Text("حفظ") }
        },
        dismissButton = {
            Row {
                if (canDelete) {
                    TextButton(onClick = onDelete) {
                        Icon(Icons.Rounded.Delete, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("إزالة")
                    }
                }
                TextButton(onClick = onDismiss) { Text("إلغاء") }
            }
        }
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ReaderDisplaySheet(
    paperMode: QuranPaperMode,
    fontSizeSp: Float,
    onPaperModeChange: (QuranPaperMode) -> Unit,
    onFontSizeChange: (Float) -> Unit,
    onDismiss: () -> Unit
) {
    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Text("إعدادات القراءة", style = MaterialTheme.typography.titleLarge)
            Text("خلفية المصحف", style = MaterialTheme.typography.titleMedium)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                QuranPaperMode.entries.forEach { mode ->
                    val colors = paletteForPaperMode(mode)
                    val selected = mode == paperMode
                    Surface(
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 56.dp)
                            .clickable { onPaperModeChange(mode) },
                        shape = RoundedCornerShape(12.dp),
                        color = colors.background,
                        border = BorderStroke(
                            width = if (selected) 2.5.dp else 1.dp,
                            color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline
                        )
                    ) {
                        Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(6.dp)) {
                            Text(
                                text = mode.arabicName,
                                style = MaterialTheme.typography.labelMedium,
                                color = colors.text
                            )
                        }
                    }
                }
            }
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "حجم خط المصحف (${fontSizeSp.toInt()})",
                style = MaterialTheme.typography.titleMedium
            )
            Slider(
                value = fontSizeSp,
                onValueChange = onFontSizeChange,
                valueRange = 18f..42f
            )
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(paletteForPaperMode(paperMode).background, RoundedCornerShape(12.dp))
                    .padding(12.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
                    fontFamily = UthmanicFont,
                    fontSize = fontSizeSp.sp,
                    color = paletteForPaperMode(paperMode).text
                )
            }
        }
    }
}
