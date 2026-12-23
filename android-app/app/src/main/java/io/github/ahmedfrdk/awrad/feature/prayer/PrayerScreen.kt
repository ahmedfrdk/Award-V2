package io.github.ahmedfrdk.awrad.feature.prayer

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Explore
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.NotificationsOff
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import io.github.ahmedfrdk.awrad.domain.prayer.CustomReminder
import io.github.ahmedfrdk.awrad.domain.prayer.HijriDateFormatter
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerAlertMode
import io.github.ahmedfrdk.awrad.domain.prayer.PrayerType
import io.github.ahmedfrdk.awrad.feature.prayer.components.CityPickerSheet
import io.github.ahmedfrdk.awrad.feature.prayer.components.HijriOffsetDialog
import io.github.ahmedfrdk.awrad.feature.prayer.components.PrayerCalculationSheet
import io.github.ahmedfrdk.awrad.feature.prayer.components.PrayerModeDialog
import io.github.ahmedfrdk.awrad.feature.prayer.components.ReminderEditorDialog
import java.time.ZoneId

@Composable
fun PrayerScreen(
    state: PrayerUiState,
    viewModel: PrayerViewModel,
    onOpenAlarmHealth: () -> Unit,
    onOpenQibla: () -> Unit = {},
    onRequestLocationPermission: () -> Unit,
    modifier: Modifier = Modifier
) {
    var showCityPicker by remember { mutableStateOf(false) }
    var showMethodSheet by remember { mutableStateOf(false) }
    var showHijriDialog by remember { mutableStateOf(false) }
    var editingModeFor by remember { mutableStateOf<PrayerType?>(null) }
    var showReminderDialog by remember { mutableStateOf(false) }
    var editingReminder by remember { mutableStateOf<CustomReminder?>(null) }

    val zoneId = remember { ZoneId.systemDefault() }

    Scaffold(
        modifier = modifier.fillMaxSize(),
        containerColor = MaterialTheme.colorScheme.background,
        floatingActionButton = {
            FloatingActionButton(
                onClick = {
                    editingReminder = null
                    showReminderDialog = true
                },
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary,
                modifier = Modifier.semantics { contentDescription = "إضافة تنبيه جديد" }
            ) {
                Icon(Icons.Rounded.Add, contentDescription = null)
            }
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 96.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // 1. Hero Next Prayer Card
            item {
                NextPrayerHeroCard(
                    state = state,
                    onPickLocation = { showCityPicker = true },
                    onOpenQibla = onOpenQibla,
                    onOpenCalculation = { showMethodSheet = true },
                    onAdjustHijri = { showHijriDialog = true }
                )
            }

            // 2. Non-destructive Master Switch Paused Notice
            if (!state.prefs.notificationsEnabled) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(
                            containerColor = MaterialTheme.colorScheme.secondaryContainer
                        ),
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                Icons.Rounded.NotificationsOff,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onSecondaryContainer
                            )
                            Spacer(modifier = Modifier.width(12.dp))
                            Text(
                                text = "التنبيهات موقوفة مؤقتاً — إعداداتك الفردية لكل صلاة محفوظة.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSecondaryContainer,
                                modifier = Modifier.weight(1f)
                            )
                            TextButton(onClick = { viewModel.setNotificationsEnabled(true) }) {
                                Text("تفعيل")
                            }
                        }
                    }
                }
            }

            // 3. Alarm Health Banner
            item {
                val report = state.healthReport
                val healthy = report?.allHealthy == true
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = if (healthy) {
                        MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.6f)
                    } else {
                        MaterialTheme.colorScheme.errorContainer.copy(alpha = 0.65f)
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onOpenAlarmHealth() }
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = if (healthy) Icons.Rounded.CheckCircle else Icons.Rounded.WarningAmber,
                            contentDescription = null,
                            tint = if (healthy) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error
                        )
                        Spacer(modifier = Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (healthy) {
                                    "موثوقية الأذان ممتازة"
                                } else {
                                    "تنبيه: ${report?.issueCount ?: 0} إعدادات تحتاج مراجعة لضمان عمل الأذان"
                                },
                                style = MaterialTheme.typography.labelLarge
                            )
                            Text(
                                text = "اضغط لفحص الصلاحيات واختبار الأذان",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }

            // 4. Daily Prayer Timetable
            state.todaySchedule?.let { schedule ->
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "مواقيت اليوم",
                            style = MaterialTheme.typography.titleMedium
                        )
                        Text(
                            text = "مجدولة لـ 14 يوماً",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                items(schedule.entries, key = { it.type.key }) { entry ->
                    val isNext = state.nextPrayer?.type == entry.type && !state.nextPrayer.isTomorrow
                    val mode = state.prefs.prayerModes[entry.type] ?: PrayerAlertMode.OFF
                    val formattedTime = HijriDateFormatter.formatTime12Arabic(entry.instant, zoneId)

                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = if (isNext) {
                            MaterialTheme.colorScheme.primaryContainer
                        } else {
                            MaterialTheme.colorScheme.surface
                        },
                        tonalElevation = if (isNext) 2.dp else 1.dp,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { editingModeFor = entry.type }
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 16.dp, vertical = 14.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = entry.type.arabicName,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = if (isNext) {
                                        MaterialTheme.colorScheme.onPrimaryContainer
                                    } else {
                                        MaterialTheme.colorScheme.onSurface
                                    }
                                )
                                Text(
                                    text = mode.arabicLabel,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }

                            Text(
                                text = formattedTime,
                                style = MaterialTheme.typography.titleMedium,
                                color = if (isNext) {
                                    MaterialTheme.colorScheme.primary
                                } else {
                                    MaterialTheme.colorScheme.onSurface
                                }
                            )
                            Spacer(modifier = Modifier.width(12.dp))
                            Icon(
                                imageVector = when (mode) {
                                    PrayerAlertMode.FULL_ADHAN -> Icons.Rounded.VolumeUp
                                    PrayerAlertMode.SILENT_NOTIFICATION -> Icons.Rounded.NotificationsActive
                                    PrayerAlertMode.OFF -> Icons.Rounded.NotificationsOff
                                },
                                contentDescription = "تغيير تنبيه ${entry.type.arabicName}",
                                tint = when (mode) {
                                    PrayerAlertMode.FULL_ADHAN -> MaterialTheme.colorScheme.primary
                                    PrayerAlertMode.SILENT_NOTIFICATION -> MaterialTheme.colorScheme.secondary
                                    PrayerAlertMode.OFF -> MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f)
                                },
                                modifier = Modifier.size(24.dp)
                            )
                        }
                    }
                }
            }

            // 5. Custom Reminders
            item {
                Spacer(modifier = Modifier.height(6.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "تنبيهاتي المخصصة",
                        style = MaterialTheme.typography.titleMedium
                    )
                    Text(
                        text = "${state.reminders.size} تنبيه",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

            if (state.reminders.isEmpty()) {
                item {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = MaterialTheme.colorScheme.surface,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = "لا توجد تنبيهات مخصصة بعد. اضغط (+) لإضافة تذكير للأوراد أو الأذكار.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(18.dp)
                        )
                    }
                }
            } else {
                items(state.reminders, key = { it.id }) { reminder ->
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = MaterialTheme.colorScheme.surface,
                        tonalElevation = 1.dp,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                editingReminder = reminder
                                showReminderDialog = true
                            }
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(reminder.title, style = MaterialTheme.typography.titleMedium)
                                val timeStr = HijriDateFormatter.formatTime12Arabic(reminder.hour, reminder.minute)
                                val suffix = if (reminder.repeatDaily) "يومياً" else "مرة واحدة"
                                Text(
                                    text = "$timeStr • $suffix",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            IconButton(onClick = { viewModel.deleteReminder(reminder.id) }) {
                                Icon(
                                    Icons.Rounded.DeleteOutline,
                                    contentDescription = "حذف ${reminder.title}",
                                    tint = MaterialTheme.colorScheme.error
                                )
                            }
                            Switch(
                                checked = reminder.isEnabled,
                                onCheckedChange = { viewModel.toggleReminder(reminder.id, it) }
                            )
                        }
                    }
                }
            }
        }
    }

    if (showCityPicker) {
        CityPickerSheet(
            cities = state.cityResults,
            onSearch = viewModel::searchCities,
            onSelectCity = {
                viewModel.selectCity(it)
                showCityPicker = false
            },
            onUseGps = {
                showCityPicker = false
                onRequestLocationPermission()
            },
            onDismiss = { showCityPicker = false }
        )
    }

    if (showMethodSheet) {
        PrayerCalculationSheet(
            prefs = state.prefs,
            onMethodSelected = viewModel::setMethod,
            onMadhabSelected = viewModel::setMadhab,
            onHighLatSelected = viewModel::setHighLatRule,
            onOffsetChanged = viewModel::setPrayerOffset,
            onDismiss = { showMethodSheet = false }
        )
    }

    if (showHijriDialog) {
        HijriOffsetDialog(
            offsetDays = state.prefs.hijriOffsetDays,
            previewHijri = state.hijriDateText,
            onAdjust = viewModel::adjustHijriOffset,
            onDismiss = { showHijriDialog = false }
        )
    }

    editingModeFor?.let { prayer ->
        PrayerModeDialog(
            prayer = prayer,
            currentMode = state.prefs.prayerModes[prayer] ?: PrayerAlertMode.OFF,
            onSelected = { mode ->
                viewModel.setPrayerMode(prayer, mode)
                editingModeFor = null
            },
            onDismiss = { editingModeFor = null }
        )
    }

    if (showReminderDialog) {
        ReminderEditorDialog(
            existing = editingReminder,
            onSave = { title, hour, minute, repeatDaily ->
                viewModel.saveReminder(editingReminder?.id, title, hour, minute, repeatDaily)
                showReminderDialog = false
                editingReminder = null
            },
            onDismiss = {
                showReminderDialog = false
                editingReminder = null
            }
        )
    }
}

