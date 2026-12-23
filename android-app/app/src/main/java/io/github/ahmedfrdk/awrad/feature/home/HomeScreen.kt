package io.github.ahmedfrdk.awrad.feature.home

import android.content.Context
import android.content.Intent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AutoStories
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ChevronLeft
import androidx.compose.material.icons.rounded.LibraryBooks
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.Mosque
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.VolunteerActivism
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import io.github.ahmedfrdk.awrad.core.alarm.AlarmHealthReport
import io.github.ahmedfrdk.awrad.domain.home.AzkarPeriod
import io.github.ahmedfrdk.awrad.domain.home.DailyDhikr
import io.github.ahmedfrdk.awrad.domain.home.WirdProgress
import io.github.ahmedfrdk.awrad.ui.theme.AmiriFont

@Composable
fun HomeScreen(
    state: HomeUiState,
    onRefreshHealth: () -> Unit,
    onOpenPrayerTab: () -> Unit,
    onOpenQuranTab: () -> Unit,
    onOpenSurahKahf: () -> Unit = onOpenQuranTab,
    onContinueWird: () -> Unit = onOpenQuranTab,
    onOpenAzkarTab: () -> Unit,
    onOpenHadithTab: () -> Unit,
    onOpenAlarmHealth: () -> Unit,
    onLogWirdPage: () -> Unit,
    onToggleAzkarDone: (AzkarPeriod, Boolean) -> Unit
) {
    val context = LocalContext.current

    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) {
        onRefreshHealth()
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            GreetingHeader(
                greeting = state.greeting,
                hijriDate = state.hijriDateText,
                gregorianDate = state.gregorianDateText,
                locationLabel = state.locationLabel,
                onLocationClick = onOpenPrayerTab
            )
        }

        item {
            NextPrayerHeroCard(
                state = state,
                onClick = onOpenPrayerTab
            )
        }

        val health = state.healthReport
        if (health != null && !health.allHealthy) {
            item {
                AlarmHealthBanner(
                    report = health,
                    onClick = onOpenAlarmHealth
                )
            }
        }

        if (state.showFridayKahfCard) {
            item {
                FridayKahfCard(onOpenQuran = onOpenSurahKahf)
            }
        }

        item {
            SmartAzkarCard(
                period = state.azkarPeriod,
                isDone = state.isCurrentAzkarDone,
                onToggleDone = { onToggleAzkarDone(state.azkarPeriod, !state.isCurrentAzkarDone) },
                onOpenAzkar = onOpenAzkarTab
            )
        }

        item {
            DailyWirdCard(
                progress = state.wirdProgress,
                onLogPage = onLogWirdPage,
                onOpenQuran = onContinueWird
            )
        }

        item {
            DailyDhikrCard(
                dhikr = state.dailyDhikr,
                onShare = { shareText(context, "${state.dailyDhikr.text}\n\n— ${state.dailyDhikr.source}") }
            )
        }

        item {
            Text(
                text = "وصول سريع",
                style = MaterialTheme.typography.titleMedium,
                modifier = Modifier.padding(top = 4.dp)
            )
            Spacer(modifier = Modifier.height(8.dp))
            QuickActionsGrid(
                onOpenPrayer = onOpenPrayerTab,
                onOpenQuran = onOpenQuranTab,
                onOpenAzkar = onOpenAzkarTab,
                onOpenHadith = onOpenHadithTab
            )
        }

        item { Spacer(modifier = Modifier.height(8.dp)) }
    }
}

