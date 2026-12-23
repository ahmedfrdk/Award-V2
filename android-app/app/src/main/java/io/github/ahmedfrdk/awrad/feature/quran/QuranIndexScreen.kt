package io.github.ahmedfrdk.awrad.feature.quran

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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.ChevronLeft
import androidx.compose.material.icons.rounded.Clear
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SecondaryTabRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.ahmedfrdk.awrad.core.data.quran.QuranSeedState
import io.github.ahmedfrdk.awrad.domain.audio.ReciterInfo
import io.github.ahmedfrdk.awrad.domain.quran.JuzInfo
import io.github.ahmedfrdk.awrad.domain.quran.QuranBookmark
import io.github.ahmedfrdk.awrad.domain.quran.QuranHighlight
import io.github.ahmedfrdk.awrad.domain.quran.QuranSearchResult
import io.github.ahmedfrdk.awrad.domain.quran.SurahInfo
import io.github.ahmedfrdk.awrad.feature.audio.AudioUiState
import io.github.ahmedfrdk.awrad.feature.audio.OfflineAudioSection
import io.github.ahmedfrdk.awrad.feature.quran.components.highlightTint
import io.github.ahmedfrdk.awrad.ui.theme.AmiriFont
import io.github.ahmedfrdk.awrad.ui.theme.UthmanicFont

@Composable
fun QuranIndexScreen(
    state: QuranUiState,
    audioState: AudioUiState,
    onSearchQueryChange: (String) -> Unit,
    onOpenPage: (Int) -> Unit,
    onDeleteHighlight: (Int) -> Unit,
    onRetrySeed: () -> Unit,
    onSelectReciter: (ReciterInfo) -> Unit,
    onPlaySurah: (SurahInfo) -> Unit,
    onPlayDownloadedPlaylist: (ReciterInfo) -> Unit,
    onDownloadSurah: (ReciterInfo, Int) -> Unit,
    onCancelDownload: (String, Int) -> Unit,
    onDeleteDownload: (String, Int) -> Unit
) {
    when (val seed = state.seedState) {
        is QuranSeedState.Idle, is QuranSeedState.Seeding -> {
            val msg = (seed as? QuranSeedState.Seeding)?.message
                ?: "جارٍ تجهيز المصحف والتفسير للعمل دون اتصال..."
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(28.dp),
                contentAlignment = Alignment.Center
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    CircularProgressIndicator()
                    Text(msg, style = MaterialTheme.typography.titleMedium)
                    Text(
                        "تتم التهيئة لمرة واحدة فقط، وبعدها يعمل المصحف والتفسير والبحث فوراً دون إنترنت.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
            return
        }
        is QuranSeedState.Error -> {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(28.dp),
                contentAlignment = Alignment.Center
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Text(
                        "تعذر تجهيز المصحف",
                        style = MaterialTheme.typography.titleLarge,
                        color = MaterialTheme.colorScheme.error
                    )
                    Text(
                        seed.message,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Button(onClick = onRetrySeed) { Text("إعادة المحاولة") }
                }
            }
            return
        }
        QuranSeedState.Ready -> Unit
    }

    var selectedTab by remember { mutableIntStateOf(0) }
    val hasSearch = state.searchQuery.trim().isNotEmpty()

    Column(modifier = Modifier.fillMaxSize()) {
        OutlinedTextField(
            value = state.searchQuery,
            onValueChange = onSearchQueryChange,
            placeholder = { Text("ابحث عن سورة أو آية (دون إنترنت)") },
            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
            trailingIcon = {
                if (hasSearch) {
                    IconButton(onClick = { onSearchQueryChange("") }) {
                        Icon(Icons.Rounded.Clear, contentDescription = "مسح البحث")
                    }
                }
            },
            singleLine = true,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 10.dp)
        )

        if (hasSearch) {
            SearchResultsList(
                surahs = state.filteredSurahs,
                verses = state.verseResults,
                isSearchingVerses = state.isSearchingVerses,
                onOpenPage = onOpenPage
            )
            return
        }

        ContinueReadingCard(
            lastPage = state.lastReadPage,
            surahName = state.surahs.lastOrNull { it.startPage <= state.lastReadPage }?.name.orEmpty(),
            onClick = { onOpenPage(state.lastReadPage) }
        )

        SecondaryTabRow(
            selectedTabIndex = selectedTab,
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)
        ) {
            listOf("السور", "الأجزاء", "المحفوظات", "الصوت").forEachIndexed { idx, label ->
                Tab(
                    selected = selectedTab == idx,
                    onClick = { selectedTab = idx },
                    text = { Text(label) }
                )
            }
        }

        when (selectedTab) {
            0 -> SurahList(surahs = state.surahs, onOpenPage = onOpenPage)
            1 -> JuzList(juzList = state.juzList, onOpenPage = onOpenPage)
            2 -> SavedList(
                bookmarks = state.bookmarks,
                highlights = state.highlights,
                surahs = state.surahs,
                onOpenPage = onOpenPage,
                onDeleteHighlight = onDeleteHighlight
            )
            else -> OfflineAudioSection(
                audioState = audioState,
                onSelectReciter = onSelectReciter,
                onPlaySurah = onPlaySurah,
                onPlayDownloadedPlaylist = onPlayDownloadedPlaylist,
                onDownloadSurah = onDownloadSurah,
                onCancelDownload = onCancelDownload,
                onDeleteDownload = onDeleteDownload
            )
        }
    }
}

