package io.github.ahmedfrdk.awrad.feature.prayer.components

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimePicker
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import io.github.ahmedfrdk.awrad.core.data.prefs.UserPrefs
import io.github.ahmedfrdk.awrad.domain.prayer.AsrMadhab
import io.github.ahmedfrdk.awrad.domain.prayer.CustomReminder
import io.github.ahmedfrdk.awrad.domain.prayer.HighLatRule
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerAlertMode
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerCalculationMethod
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerType

@Composable
fun PrayerModeDialog(
    prayer: PrayerType,
    currentMode: PrayerAlertMode,
    onSelected: (PrayerAlertMode) -> Unit,
    onDismiss: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("تنبيه ${prayer.arabicName}") },
        text = {
            Column {
                PrayerAlertMode.entries.forEach { mode ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onSelected(mode) }
                            .padding(vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        RadioButton(
                            selected = mode == currentMode,
                            onClick = { onSelected(mode) }
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(mode.arabicLabel, style = MaterialTheme.typography.bodyLarge)
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) { Text("إغلاق") }
        }
    )
}

@Composable
fun HijriOffsetDialog(
    offsetDays: Int,
    previewHijri: String,
    onAdjust: (Int) -> Unit,
    onDismiss: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("تعديل التاريخ الهجري") },
        text = {
            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
                Text(
                    "عدّل الأيام للمطابقة مع الرؤية الشرعية",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(16.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = { onAdjust(-1) }) {
                        Icon(Icons.Rounded.Remove, contentDescription = "إنقاص يوم")
                    }
                    Text(
                        text = if (offsetDays > 0) "+$offsetDays" else "$offsetDays",
                        style = MaterialTheme.typography.headlineMedium,
                        modifier = Modifier.padding(horizontal = 20.dp)
                    )
                    IconButton(onClick = { onAdjust(1) }) {
                        Icon(Icons.Rounded.Add, contentDescription = "زيادة يوم")
                    }
                }
                Spacer(modifier = Modifier.height(12.dp))
                Text(
                    text = previewHijri,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.primary
                )
            }
        },
        confirmButton = {
            Button(onClick = onDismiss) { Text("حفظ") }
        }
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PrayerCalculationSheet(
    prefs: UserPrefs,
    onMethodSelected: (PrayerCalculationMethod) -> Unit,
    onMadhabSelected: (AsrMadhab) -> Unit,
    onHighLatSelected: (HighLatRule) -> Unit,
    onOffsetChanged: (PrayerType, Int) -> Unit,
    onDismiss: () -> Unit
) {
    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 560.dp)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp)
        ) {
            Text("طريقة الحساب والمذهب", style = MaterialTheme.typography.titleLarge)
            Spacer(modifier = Modifier.height(12.dp))

            Text("الهيئة الفلكية", style = MaterialTheme.typography.titleMedium)
            PrayerCalculationMethod.entries.forEach { method ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onMethodSelected(method) }
                        .padding(vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    RadioButton(
                        selected = prefs.method == method,
                        onClick = { onMethodSelected(method) }
                    )
                    Text(method.arabicName, style = MaterialTheme.typography.bodyLarge)
                }
            }

            Spacer(modifier = Modifier.height(12.dp))
            Text("مذهب صلاة العصر", style = MaterialTheme.typography.titleMedium)
            AsrMadhab.entries.forEach { madhab ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onMadhabSelected(madhab) }
                        .padding(vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    RadioButton(
                        selected = prefs.madhab == madhab,
                        onClick = { onMadhabSelected(madhab) }
                    )
                    Text(madhab.arabicName, style = MaterialTheme.typography.bodyLarge)
                }
            }

            Spacer(modifier = Modifier.height(12.dp))
            Text("قاعدة خطوط العرض العليا", style = MaterialTheme.typography.titleMedium)
            HighLatRule.entries.forEach { rule ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onHighLatSelected(rule) }
                        .padding(vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    RadioButton(
                        selected = prefs.highLatRule == rule,
                        onClick = { onHighLatSelected(rule) }
                    )
                    Text(rule.arabicName, style = MaterialTheme.typography.bodyLarge)
                }
            }

            Spacer(modifier = Modifier.height(12.dp))
            Text("تعديل الدقائق لكل صلاة", style = MaterialTheme.typography.titleMedium)
            PrayerType.entries.forEach { type ->
                val offset = prefs.offsets.forPrayer(type)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(type.arabicName, style = MaterialTheme.typography.bodyLarge)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = { onOffsetChanged(type, offset - 1) }) {
                            Icon(Icons.Rounded.Remove, contentDescription = "إنقاص دقيقة")
                        }
                        Text(
                            text = if (offset > 0) "+$offset د" else "$offset د",
                            style = MaterialTheme.typography.labelLarge
                        )
                        IconButton(onClick = { onOffsetChanged(type, offset + 1) }) {
                            Icon(Icons.Rounded.Add, contentDescription = "زيادة دقيقة")
                        }
                    }
                }
            }
        }
    }
}

private val REMINDER_TOPICS = listOf(
    "القرآن",
    "ورد القرآن",
    "أذكار الصباح",
    "أذكار المساء",
    "أذكار",
    "أحاديث"
)

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun ReminderEditorDialog(
    existing: CustomReminder?,
    onSave: (title: String, hour: Int, minute: Int, repeatDaily: Boolean) -> Unit,
    onDismiss: () -> Unit
) {
    var selectedTopic by remember { mutableStateOf(existing?.title ?: REMINDER_TOPICS.first()) }
    var repeatDaily by remember { mutableStateOf(existing?.repeatDaily ?: true) }
    val timePickerState = rememberTimePickerState(
        initialHour = existing?.hour ?: 6,
        initialMinute = existing?.minute ?: 0,
        is24Hour = false
    )

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (existing == null) "إضافة تنبيه جديد" else "تعديل التنبيه") },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    REMINDER_TOPICS.forEach { topic ->
                        FilterChip(
                            selected = selectedTopic == topic,
                            onClick = { selectedTopic = topic },
                            label = { Text(topic) }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(14.dp))
                TimePicker(state = timePickerState)
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("تكرار يومي", style = MaterialTheme.typography.bodyLarge)
                    Switch(checked = repeatDaily, onCheckedChange = { repeatDaily = it })
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    onSave(selectedTopic, timePickerState.hour, timePickerState.minute, repeatDaily)
                }
            ) {
                Text("حفظ")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("إلغاء") }
        }
    )
}