@Composable
private fun NextPrayerHeroCard(
    state: PrayerUiState,
    onPickLocation: () -> Unit,
    onOpenQibla: () -> Unit,
    onOpenCalculation: () -> Unit,
    onAdjustHijri: () -> Unit
) {
    Card(
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.primary,
            contentColor = MaterialTheme.colorScheme.onPrimary
        ),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(20.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = state.hijriDateText,
                        style = MaterialTheme.typography.titleMedium
                    )
                    Text(
                        text = state.gregorianDateText,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.8f)
                    )
                }
                Row {
                    IconButton(onClick = onOpenQibla) {
                        Icon(
                            Icons.Rounded.Explore,
                            contentDescription = "اتجاه القبلة",
                            tint = MaterialTheme.colorScheme.onPrimary
                        )
                    }
                    IconButton(onClick = onAdjustHijri) {
                        Icon(
                            Icons.Rounded.CalendarMonth,
                            contentDescription = "تعديل التاريخ الهجري",
                            tint = MaterialTheme.colorScheme.onPrimary
                        )
                    }
                    IconButton(onClick = onOpenCalculation) {
                        Icon(
                            Icons.Rounded.Tune,
                            contentDescription = "طريقة الحساب والمذهب",
                            tint = MaterialTheme.colorScheme.onPrimary
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(14.dp))

            if (state.prefs.location == null) {
                Text(
                    text = "حدد مدينتك لحساب مواقيت الصلاة بدقة دون إنترنت",
                    style = MaterialTheme.typography.bodyLarge
                )
                Spacer(modifier = Modifier.height(14.dp))
                OutlinedButton(
                    onClick = onPickLocation,
                    colors = androidx.compose.material3.ButtonDefaults.outlinedButtonColors(
                        contentColor = MaterialTheme.colorScheme.onPrimary
                    )
                ) {
                    Icon(Icons.Rounded.LocationOn, contentDescription = null)
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("تحديد الموقع")
                }
            } else {
                val next = state.nextPrayer
                if (next != null) {
                    Text(
                        text = if (next.isTomorrow) "الصلاة القادمة (غداً)" else "الصلاة القادمة",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.8f)
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Bottom
                    ) {
                        Text(
                            text = next.type.arabicName,
                            style = MaterialTheme.typography.displayLarge
                        )
                        Text(
                            text = state.countdownText,
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.secondaryContainer
                        )
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))

                Row(
                    modifier = Modifier
                        .clickable { onPickLocation() }
                        .padding(vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        Icons.Rounded.LocationOn,
                        contentDescription = null,
                        modifier = Modifier.size(16.dp),
                        tint = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.85f)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = state.prefs.location.displayName,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.9f)
                    )
                }
            }
        }
    }
}