@Composable
private fun GreetingHeader(
    greeting: String,
    hijriDate: String,
    gregorianDate: String,
    locationLabel: String?,
    onLocationClick: () -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(
            text = greeting,
            style = MaterialTheme.typography.headlineMedium,
            color = MaterialTheme.colorScheme.primary
        )
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                if (hijriDate.isNotBlank()) {
                    Text(
                        text = hijriDate,
                        style = MaterialTheme.typography.titleMedium
                    )
                }
                if (gregorianDate.isNotBlank()) {
                    Text(
                        text = gregorianDate,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
            AssistChip(
                onClick = onLocationClick,
                leadingIcon = {
                    Icon(
                        imageVector = Icons.Rounded.LocationOn,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp)
                    )
                },
                label = {
                    Text(
                        text = locationLabel ?: "اختر المدينة",
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            )
        }
    }
}

@Composable
private fun NextPrayerHeroCard(
    state: HomeUiState,
    onClick: () -> Unit
) {
    val next = state.nextPrayer
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(22.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.primary,
            contentColor = MaterialTheme.colorScheme.onPrimary
        )
    ) {
        if (next == null) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Icon(Icons.Rounded.Mosque, contentDescription = null, modifier = Modifier.size(34.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text("حدّد مدينتك لعرض المواقيت", style = MaterialTheme.typography.titleMedium)
                    Text(
                        "اضغط هنا لاختيار موقعك وحساب أوقات الصلاة والأذان دون اتصال.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.88f)
                    )
                }
                Icon(Icons.Rounded.ChevronLeft, contentDescription = null)
            }
        } else {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .size(74.dp)
                        .semantics { contentDescription = "الوقت المنقضي حتى الصلاة القادمة" }
                ) {
                    CircularProgressIndicator(
                        progress = { 1f },
                        modifier = Modifier.fillMaxSize(),
                        color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.22f),
                        strokeWidth = 6.dp
                    )
                    CircularProgressIndicator(
                        progress = { state.prayerProgressRatio },
                        modifier = Modifier.fillMaxSize(),
                        color = MaterialTheme.colorScheme.secondaryContainer,
                        strokeWidth = 6.dp
                    )
                    Icon(
                        imageVector = Icons.Rounded.Mosque,
                        contentDescription = null,
                        modifier = Modifier.size(28.dp),
                        tint = MaterialTheme.colorScheme.onPrimary
                    )
                }

                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(
                        text = if (next.isTomorrow) "الصلاة القادمة (غداً)" else "الصلاة القادمة",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.85f)
                    )
                    Text(
                        text = "${next.type.arabicName} • ${state.nextPrayerTimeText}",
                        style = MaterialTheme.typography.headlineMedium,
                        fontWeight = FontWeight.Bold
                    )
                    if (state.countdownText.isNotBlank()) {
                        Text(
                            text = state.countdownText,
                            style = MaterialTheme.typography.bodyLarge,
                            color = MaterialTheme.colorScheme.secondaryContainer
                        )
                    }
                }
                Icon(Icons.Rounded.ChevronLeft, contentDescription = "عرض جميع المواقيت")
            }
        }
    }
}

@Composable
private fun AlarmHealthBanner(
    report: AlarmHealthReport,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.errorContainer,
        contentColor = MaterialTheme.colorScheme.onErrorContainer
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Icon(Icons.Rounded.NotificationsActive, contentDescription = null)
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "يحتاج الأذان إلى مراجعة (${report.issueCount})",
                    style = MaterialTheme.typography.titleMedium
                )
                Text(
                    text = "افتح فحص موثوقية الأذان لضمان عمله والشاشة مغلقة",
                    style = MaterialTheme.typography.bodyMedium
                )
            }
            Icon(Icons.Rounded.ChevronLeft, contentDescription = null)
        }
    }
}

@Composable
private fun FridayKahfCard(onOpenQuran: () -> Unit) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.secondaryContainer,
            contentColor = MaterialTheme.colorScheme.onSecondaryContainer
        )
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Icon(Icons.Rounded.WbSunny, contentDescription = null, modifier = Modifier.size(28.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text("جمعة مباركة — سورة الكهف", style = MaterialTheme.typography.titleMedium)
                Text(
                    "لا تنسَ قراءة سورة الكهف والإكثار من الصلاة على النبي ﷺ",
                    style = MaterialTheme.typography.bodyMedium
                )
            }
            TextButton(onClick = onOpenQuran) { Text("فتح") }
        }
    }
}