@Composable
private fun ContinueReadingCard(
    lastPage: Int,
    surahName: String,
    onClick: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 4.dp)
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.primaryContainer,
            contentColor = MaterialTheme.colorScheme.onPrimaryContainer
        )
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Icon(Icons.Rounded.MenuBook, contentDescription = null, modifier = Modifier.size(28.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text("متابعة القراءة", style = MaterialTheme.typography.titleMedium)
                Text(
                    text = if (surahName.isNotBlank()) "$surahName • صفحة $lastPage من 604" else "صفحة $lastPage من 604",
                    style = MaterialTheme.typography.bodyMedium
                )
            }
            Icon(Icons.Rounded.ChevronLeft, contentDescription = null)
        }
    }
}

@Composable
private fun SurahList(
    surahs: List<SurahInfo>,
    onOpenPage: (Int) -> Unit
) {
    LazyColumn(
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        items(surahs, key = { it.id }) { surah ->
            SurahRow(surah = surah, onClick = { onOpenPage(surah.startPage) })
        }
    }
}

@Composable
private fun SurahRow(surah: SurahInfo, onClick: () -> Unit) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 66.dp)
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.2f))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Surface(
                shape = RoundedCornerShape(10.dp),
                color = MaterialTheme.colorScheme.primaryContainer,
                modifier = Modifier.size(40.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Text(
                        text = surah.id.toString(),
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.onPrimaryContainer
                    )
                }
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = surah.name,
                    fontFamily = AmiriFont,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = "${surah.revelationArabic} • ${surah.ayahCount} آية • ص ${surah.startPage}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Text(
                text = surah.englishName,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

@Composable
private fun JuzList(
    juzList: List<JuzInfo>,
    onOpenPage: (Int) -> Unit
) {
    LazyColumn(
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        items(juzList, key = { it.juzNumber }) { juz ->
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 60.dp)
                    .clickable { onOpenPage(juz.startPage) },
                shape = RoundedCornerShape(16.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.2f))
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column {
                        Text("الجزء ${juz.juzNumber}", style = MaterialTheme.typography.titleMedium)
                        Text(
                            "يبدأ من ${juz.startSurahName}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Text(
                        "صفحة ${juz.startPage}",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }
    }
}

@Composable
private fun SavedList(
    bookmarks: List<QuranBookmark>,
    highlights: List<QuranHighlight>,
    surahs: List<SurahInfo>,
    onOpenPage: (Int) -> Unit,
    onDeleteHighlight: (Int) -> Unit
) {
    val surahMap = remember(surahs) { surahs.associateBy { it.id } }

    if (bookmarks.isEmpty() && highlights.isEmpty()) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(28.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(
                "لا توجد علامات أو تظليلات بعد.\nاضغط على أي آية أثناء القراءة لتفسيرها أو تظليلها أو حفظ علامة الصفحة.",
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        return
    }

    LazyColumn(
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        if (bookmarks.isNotEmpty()) {
            item {
                Text(
                    "علامات الصفحات",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary
                )
            }
            items(bookmarks, key = { "bm_${it.pageNumber}" }) { bm ->
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onOpenPage(bm.pageNumber) },
                    shape = RoundedCornerShape(14.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.2f))
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Icon(Icons.Rounded.Bookmark, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                        Column(modifier = Modifier.weight(1f)) {
                            Text(bm.label, style = MaterialTheme.typography.titleMedium)
                            Text("صفحة ${bm.pageNumber}", style = MaterialTheme.typography.bodyMedium)
                        }
                        Icon(Icons.Rounded.ChevronLeft, contentDescription = null)
                    }
                }
            }
        }

        if (highlights.isNotEmpty()) {
            item {
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    "الآيات المظللة والملاحظات",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary
                )
            }
            items(highlights, key = { "hl_${it.id}" }) { hl ->
                val surahName = surahMap[hl.surahNumber]?.name ?: "سورة ${hl.surahNumber}"
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onOpenPage(hl.pageNumber) },
                    shape = RoundedCornerShape(14.dp),
                    color = highlightTint(hl.color, isNight = false).copy(alpha = 0.35f)
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                "$surahName • آية ${hl.ayahNumber} (ص ${hl.pageNumber})",
                                style = MaterialTheme.typography.titleMedium
                            )
                            if (hl.note.isNotBlank()) {
                                Text(hl.note, style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                        IconButton(onClick = { onDeleteHighlight(hl.id) }) {
                            Icon(Icons.Rounded.Delete, contentDescription = "حذف التظليل")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SearchResultsList(
    surahs: List<SurahInfo>,
    verses: List<QuranSearchResult>,
    isSearchingVerses: Boolean,
    onOpenPage: (Int) -> Unit
) {
    LazyColumn(
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        if (surahs.isNotEmpty()) {
            item {
                Text(
                    "السور (${surahs.size})",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary
                )
            }
            items(surahs.take(8), key = { "s_${it.id}" }) { surah ->
                SurahRow(surah = surah, onClick = { onOpenPage(surah.startPage) })
            }
        }

        item {
            Spacer(modifier = Modifier.height(6.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    "الآيات (${verses.size})",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary
                )
                if (isSearchingVerses) {
                    Spacer(modifier = Modifier.width(10.dp))
                    CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp)
                }
            }
        }

        if (!isSearchingVerses && verses.isEmpty() && surahs.isEmpty()) {
            item {
                Text(
                    "لا توجد نتائج مطابقة. جرّب كلمة أقصر أو جزءاً من الآية.",
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(vertical = 20.dp)
                )
            }
        }

        items(verses, key = { "v_${it.ayah.globalNumber}" }) { result ->
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onOpenPage(result.ayah.pageNumber) },
                shape = RoundedCornerShape(14.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.2f))
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = result.ayah.textUthmani,
                        fontFamily = UthmanicFont,
                        fontSize = 20.sp,
                        lineHeight = 34.sp,
                        maxLines = 3,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = "${result.surahName} • آية ${result.ayah.ayahNumber} • صفحة ${result.ayah.pageNumber}",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }
    }
}
