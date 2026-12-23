package io.github.ahmedfrdk.awrad.feature.settings

import android.content.Context
import android.content.Intent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Calculate
import androidx.compose.material.icons.rounded.ChevronLeft
import androidx.compose.material.icons.rounded.Email
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material.icons.rounded.RestartAlt
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import io.github.ahmedfrdk.awrad.domain.prayer.ThemeMode
import io.github.ahmedfrdk.awrad.ui.theme.AmiriFont
import io.github.ahmedfrdk.awrad.ui.theme.UthmanicFont

private const val VERBATIM_BASMALA = "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ"

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    state: SettingsUiState,
    viewModel: SettingsViewModel,
    onOpenAlarmHealth: () -> Unit,
    onOpenCalculationSheet: () -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val snackbarHostState = remember { SnackbarHostState() }
    var showSources by remember { mutableStateOf(false) }
    var showContact by remember { mutableStateOf(false) }
    var showAbout by remember { mutableStateOf(false) }

    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) {
        viewModel.refreshHealth()
    }

    LaunchedEffect(state.message) {
        val msg = state.message ?: return@LaunchedEffect
        snackbarHostState.showSnackbar(msg)
        viewModel.clearMessage()
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("الإعدادات والمصادر") },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "رجوع")
                    }
                }
            )
        },
        snackbarHost = { SnackbarHost(snackbarHostState) }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item {
                SectionCard(title = "التنبيهات والأذان") {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("تفعيل التنبيهات والأذان", style = MaterialTheme.typography.titleMedium)
                            Text(
                                "إيقاف مؤقت يحفظ إعدادات كل صلاة",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Spacer(modifier = Modifier.width(12.dp))
                        Switch(
                            checked = state.prefs.notificationsEnabled,
                            onCheckedChange = viewModel::setNotificationsEnabled
                        )
                    }
                    HorizontalDivider()
                    val health = state.healthReport
                    val healthSubtitle = when {
                        health == null -> "افتح لفحص أذونات الأذان والبطارية"
                        health.allHealthy -> "جميع الإعدادات سليمة — يمكنك اختبار الأذان"
                        else -> "يوجد ${health.issueCount} إعداد يحتاج إلى مراجعة"
                    }
                    SettingsRow(
                        icon = Icons.Rounded.NotificationsActive,
                        title = "موثوقية الأذان واختباره",
                        subtitle = healthSubtitle,
                        tint = if (health?.allHealthy == false) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.primary,
                        onClick = onOpenAlarmHealth
                    )
                    HorizontalDivider()
                    SettingsRow(
                        icon = Icons.Rounded.Calculate,
                        title = "طريقة الحساب والمذهب",
                        subtitle = "${state.prefs.method.arabicName} • ${state.prefs.madhab.arabicName}",
                        onClick = onOpenCalculationSheet
                    )
                }
            }

            item {
                SectionCard(title = "المظهر والقراءة") {
                    Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp)) {
                        Text("السمة", style = MaterialTheme.typography.titleMedium)
                        ThemeMode.entries.forEach { mode ->
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .heightIn(min = 48.dp)
                                    .clickable { viewModel.setThemeMode(mode) }
                            ) {
                                RadioButton(
                                    selected = state.prefs.themeMode == mode,
                                    onClick = { viewModel.setThemeMode(mode) }
                                )
                                Text(mode.arabicName, style = MaterialTheme.typography.bodyLarge)
                            }
                        }
                        HorizontalDivider(modifier = Modifier.padding(vertical = 8.dp))
                        Text(
                            text = "حجم الخط (${(state.prefs.fontScale * 100).toInt()}%)",
                            style = MaterialTheme.typography.titleMedium
                        )
                        Slider(
                            value = state.prefs.fontScale,
                            onValueChange = viewModel::setFontScale,
                            valueRange = 0.85f..1.35f
                        )
                        FontPreviewBox(scale = state.prefs.fontScale)
                    }
                }
            }

            item {
                SectionCard(title = "الورد اليومي") {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("هدف الصفحات اليومي", style = MaterialTheme.typography.titleMedium)
                            Text(
                                "من صفحة واحدة حتى 40 صفحة يومياً",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            IconButton(onClick = { viewModel.adjustWirdGoal(-1) }) {
                                Icon(Icons.Rounded.Remove, contentDescription = "إنقاص الهدف")
                            }
                            Text(
                                text = "${state.prefs.wirdDailyGoalPages}",
                                style = MaterialTheme.typography.titleLarge,
                                modifier = Modifier.padding(horizontal = 8.dp)
                            )
                            IconButton(onClick = { viewModel.adjustWirdGoal(1) }) {
                                Icon(Icons.Rounded.Add, contentDescription = "زيادة الهدف")
                            }
                        }
                    }
                    HorizontalDivider()
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "تصفير صفحات اليوم",
                            style = MaterialTheme.typography.bodyLarge
                        )
                        TextButton(onClick = viewModel::resetWirdToday) {
                            Icon(Icons.Rounded.RestartAlt, contentDescription = null)
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("تصفير")
                        }
                    }
                }
            }

            item {
                SectionCard(title = "الدعم والمصادر") {
                    SettingsRow(
                        icon = Icons.Rounded.MenuBook,
                        title = "مصادر المحتوى والتراخيص",
                        subtitle = "تنزيل، التفسير الميسر، حصن المسلم، الكتب التسعة",
                        onClick = { showSources = true }
                    )
                    HorizontalDivider()
                    SettingsRow(
                        icon = Icons.Rounded.Share,
                        title = "مشاركة التطبيق",
                        subtitle = "أوراد — تطبيق إسلامي هادئ دون إعلانات",
                        onClick = { shareApp(context) }
                    )
                    HorizontalDivider()
                    SettingsRow(
                        icon = Icons.Rounded.Email,
                        title = "تواصل معنا",
                        subtitle = "إرسال ملاحظة أو اقتراح للمطور",
                        onClick = { showContact = true }
                    )
                    HorizontalDivider()
                    SettingsRow(
                        icon = Icons.Rounded.Info,
                        title = "عن تطبيق أوراد",
                        subtitle = "الإصدار والمعلومات الأساسية",
                        onClick = { showAbout = true }
                    )
                }
            }

            item { Spacer(modifier = Modifier.height(12.dp)) }
        }
    }

    if (showSources) {
        SourcesSheet(onDismiss = { showSources = false })
    }
    if (showContact) {
        ContactDialog(onDismiss = { showContact = false })
    }
    if (showAbout) {
        AboutDialog(onDismiss = { showAbout = false })
    }
}

