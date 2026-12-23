package io.github.ahmedfrdk.awrad.feature.azkar

import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.RestartAlt
import androidx.compose.material.icons.rounded.Vibration
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.ahmedfrdk.awrad.domain.azkar.TasbeehPhraseInfo
import io.github.ahmedfrdk.awrad.ui.theme.AmiriFont

private val TARGET_PRESETS = listOf(33, 99, 100, 1000)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TasbeehScreen(
    state: AzkarUiState,
    onSelectPhrase: (Int) -> Unit,
    onIncrement: (TasbeehPhraseInfo, onCycleComplete: () -> Unit) -> Unit,
    onResetSession: (Int) -> Unit,
    onUpdateTarget: (Int, Int) -> Unit,
    onAddCustomPhrase: (String, Int) -> Unit,
    onDeleteCustomPhrase: (Int) -> Unit,
    onToggleHaptics: () -> Unit,
    onBack: () -> Unit
) {
    val haptic = LocalHapticFeedback.current
    var showAddDialog by remember { mutableStateOf(false) }
    val active = state.activeTasbeehPhrase

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("المسبحة الإلكترونية") },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "رجوع")
                    }
                },
                actions = {
                    IconButton(onClick = onToggleHaptics) {
                        Icon(
                            imageVector = Icons.Rounded.Vibration,
                            contentDescription = if (state.hapticsEnabled) "إيقاف الاهتزاز" else "تفعيل الاهتزاز",
                            tint = if (state.hapticsEnabled) {
                                MaterialTheme.colorScheme.primary
                            } else {
                                MaterialTheme.colorScheme.onSurfaceVariant
                            }
                        )
                    }
                    IconButton(onClick = { showAddDialog = true }) {
                        Icon(Icons.Rounded.Add, contentDescription = "إضافة عبارة")
                    }
                    if (active != null) {
                        IconButton(onClick = { onResetSession(active.id) }) {
                            Icon(Icons.Rounded.RestartAlt, contentDescription = "تصفير العداد")
                        }
                    }
                }
            )
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .padding(horizontal = 16.dp, vertical = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                state.tasbeehPhrases.forEach { phrase ->
                    FilterChip(
                        selected = phrase.id == active?.id,
                        onClick = { onSelectPhrase(phrase.id) },
                        label = { Text(phrase.text, maxLines = 1) },
                        trailingIcon = if (phrase.isCustom) {
                            {
                                Icon(
                                    Icons.Rounded.Delete,
                                    contentDescription = "حذف العبارة",
                                    modifier = Modifier
                                        .size(16.dp)
                                        .clickable { onDeleteCustomPhrase(phrase.id) }
                                )
                            }
                        } else null
                    )
                }
            }

            if (active != null) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(20.dp)
                ) {
                    Text(
                        text = active.text,
                        fontFamily = AmiriFont,
                        fontSize = 28.sp,
                        lineHeight = 46.sp,
                        textAlign = TextAlign.Center,
                        color = MaterialTheme.colorScheme.primary
                    )

                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .size(230.dp)
                            .clip(CircleShape)
                            .clickable {
                                if (state.hapticsEnabled) {
                                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                }
                                onIncrement(active) {
                                    if (state.hapticsEnabled) {
                                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                                    }
                                }
                            }
                            .semantics {
                                contentDescription = "اضغط للتسبيح. العدد الحالي ${active.currentCount} من ${active.targetCount}"
                            }
                    ) {
                        CircularProgressIndicator(
                            progress = { 1f },
                            modifier = Modifier.fillMaxSize(),
                            color = MaterialTheme.colorScheme.surfaceVariant,
                            strokeWidth = 10.dp
                        )
                        CircularProgressIndicator(
                            progress = { active.progressRatio },
                            modifier = Modifier.fillMaxSize(),
                            color = MaterialTheme.colorScheme.primary,
                            strokeWidth = 10.dp
                        )
                        Surface(
                            modifier = Modifier.size(188.dp),
                            shape = CircleShape,
                            color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.5f)
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.Center
                            ) {
                                Text(
                                    text = "${active.currentCount}",
                                    style = MaterialTheme.typography.displayLarge,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.primary
                                )
                                Text(
                                    text = "من ${active.targetCount}",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }

                    Text(
                        text = "إجمالي هذه العبارة: ${active.totalLifetimeCount} • الإجمالي الكلي: ${state.lifetimeTasbeehTotal}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }

                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.padding(bottom = 12.dp)
                ) {
                    Text("الهدف", style = MaterialTheme.typography.labelLarge)
                    Spacer(modifier = Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        TARGET_PRESETS.forEach { preset ->
                            FilterChip(
                                selected = active.targetCount == preset,
                                onClick = { onUpdateTarget(active.id, preset) },
                                label = { Text(preset.toString()) }
                            )
                        }
                    }
                }
            }
        }
    }

    if (showAddDialog) {
        AddTasbeehPhraseDialog(
            onSave = { text, target ->
                onAddCustomPhrase(text, target)
                showAddDialog = false
            },
            onDismiss = { showAddDialog = false }
        )
    }
}
