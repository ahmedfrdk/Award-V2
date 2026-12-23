package io.github.ahmedfrdk.awrad.feature.audio

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Cancel
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.LibraryMusic
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.ahmedfrdk.awrad.domain.audio.AudioUrlBuilder
import io.github.ahmedfrdk.awrad.domain.audio.ReciterInfo
import io.github.ahmedfrdk.awrad.domain.quran.SurahInfo
import io.github.ahmedfrdk.awrad.ui.theme.AmiriFont

@Composable
fun OfflineAudioSection(
    audioState: AudioUiState,
    onSelectReciter: (ReciterInfo) -> Unit,
    onPlaySurah: (SurahInfo) -> Unit,
    onPlayDownloadedPlaylist: (ReciterInfo) -> Unit,
    onDownloadSurah: (ReciterInfo, Int) -> Unit,
    onCancelDownload: (String, Int) -> Unit,
    onDeleteDownload: (String, Int) -> Unit
) {
    val activeReciter = audioState.playback.reciter
    val downloadedForReciter = audioState.downloads.downloadedSurahsFor(activeReciter.id)

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Text(
                text = "اختر القارئ",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.primary
            )
            Spacer(modifier = Modifier.height(6.dp))
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                audioState.reciters.forEach { reciter ->
                    FilterChip(
                        selected = reciter.id == activeReciter.id,
                        onClick = { onSelectReciter(reciter) },
                        label = { Text(reciter.arabicName) }
                    )
                }
            }
        }

        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.primaryContainer,
                    contentColor = MaterialTheme.colorScheme.onPrimaryContainer
                )
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Icon(Icons.Rounded.LibraryMusic, contentDescription = null)
                    Column(modifier = Modifier.weight(1f)) {
                        Text("التلاوات المحفوظة", style = MaterialTheme.typography.titleMedium)
                        Text(
                            text = "${downloadedForReciter.size} سورة لهذا القارئ • إجمالي المساحة: ${
                                AudioUrlBuilder.formatMegabytes(audioState.downloads.totalBytes)
                            }",
                            style = MaterialTheme.typography.bodyMedium
                        )
                    }
                    if (downloadedForReciter.isNotEmpty()) {
                        FilledTonalButton(onClick = { onPlayDownloadedPlaylist(activeReciter) }) {
                            Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("تشغيل")
                        }
                    }
                }
            }
        }

        if (audioState.downloads.lastError != null) {
            item {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.errorContainer,
                    contentColor = MaterialTheme.colorScheme.onErrorContainer,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = audioState.downloads.lastError,
                        style = MaterialTheme.typography.bodyMedium,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }
        }

        items(audioState.surahs, key = { "audio_${it.id}" }) { surah ->
            val isDownloaded = audioState.downloads.isDownloaded(activeReciter.id, surah.id)
            val progress = audioState.downloads.progressFor(activeReciter.id, surah.id)
            val isNowPlaying = !audioState.playback.isAyahMode &&
                audioState.playback.surahNumber == surah.id &&
                audioState.playback.reciter.id == activeReciter.id

            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 64.dp)
                    .clickable { onPlaySurah(surah) },
                shape = RoundedCornerShape(16.dp),
                color = if (isNowPlaying) {
                    MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f)
                } else {
                    MaterialTheme.colorScheme.surface
                },
                border = BorderStroke(
                    width = 1.dp,
                    color = if (isNowPlaying) {
                        MaterialTheme.colorScheme.primary
                    } else {
                        MaterialTheme.colorScheme.outline.copy(alpha = 0.2f)
                    }
                )
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    IconButton(onClick = { onPlaySurah(surah) }) {
                        Icon(
                            imageVector = Icons.Rounded.PlayArrow,
                            contentDescription = "تشغيل ${surah.name}",
                            tint = MaterialTheme.colorScheme.primary
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = surah.name,
                            fontFamily = AmiriFont,
                            fontSize = 19.sp,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = if (isDownloaded) "محفوظة دون اتصال • ${surah.ayahCount} آية" else "${surah.ayahCount} آية",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    when {
                        progress != null -> {
                            CircularProgressIndicator(
                                progress = { progress },
                                modifier = Modifier.size(24.dp),
                                strokeWidth = 2.5.dp
                            )
                            IconButton(onClick = { onCancelDownload(activeReciter.id, surah.id) }) {
                                Icon(Icons.Rounded.Cancel, contentDescription = "إلغاء التحميل")
                            }
                        }
                        isDownloaded -> {
                            Icon(
                                Icons.Rounded.CheckCircle,
                                contentDescription = "محفوظة",
                                tint = MaterialTheme.colorScheme.primary
                            )
                            IconButton(onClick = { onDeleteDownload(activeReciter.id, surah.id) }) {
                                Icon(Icons.Rounded.Delete, contentDescription = "حذف التحميل")
                            }
                        }
                        else -> {
                            IconButton(onClick = { onDownloadSurah(activeReciter, surah.id) }) {
                                Icon(Icons.Rounded.Download, contentDescription = "تحميل ${surah.name}")
                            }
                        }
                    }
                }
            }
        }
    }
}