@Composable
private fun SectionCard(
    title: String,
    content: @Composable () -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(
            text = title,
            style = MaterialTheme.typography.labelLarge,
            color = MaterialTheme.colorScheme.primary,
            modifier = Modifier.padding(horizontal = 4.dp)
        )
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.25f))
        ) {
            Column { content() }
        }
    }
}

@Composable
private fun SettingsRow(
    icon: ImageVector,
    title: String,
    subtitle: String,
    tint: androidx.compose.ui.graphics.Color = MaterialTheme.colorScheme.primary,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 64.dp)
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Icon(icon, contentDescription = null, tint = tint)
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            Text(
                subtitle,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Icon(
            Icons.Rounded.ChevronLeft,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}

@Composable
private fun FontPreviewBox(scale: Float) {
    val s = scale.coerceIn(0.85f, 1.35f)
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .padding(top = 8.dp),
        shape = RoundedCornerShape(14.dp),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f)
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(
                text = "معاينة الخطوط",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary
            )
            Text(
                text = VERBATIM_BASMALA,
                fontFamily = UthmanicFont,
                fontSize = (22 * s).sp,
                lineHeight = (36 * s).sp
            )
            Text(
                text = "نص عربي للأذكار والحديث بخط واضح ومريح للعين.",
                fontFamily = AmiriFont,
                fontSize = (17 * s).sp,
                lineHeight = (28 * s).sp
            )
            Text(
                text = "خط الواجهة والعناوين (Tajawal)",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

private fun shareApp(context: Context) {
    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(
            Intent.EXTRA_TEXT,
            "أوراد — تطبيق إسلامي هادئ للقرآن الكريم والأذكار ومواقيت الصلاة دون إعلانات.\nhttps://github.com/ahmedfrdk/Awrad"
        )
    }
    runCatching {
        context.startActivity(Intent.createChooser(intent, "مشاركة تطبيق أوراد"))
    }
}
