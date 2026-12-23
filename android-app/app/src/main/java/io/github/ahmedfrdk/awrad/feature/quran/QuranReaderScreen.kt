package io.github.ahmedfrdk.awrad.feature.quran

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.BookmarkBorder
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.LinkInteractionListener
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.withLink
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.ahmedfrdk.awrad.domain.quran.AyahInfo
import io.github.ahmedfrdk.awrad.domain.quran.HighlightColor
import io.github.ahmedfrdk.awrad.domain.quran.PageSegment
import io.github.ahmedfrdk.awrad.domain.quran.QuranHighlight
import io.github.ahmedfrdk.awrad.domain.quran.QuranPaperMode
import io.github.ahmedfrdk.awrad.domain.quran.QuranTextHelper
import io.github.ahmedfrdk.awrad.feature.quran.components.AyahTafsirSheet
import io.github.ahmedfrdk.awrad.feature.quran.components.HighlightEditorDialog
import io.github.ahmedfrdk.awrad.feature.quran.components.QuranPaperColors
import io.github.ahmedfrdk.awrad.feature.quran.components.ReaderDisplaySheet
import io.github.ahmedfrdk.awrad.feature.quran.components.highlightTint
import io.github.ahmedfrdk.awrad.feature.quran.components.paletteForPaperMode
import io.github.ahmedfrdk.awrad.ui.theme.UthmanicFont
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.launch

