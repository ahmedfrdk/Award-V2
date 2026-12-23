package io.github.ahmedfrdk.awrad.feature.hadith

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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import io.github.ahmedfrdk.awrad.domain.hadith.HadithBookSpec
import io.github.ahmedfrdk.awrad.domain.hadith.HadithCatalog
import io.github.ahmedfrdk.awrad.domain.hadith.HadithDownloadPhase
import io.github.ahmedfrdk.awrad.domain.hadith.HadithDownloadState
import io.github.ahmedfrdk.awrad.domain.hadith.HadithHelper

@Composable
internal fun CatalogBooksTab(
    downloadedIds: Set<String>,
    downloads: Map<String, HadithDownloadState>,
    remoteSizes: Map<String, Long>,
    onDownload: (HadithBookSpec) -> Unit,
    onCancel: (String) -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.5f),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = "تنويه الأمانة العلمية: تُنقل النصوص العربية من مصدرها دون اختلاق درجات تصحيح أو تضعيف فردية غير موثقة في ملفات المصدر.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSecondaryContainer,
                    modifier = Modifier.padding(12.dp)
                )
            }
        }

        items(HadithCatalog.books, key = { it.id }) { spec ->
            val isDownloaded = downloadedIds.contains(spec.id)
            val dl = downloads[spec.id]
            val sizeLabel = remoteSizes[spec.id]?.let(HadithHelper::formatFileSize)
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = spec.title,
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            Text(
                                text = spec.author,
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = buildString {
                                    append(spec.group.label)
                                    if (!isDownloaded && sizeLabel != null) {
                                        append(" • ")
                                        append(sizeLabel)
                                    } else if (isDownloaded) {
                                        append(" • محمّل للعمل دون اتصال")
                                    }
                                },
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                        when {
                            isDownloaded -> {
                                Icon(
                                    imageVector = Icons.Rounded.CheckCircle,
                                    contentDescription = "محمّل",
                                    tint = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(28.dp)
                                )
                            }
                            dl != null -> {
                                IconButton(onClick = { onCancel(spec.id) }) {
                                    Icon(
                                        imageVector = Icons.Rounded.Close,
                                        contentDescription = "إلغاء تحميل ${spec.title}",
                                        tint = MaterialTheme.colorScheme.error
                                    )
                                }
                            }
                            else -> {
                                FilledTonalIconButton(onClick = { onDownload(spec) }) {
                                    Icon(
                                        imageVector = Icons.Rounded.Download,
                                        contentDescription = "تحميل ${spec.title}"
                                    )
                                }
                            }
                        }
                    }

                    if (dl != null) {
                        Spacer(modifier = Modifier.height(10.dp))
                        val statusText = when (dl.phase) {
                            HadithDownloadPhase.DOWNLOADING -> {
                                if (dl.progress >= 0f) {
                                    "جارٍ التحميل ${(dl.progress * 100).toInt()}% (${HadithHelper.formatFileSize(dl.bytesRead)})"
                                } else {
                                    "جارٍ التحميل (${HadithHelper.formatFileSize(dl.bytesRead)})..."
                                }
                            }
                            HadithDownloadPhase.INDEXING -> {
                                if (dl.indexedCount > 0) {
                                    "جارٍ الفهرسة للبحث السريع (${dl.indexedCount} حديث)..."
                                } else {
                                    "جارٍ التحضير والفهرسة في قاعدة البيانات..."
                                }
                            }
                        }
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            if (dl.phase == HadithDownloadPhase.INDEXING || dl.progress < 0f) {
                                CircularProgressIndicator(
                                    modifier = Modifier.size(16.dp),
                                    strokeWidth = 2.dp
                                )
                            }
                            Text(
                                text = statusText,
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Spacer(modifier = Modifier.height(6.dp))
                        if (dl.phase == HadithDownloadPhase.DOWNLOADING && dl.progress >= 0f) {
                            LinearProgressIndicator(
                                progress = { dl.progress },
                                modifier = Modifier.fillMaxWidth()
                            )
                        } else {
                            LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                        }
                    }
                }
            }
        }
    }
}
