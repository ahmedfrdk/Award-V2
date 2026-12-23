package io.github.ahmedfrdk.awrad.feature.hadith

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.ahmedfrdk.awrad.domain.hadith.HadithChapterInfo
import io.github.ahmedfrdk.awrad.domain.hadith.HadithDownloadedBookInfo
import io.github.ahmedfrdk.awrad.domain.hadith.HadithHelper
import io.github.ahmedfrdk.awrad.domain.hadith.HadithInfo
import io.github.ahmedfrdk.awrad.ui.theme.AmiriFont

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HadithListScreen(
    book: HadithDownloadedBookInfo,
    chapter: HadithChapterInfo,
    chapters: List<HadithChapterInfo>,
    hadiths: List<HadithInfo>,
    favoriteKeys: Set<String>,
    readingFontSizeSp: Float,
    isLoading: Boolean,
    onAdjustFontSize: (Float) -> Unit,
    onToggleFavorite: (HadithInfo) -> Unit,
    onNavigateDelta: (Int) -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val chapterIndex = remember(chapters, chapter.chapterNumber) {
        chapters.indexOfFirst { it.chapterNumber == chapter.chapterNumber }
    }
    val hasPrev = chapterIndex > 0
    val hasNext = chapterIndex in 0 until (chapters.size - 1)

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(
                            text = chapter.title,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            style = MaterialTheme.typography.titleMedium
                        )
                        Text(
                            text = book.title,
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                            contentDescription = "رجوع"
                        )
                    }
                },
                actions = {
                    IconButton(onClick = { onAdjustFontSize(-2f) }) {
                        Text("أ-", style = MaterialTheme.typography.labelLarge)
                    }
                    IconButton(onClick = { onAdjustFontSize(2f) }) {
                        Text("أ+", style = MaterialTheme.typography.labelLarge)
                    }
                }
            )
        }
    ) { innerPadding ->
        if (isLoading) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding),
                contentAlignment = Alignment.Center
            ) {
                CircularProgressIndicator()
            }
            return@Scaffold
        }

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = "${HadithHelper.formatHadithCountLabel(hadiths.size)} • ${book.gradingNote}",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }

            items(hadiths, key = { "${it.bookId}_${it.chapterNumber}_${it.hadithNumber}" }) { hadith ->
                val isFav = favoriteKeys.contains(
                    HadithHelper.favoriteKey(hadith.bookId, hadith.hadithNumber)
                )
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(18.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Surface(
                                shape = RoundedCornerShape(8.dp),
                                color = MaterialTheme.colorScheme.primaryContainer
                            ) {
                                Text(
                                    text = "حديث رقم ${hadith.hadithNumber}",
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.onPrimaryContainer,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                )
                            }
                            Row {
                                IconButton(
                                    onClick = { onToggleFavorite(hadith) }
                                ) {
                                    Icon(
                                        imageVector = if (isFav) {
                                            Icons.Rounded.Favorite
                                        } else {
                                            Icons.Rounded.FavoriteBorder
                                        },
                                        contentDescription = if (isFav) "إزالة من المفضلة" else "إضافة للمفضلة",
                                        tint = if (isFav) {
                                            MaterialTheme.colorScheme.error
                                        } else {
                                            MaterialTheme.colorScheme.onSurfaceVariant
                                        }
                                    )
                                }
                                IconButton(
                                    onClick = {
                                        copyHadith(
                                            context,
                                            hadith.bookTitle,
                                            hadith.chapterTitle,
                                            hadith.hadithNumber,
                                            hadith.textArabic
                                        )
                                    }
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.ContentCopy,
                                        contentDescription = "نسخ الحديث",
                                        tint = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                                IconButton(
                                    onClick = {
                                        shareHadith(
                                            context,
                                            hadith.bookTitle,
                                            hadith.chapterTitle,
                                            hadith.hadithNumber,
                                            hadith.textArabic
                                        )
                                    }
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.Share,
                                        contentDescription = "مشاركة الحديث",
                                        tint = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                            }
                        }
                        Spacer(modifier = Modifier.height(10.dp))
                        Text(
                            text = hadith.textArabic,
                            fontFamily = AmiriFont,
                            fontSize = readingFontSizeSp.sp,
                            lineHeight = (readingFontSizeSp * 1.85f).sp,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                    }
                }
            }

            item {
                Spacer(modifier = Modifier.height(4.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    OutlinedButton(
                        onClick = { onNavigateDelta(-1) },
                        enabled = hasPrev,
                        modifier = Modifier.weight(1f),
                        contentPadding = ButtonDefaults.ContentPadding
                    ) {
                        Text("الباب السابق")
                    }
                    OutlinedButton(
                        onClick = { onNavigateDelta(1) },
                        enabled = hasNext,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("الباب التالي")
                    }
                }
                Spacer(modifier = Modifier.height(16.dp))
            }
        }
    }
}