private const val VERBATIM_BASMALA_UTHMANI = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ"

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun QuranReaderScreen(
    initialPage: Int,
    state: QuranUiState,
    viewModel: QuranViewModel,
    onPlaySurah: (surahId: Int, surahName: String) -> Unit,
    onPlayAyah: (surahId: Int, ayahNumber: Int, surahName: String, repeatCount: Int) -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }
    val pagerState = rememberPagerState(
        initialPage = (initialPage.coerceIn(1, 604)) - 1,
        pageCount = { 604 }
    )
    var showChrome by remember { mutableStateOf(true) }
    var showDisplaySheet by remember { mutableStateOf(false) }
    var showHighlightDialog by remember { mutableStateOf(false) }

    val currentPageNum = pagerState.currentPage + 1
    val isNight = state.paperMode == QuranPaperMode.NIGHT
    val palette = remember(state.paperMode) { paletteForPaperMode(state.paperMode) }
    val isBookmarked = remember(state.bookmarks, currentPageNum) {
        state.bookmarks.any { it.pageNumber == currentPageNum }
    }
    val currentSurah = remember(state.surahs, currentPageNum) {
        state.surahs.lastOrNull { it.startPage <= currentPageNum }
    }
    val pageHighlights = remember(state.highlights, currentPageNum) {
        state.highlights.filter { it.pageNumber == currentPageNum }
            .associateBy { it.surahNumber to it.ayahNumber }
    }

    LaunchedEffect(pagerState) {
        snapshotFlow { pagerState.settledPage }
            .distinctUntilChanged()
            .collect { idx -> viewModel.onPageSettled(idx + 1) }
    }

    LaunchedEffect(state.message) {
        val msg = state.message ?: return@LaunchedEffect
        snackbarHostState.showSnackbar(msg)
        viewModel.clearMessage()
    }

    Scaffold(
        containerColor = palette.background,
        snackbarHost = { SnackbarHost(snackbarHostState) },
        topBar = {
            AnimatedVisibility(visible = showChrome, enter = fadeIn(), exit = fadeOut()) {
                TopAppBar(
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = palette.surface,
                        titleContentColor = palette.text,
                        navigationIconContentColor = palette.text,
                        actionIconContentColor = palette.accent
                    ),
                    title = {
                        Column {
                            Text(
                                text = currentSurah?.name ?: "القرآن الكريم",
                                style = MaterialTheme.typography.titleMedium
                            )
                            Text(
                                text = "صفحة $currentPageNum من 604",
                                style = MaterialTheme.typography.labelMedium,
                                color = palette.muted
                            )
                        }
                    },
                    navigationIcon = {
                        IconButton(onClick = onBack) {
                            Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "رجوع")
                        }
                    },
                    actions = {
                        if (currentSurah != null) {
                            IconButton(
                                onClick = { onPlaySurah(currentSurah.id, currentSurah.name) }
                            ) {
                                Icon(Icons.Rounded.PlayArrow, contentDescription = "الاستماع للسورة")
                            }
                        }
                        IconButton(
                            onClick = {
                                viewModel.toggleBookmark(
                                    pageNumber = currentPageNum,
                                    label = currentSurah?.name ?: "صفحة $currentPageNum",
                                    surahNumber = currentSurah?.id ?: 1,
                                    ayahNumber = 1
                                )
                            }
                        ) {
                            Icon(
                                imageVector = if (isBookmarked) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
                                contentDescription = if (isBookmarked) "إزالة العلامة" else "حفظ علامة الصفحة"
                            )
                        }
                        IconButton(onClick = { showDisplaySheet = true }) {
                            Icon(Icons.Rounded.Palette, contentDescription = "إعدادات القراءة")
                        }
                    }
                )
            }
        },
        bottomBar = {
            AnimatedVisibility(visible = showChrome, enter = fadeIn(), exit = fadeOut()) {
                Surface(color = palette.surface, tonalElevation = 2.dp) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 8.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Text(
                                text = "ص $currentPageNum",
                                style = MaterialTheme.typography.labelLarge,
                                color = palette.accent
                            )
                            Slider(
                                value = currentPageNum.toFloat(),
                                onValueChange = { value ->
                                    val target = value.toInt().coerceIn(1, 604) - 1
                                    scope.launch { pagerState.scrollToPage(target) }
                                },
                                valueRange = 1f..604f,
                                modifier = Modifier.weight(1f)
                            )
                            FilledTonalButton(onClick = viewModel::logPageForWird) {
                                Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(4.dp))
                                Text("للورد")
                            }
                        }
                    }
                }
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(palette.background)
                .padding(innerPadding)
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null
                ) { showChrome = !showChrome }
        ) {
            HorizontalPager(
                state = pagerState,
                modifier = Modifier.fillMaxSize()
            ) { index ->
                val pageNumber = index + 1
                var segments by remember(pageNumber) { mutableStateOf<List<PageSegment>?>(null) }

                LaunchedEffect(pageNumber) {
                    segments = viewModel.loadPageSegments(pageNumber)
                }

                val loaded = segments
                if (loaded == null) {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator(color = palette.accent)
                    }
                } else {
                    QuranPageView(
                        pageNumber = pageNumber,
                        segments = loaded,
                        highlights = if (pageNumber == currentPageNum) pageHighlights else emptyMap(),
                        fontSizeSp = state.quranFontSizeSp,
                        palette = palette,
                        isNight = isNight,
                        onAyahClick = { ayah, surahName -> viewModel.openAyahSheet(ayah, surahName) }
                    )
                }
            }
        }
    }

    val sheet = state.selectedAyah
    if (sheet != null) {
        AyahTafsirSheet(
            sheet = sheet,
            onPlayAyah = { repeat ->
                onPlayAyah(sheet.ayah.surahNumber, sheet.ayah.ayahNumber, sheet.surahName, repeat)
            },
            onEditHighlight = { showHighlightDialog = true },
            onCopy = {
                copyText(context, "${sheet.ayah.textUthmani}\n— ${sheet.surahName} (${sheet.ayah.ayahNumber})")
            },
            onShare = {
                shareText(context, "${sheet.ayah.textUthmani}\n— ${sheet.surahName} (${sheet.ayah.ayahNumber})")
            },
            onDismiss = viewModel::dismissAyahSheet
        )
    }

    if (showHighlightDialog && sheet != null) {
        HighlightEditorDialog(
            initialColor = sheet.existingHighlight?.color ?: HighlightColor.GOLD,
            initialNote = sheet.existingHighlight?.note.orEmpty(),
            canDelete = sheet.existingHighlight != null,
            onSave = { color, note ->
                viewModel.saveHighlight(sheet.ayah, color, note)
                showHighlightDialog = false
            },
            onDelete = {
                sheet.existingHighlight?.let { viewModel.deleteHighlight(it.id) }
                showHighlightDialog = false
            },
            onDismiss = { showHighlightDialog = false }
        )
    }

    if (showDisplaySheet) {
        ReaderDisplaySheet(
            paperMode = state.paperMode,
            fontSizeSp = state.quranFontSizeSp,
            onPaperModeChange = viewModel::setPaperMode,
            onFontSizeChange = viewModel::setQuranFontSizeSp,
            onDismiss = { showDisplaySheet = false }
        )
    }
}