@Composable
private fun SmartAzkarCard(
    period: AzkarPeriod,
    isDone: Boolean,
    onToggleDone: () -> Unit,
    onOpenAzkar: () -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.25f))
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.primaryContainer,
                    contentColor = MaterialTheme.colorScheme.onPrimaryContainer
                ) {
                    Icon(
                        imageVector = if (isDone) Icons.Rounded.CheckCircle else Icons.Rounded.VolunteerActivism,
                        contentDescription = null,
                        modifier = Modifier.padding(10.dp)
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(period.arabicTitle, style = MaterialTheme.typography.titleMedium)
                    Text(
                        period.arabicSubtitle,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (period.trackableToday) {
                    if (isDone) {
                        OutlinedButton(
                            onClick = onToggleDone,
                            modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                        ) {
                            Icon(Icons.Rounded.CheckCircle, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("أُنجزت اليوم")
                        }
                    } else {
                        FilledTonalButton(
                            onClick = onToggleDone,
                            modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                        ) {
                            Text("تحديد كمُنجَزة")
                        }
                    }
                }
                Button(
                    onClick = onOpenAzkar,
                    modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                ) {
                    Text("قراءة الأذكار")
                }
            }
        }
    }
}

@Composable
private fun DailyWirdCard(
    progress: WirdProgress,
    onLogPage: () -> Unit,
    onOpenQuran: () -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.25f))
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(
                        Icons.Rounded.MenuBook,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary
                    )
                    Text("ورد القرآن اليومي", style = MaterialTheme.typography.titleMedium)
                }
                Text(
                    text = "ص ${progress.lastPage} من 604",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary
                )
            }

            LinearProgressIndicator(
                progress = { progress.progressRatio },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(8.dp)
                    .clip(RoundedCornerShape(4.dp)),
                color = MaterialTheme.colorScheme.primary,
                trackColor = MaterialTheme.colorScheme.surfaceVariant
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = if (progress.isGoalComplete) {
                        "أتممت ورد اليوم بحمد الله (${progress.pagesReadToday}/${progress.dailyGoalPages})"
                    } else {
                        "المتبقي اليوم: ${progress.remainingPages} صفحات (${progress.pagesReadToday}/${progress.dailyGoalPages})"
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.weight(1f)
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                FilledTonalButton(
                    onClick = onLogPage,
                    modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text("صفحة")
                }
                OutlinedButton(
                    onClick = onOpenQuran,
                    modifier = Modifier.weight(1f).heightIn(min = 48.dp)
                ) {
                    Text("فتح المصحف")
                }
            }
        }
    }
}

@Composable
private fun DailyDhikrCard(
    dhikr: DailyDhikr,
    onShare: () -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f))
    ) {
        Column(
            modifier = Modifier.padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "ذكر اليوم • ${dhikr.repeatNote}",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary
                )
                IconButton(onClick = onShare) {
                    Icon(Icons.Rounded.Share, contentDescription = "مشاركة الذكر")
                }
            }
            Text(
                text = dhikr.text,
                fontFamily = AmiriFont,
                fontSize = 21.sp,
                lineHeight = 36.sp,
                color = MaterialTheme.colorScheme.onSurface
            )
            if (dhikr.benefit.isNotBlank()) {
                Text(
                    text = dhikr.benefit,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Text(
                text = dhikr.source,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary
            )
        }
    }
}

@Composable
private fun QuickActionsGrid(
    onOpenPrayer: () -> Unit,
    onOpenQuran: () -> Unit,
    onOpenAzkar: () -> Unit,
    onOpenHadith: () -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            QuickActionTile(
                title = "المواقيت",
                icon = Icons.Rounded.Mosque,
                onClick = onOpenPrayer,
                modifier = Modifier.weight(1f)
            )
            QuickActionTile(
                title = "القرآن",
                icon = Icons.Rounded.AutoStories,
                onClick = onOpenQuran,
                modifier = Modifier.weight(1f)
            )
        }
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            QuickActionTile(
                title = "الأذكار",
                icon = Icons.Rounded.VolunteerActivism,
                onClick = onOpenAzkar,
                modifier = Modifier.weight(1f)
            )
            QuickActionTile(
                title = "الحديث",
                icon = Icons.Rounded.LibraryBooks,
                onClick = onOpenHadith,
                modifier = Modifier.weight(1f)
            )
        }
    }
}

@Composable
private fun QuickActionTile(
    title: String,
    icon: ImageVector,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier
            .heightIn(min = 64.dp)
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.25f))
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
            Text(title, style = MaterialTheme.typography.titleMedium)
        }
    }
}

private fun shareText(context: Context, text: String) {
    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_TEXT, text)
    }
    runCatching {
        context.startActivity(Intent.createChooser(intent, "مشاركة"))
    }
}
