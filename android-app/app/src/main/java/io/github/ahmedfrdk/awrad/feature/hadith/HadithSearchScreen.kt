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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.ahmedfrdk.awrad.domain.hadith.HadithHelper
import io.github.ahmedfrdk.awrad.domain.hadith.HadithInfo
import io.github.ahmedfrdk.awrad.ui.theme.AmiriFont

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HadithSearchScreen(
    state: HadithUiState,
    onQueryChange: (String) -> Unit,
    onSelectBookFilter: (String?) -> Unit,
    onOpenResultChapter: (HadithInfo) -> Unit,
    onToggleFavorite: (HadithInfo) -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("البحث في الأحاديث") },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                            contentDescription = "رجوع"
                        )
                    }
                }
            )
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            OutlinedTextField(
                value = state.searchQuery,
                onValueChange = onQueryChange,
                placeholder = { Text("اكتب كلمة أو جملة من الحديث...") },
                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                trailingIcon = {
                    if (state.searchQuery.isNotEmpty()) {
                        IconButton(onClick = { onQueryChange("") }) {
                            Icon(Icons.Rounded.Close, contentDescription = "مسح")
                        }
                    }
                },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 8.dp)
            )

            if (state.downloadedBooks.size > 1) {
                LazyRow(
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 4.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    item {
                        FilterChip(
                            selected = state.searchBookFilter == null,
                            onClick = { onSelectBookFilter(null) },
                            label = { Text("الكل") }
                        )
                    }
                    items(state.downloadedBooks, key = { it.id }) { book ->
                        FilterChip(
                            selected = state.searchBookFilter == book.id,
                            onClick = { onSelectBookFilter(book.id) },
                            label = { Text(book.title) }
                        )
                    }
                }
            }

            when {
                state.downloadedBooks.isEmpty() -> {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text(
                            text = "قم بتحميل كتاب حديث أولاً للبحث فيه دون اتصال",
                            style = MaterialTheme.typography.bodyLarge,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(24.dp)
                        )
                    }
                }
                state.isSearching -> {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator()
                    }
                }
                HadithHelper.buildFtsQuery(state.searchQuery) == null -> {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text(
                            text = "أدخل حرفين على الأقل للبحث الفوري في الفهرس",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                state.searchResults.isEmpty() -> {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text(
                            text = "لا توجد نتائج مطابقة",
                            style = MaterialTheme.typography.bodyLarge,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                else -> {
                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            Text(
                                text = "تم العثور على ${state.searchResults.size} نتيجة (أول 80 نتيجة)",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        items(
                            state.searchResults,
                            key = { "${it.bookId}_${it.chapterNumber}_${it.hadithNumber}" }
                        ) { item ->
                            val isFav = state.favoriteKeys.contains(
                                HadithHelper.favoriteKey(item.bookId, item.hadithNumber)
                            )
                            Card(
                                onClick = { onOpenResultChapter(item) },
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(16.dp),
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                            ) {
                                Column(modifier = Modifier.padding(14.dp)) {
                                    Text(
                                        text = "${item.bookTitle} • رقم ${item.hadithNumber}",
                                        style = MaterialTheme.typography.labelLarge,
                                        fontWeight = FontWeight.Bold,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                    Text(
                                        text = item.chapterTitle,
                                        style = MaterialTheme.typography.labelMedium,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Spacer(modifier = Modifier.height(8.dp))
                                    Text(
                                        text = item.textArabic,
                                        fontFamily = AmiriFont,
                                        fontSize = 18.sp,
                                        lineHeight = 31.sp,
                                        maxLines = 5,
                                        overflow = TextOverflow.Ellipsis,
                                        color = MaterialTheme.colorScheme.onSurface
                                    )
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.End
                                    ) {
                                        IconButton(onClick = { onToggleFavorite(item) }) {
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
                                                    item.bookTitle,
                                                    item.chapterTitle,
                                                    item.hadithNumber,
                                                    item.textArabic
                                                )
                                            }
                                        ) {
                                            Icon(Icons.Rounded.ContentCopy, contentDescription = "نسخ")
                                        }
                                        IconButton(
                                            onClick = {
                                                shareHadith(
                                                    context,
                                                    item.bookTitle,
                                                    item.chapterTitle,
                                                    item.hadithNumber,
                                                    item.textArabic
                                                )
                                            }
                                        ) {
                                            Icon(Icons.Rounded.Share, contentDescription = "مشاركة")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