@Composable
private fun QuranPageView(
    pageNumber: Int,
    segments: List<PageSegment>,
    highlights: Map<Pair<Int, Int>, QuranHighlight>,
    fontSizeSp: Float,
    palette: QuranPaperColors,
    isNight: Boolean,
    onAyahClick: (AyahInfo, String) -> Unit
) {
    val juzNumber = segments.firstOrNull()?.ayahs?.firstOrNull()?.juzNumber ?: 1
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = "الجزء ${QuranTextHelper.toArabicDigits(juzNumber)}",
                style = MaterialTheme.typography.labelMedium,
                color = palette.muted
            )
            Text(
                text = segments.firstOrNull()?.surah?.name.orEmpty(),
                style = MaterialTheme.typography.labelMedium,
                color = palette.muted
            )
        }

        segments.forEach { segment ->
            if (segment.showSurahHeader) {
                Surface(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    color = palette.surface,
                    border = BorderStroke(1.dp, palette.accent.copy(alpha = 0.45f))
                ) {
                    Text(
                        text = segment.surah.name,
                        fontFamily = UthmanicFont,
                        fontSize = 23.sp,
                        color = palette.accent,
                        textAlign = TextAlign.Center,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 8.dp)
                    )
                }
            }

            if (segment.showBasmalaHeader) {
                Text(
                    text = VERBATIM_BASMALA_UTHMANI,
                    fontFamily = UthmanicFont,
                    fontSize = (fontSizeSp * 0.92f).sp,
                    color = palette.text,
                    textAlign = TextAlign.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 4.dp)
                )
            }

            val annotated = buildAnnotatedString {
                segment.ayahs.forEachIndexed { idx, ayah ->
                    val hl = highlights[ayah.surahNumber to ayah.ayahNumber]
                    val bg = hl?.let { highlightTint(it.color, isNight) } ?: androidx.compose.ui.graphics.Color.Transparent
                    val link = LinkAnnotation.Clickable(
                        tag = "ayah_${ayah.surahNumber}_${ayah.ayahNumber}",
                        styles = TextLinkStyles(
                            style = SpanStyle(
                                color = palette.text,
                                background = bg
                            )
                        ),
                        linkInteractionListener = LinkInteractionListener {
                            onAyahClick(ayah, segment.surah.name)
                        }
                    )
                    withLink(link) {
                        append(QuranTextHelper.extractDisplayBody(ayah))
                        append(" ")
                        append(QuranTextHelper.ayahMarker(ayah.ayahNumber))
                    }
                    if (idx < segment.ayahs.lastIndex) {
                        append(" ")
                    }
                }
            }

            Text(
                text = annotated,
                style = TextStyle(
                    fontFamily = UthmanicFont,
                    fontSize = fontSizeSp.sp,
                    lineHeight = (fontSizeSp * 1.9f).sp,
                    textAlign = TextAlign.Justify,
                    textDirection = TextDirection.Rtl,
                    color = palette.text
                ),
                modifier = Modifier.fillMaxWidth()
            )
        }

        Spacer(modifier = Modifier.height(6.dp))
        Text(
            text = "— ${QuranTextHelper.toArabicDigits(pageNumber)} —",
            style = MaterialTheme.typography.labelLarge,
            color = palette.muted,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth()
        )
        Spacer(modifier = Modifier.height(10.dp))
    }
}

private fun copyText(context: Context, text: String) {
    val cb = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    cb.setPrimaryClip(ClipData.newPlainText("ayah", text))
}

private fun shareText(context: Context, text: String) {
    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_TEXT, text)
    }
    runCatching { context.startActivity(Intent.createChooser(intent, "مشاركة الآية")) }
}
