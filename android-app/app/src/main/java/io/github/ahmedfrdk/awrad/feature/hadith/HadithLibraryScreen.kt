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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoStories
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import io.github.ahmedfrdk.awrad.domain.hadith.HadithBookSpec
import io.github.ahmedfrdk.awrad.domain.hadith.HadithCatalog
import io.github.ahmedfrdk.awrad.domain.hadith.HadithDownloadedBookInfo
import io.github.ahmedfrdk.awrad.domain.hadith.HadithFavoriteInfo
import io.github.ahmedfrdk.awrad.domain.hadith.HadithHelper

@Composable
fun HadithLibraryScreen(
    state: HadithUiState,
    onPrefetchSizes: () -> Unit,
    onOpenSearch: () -> Unit,
    onOpenBook: (HadithDownloadedBookInfo) -> Unit,
    onDownloadBook: (HadithBookSpec) -> Unit,
    onCancelDownload: (String) -> Unit,
    onDeleteBook: (String) -> Unit,
    onRemoveFavorite: (String, Int) -> Unit,
    onUpdateFavoriteNote: (String, Int, String) -> Unit
) {
    val context = LocalContext.current
    var tabIndex by remember { mutableIntStateOf(0) }
    var deleteCandidate by remember { mutableStateOf<HadithDownloadedBookInfo?>(null) }
    var noteTarget by remember { mutableStateOf<HadithFavoriteInfo?>(null) }
    val downloadedIds = remember(state.downloadedBooks) {
        state.downloadedBooks.mapTo(HashSet()) { it.id }
    }

    LaunchedEffect(tabIndex) {
        if (tabIndex == 1) onPrefetchSizes()
    }

    Column(modifier = Modifier.fillMaxSize()) {
        Surface(
            onClick = onOpenSearch,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 10.dp),
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f)
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    imageVector = Icons.Rounded.Search,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary
                )
                Spacer(modifier = Modifier.width(10.dp))
                Text(
                    text = if (state.downloadedBooks.isEmpty()) {
                        "ابحث في الأحاديث بعد تحميل أي كتاب"
                    } else {
                        "بحث سريع في الكتب المحمّلة (${state.downloadedBooks.size})"
                    },
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }

        PrimaryTabRow(selectedTabIndex = tabIndex) {
            Tab(
                selected = tabIndex == 0,
                onClick = { tabIndex = 0 },
                text = { Text("كتبي (${state.downloadedBooks.size})") }
            )
            Tab(
                selected = tabIndex == 1,
                onClick = { tabIndex = 1 },
                text = { Text("المكتبة (${HadithCatalog.books.size})") }
            )
            Tab(
                selected = tabIndex == 2,
                onClick = { tabIndex = 2 },
                text = { Text("المفضلة (${state.favorites.size})") }
            )
        }

        when (tabIndex) {
            0 -> DownloadedBooksTab(
                books = state.downloadedBooks,
                totalBytes = state.totalDownloadedBytes,
                onOpenBook = onOpenBook,
                onRequestDelete = { deleteCandidate = it },
                onBrowseCatalog = { tabIndex = 1 }
            )
            1 -> CatalogBooksTab(
                downloadedIds = downloadedIds,
                downloads = state.downloads,
                remoteSizes = state.remoteSizes,
                onDownload = onDownloadBook,
                onCancel = onCancelDownload
            )
            2 -> FavoritesTab(
                favorites = state.favorites,
                onEditNote = { noteTarget = it },
                onRemove = onRemoveFavorite,
                onCopy = { copyHadith(context, it.bookTitle, it.chapterTitle, it.hadithNumber, it.textArabic) },
                onShare = { shareHadith(context, it.bookTitle, it.chapterTitle, it.hadithNumber, it.textArabic) }
            )
        }
    }

    deleteCandidate?.let { book ->
        AlertDialog(
            onDismissRequest = { deleteCandidate = null },
            title = { Text("حذف ${book.title}") },
            text = {
                Text("سيتم حذف فهرس الكتاب (${HadithHelper.formatFileSize(book.sizeBytes)}) لتوفير المساحة. ستبقى أحاديثك المفضلة وملاحظاتك محفوظة.")
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        onDeleteBook(book.id)
                        deleteCandidate = null
                    }
                ) {
                    Text("حذف", color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = {
                TextButton(onClick = { deleteCandidate = null }) {
                    Text("إلغاء")
                }
            }
        )
    }

    noteTarget?.let { fav ->
        var noteText by remember(fav.bookId, fav.hadithNumber) { mutableStateOf(fav.note) }
        AlertDialog(
            onDismissRequest = { noteTarget = null },
            title = { Text("ملاحظة شخصية") },
            text = {
                OutlinedTextField(
                    value = noteText,
                    onValueChange = { noteText = it },
                    label = { Text("فائدة أو تعليق") },
                    modifier = Modifier.fillMaxWidth(),
                    minLines = 3,
                    maxLines = 5
                )
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        onUpdateFavoriteNote(fav.bookId, fav.hadithNumber, noteText)
                        noteTarget = null
                    }
                ) { Text("حفظ") }
            },
            dismissButton = {
                TextButton(onClick = { noteTarget = null }) { Text("إلغاء") }
            }
        )
    }
}

@Composable
private fun DownloadedBooksTab(
    books: List<HadithDownloadedBookInfo>,
    totalBytes: Long,
    onOpenBook: (HadithDownloadedBookInfo) -> Unit,
    onRequestDelete: (HadithDownloadedBookInfo) -> Unit,
    onBrowseCatalog: () -> Unit
) {
    if (books.isEmpty()) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(28.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(
                imageVector = Icons.Rounded.AutoStories,
                contentDescription = null,
                modifier = Modifier.size(64.dp),
                tint = MaterialTheme.colorScheme.primary.copy(alpha = 0.45f)
            )
            Spacer(modifier = Modifier.height(14.dp))
            Text(
                text = "لا توجد كتب محمّلة بعد",
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.onBackground
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "حمّل الكتب التي تحتاجها فقط لتبقى مساحة التطبيق صغيرة، مع فهرسة سريعة للعمل دون اتصال.",
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(modifier = Modifier.height(18.dp))
            Button(onClick = onBrowseCatalog) {
                Icon(Icons.Rounded.Download, contentDescription = null)
                Spacer(modifier = Modifier.width(8.dp))
                Text("استعراض كتب الحديث")
            }
        }
        return
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text(
                text = "المساحة المستخدمة للكتب: ${HadithHelper.formatFileSize(totalBytes)}",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        items(books, key = { it.id }) { book ->
            Card(
                onClick = { onOpenBook(book) },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = book.title,
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = book.author,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "${HadithHelper.formatChapterCountLabel(book.chapterCount)} • ${HadithHelper.formatHadithCountLabel(book.hadithCount)} • ${HadithHelper.formatFileSize(book.sizeBytes)}",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    IconButton(onClick = { onRequestDelete(book) }) {
                        Icon(
                            imageVector = Icons.Rounded.DeleteOutline,
                            contentDescription = "حذف ${book.title}",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }
    }
}
