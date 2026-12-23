package io.github.ahmedfrdk.awrad.ui

import android.Manifest
import android.os.Build
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoStories
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.LibraryBooks
import androidx.compose.material.icons.rounded.Mosque
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.VolunteerActivism
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.ahmedfrdk.awrad.feature.audio.AudioPlayerSheet
import io.github.ahmedfrdk.awrad.feature.audio.AudioViewModel
import io.github.ahmedfrdk.awrad.feature.audio.MiniAudioPlayerBar
import io.github.ahmedfrdk.awrad.feature.azkar.AzkarDetailScreen
import io.github.ahmedfrdk.awrad.feature.azkar.AzkarHomeScreen
import io.github.ahmedfrdk.awrad.feature.azkar.AzkarViewModel
import io.github.ahmedfrdk.awrad.feature.azkar.TasbeehScreen
import io.github.ahmedfrdk.awrad.feature.hadith.HadithChaptersScreen
import io.github.ahmedfrdk.awrad.feature.hadith.HadithLibraryScreen
import io.github.ahmedfrdk.awrad.feature.hadith.HadithListScreen
import io.github.ahmedfrdk.awrad.feature.hadith.HadithSearchScreen
import io.github.ahmedfrdk.awrad.feature.hadith.HadithViewModel
import io.github.ahmedfrdk.awrad.feature.home.HomeScreen
import io.github.ahmedfrdk.awrad.feature.home.HomeViewModel
import io.github.ahmedfrdk.awrad.feature.prayer.AlarmHealthScreen
import io.github.ahmedfrdk.awrad.feature.prayer.PrayerScreen
import io.github.ahmedfrdk.awrad.feature.prayer.PrayerViewModel
import io.github.ahmedfrdk.awrad.feature.prayer.components.PrayerCalculationSheet
import io.github.ahmedfrdk.awrad.feature.qibla.QiblaScreen
import io.github.ahmedfrdk.awrad.feature.quran.QuranIndexScreen
import io.github.ahmedfrdk.awrad.feature.quran.QuranReaderScreen
import io.github.ahmedfrdk.awrad.feature.quran.QuranViewModel
import io.github.ahmedfrdk.awrad.feature.settings.SettingsScreen
import io.github.ahmedfrdk.awrad.feature.settings.SettingsViewModel

private enum class RootTab(val label: String, val icon: ImageVector) {
    HOME("الرئيسية", Icons.Rounded.Home),
    PRAYER("الصلاة", Icons.Rounded.Mosque),
    QURAN("القرآن", Icons.Rounded.AutoStories),
    AZKAR("الأذكار", Icons.Rounded.VolunteerActivism),
    HADITH("المكتبة", Icons.Rounded.LibraryBooks)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AwradApp(
    prayerViewModel: PrayerViewModel = hiltViewModel(),
    homeViewModel: HomeViewModel = hiltViewModel(),
    settingsViewModel: SettingsViewModel = hiltViewModel(),
    quranViewModel: QuranViewModel = hiltViewModel(),
    audioViewModel: AudioViewModel = hiltViewModel(),
    azkarViewModel: AzkarViewModel = hiltViewModel(),
    hadithViewModel: HadithViewModel = hiltViewModel()
) {
    val prayerState by prayerViewModel.uiState.collectAsStateWithLifecycle()
    val homeState by homeViewModel.uiState.collectAsStateWithLifecycle()
    val settingsState by settingsViewModel.uiState.collectAsStateWithLifecycle()
    val quranState by quranViewModel.uiState.collectAsStateWithLifecycle()
    val audioState by audioViewModel.uiState.collectAsStateWithLifecycle()
    val azkarState by azkarViewModel.uiState.collectAsStateWithLifecycle()
    val hadithState by hadithViewModel.uiState.collectAsStateWithLifecycle()

    var currentTab by remember { mutableStateOf(RootTab.HOME) }
    var showAlarmHealth by remember { mutableStateOf(false) }
    var showQibla by remember { mutableStateOf(false) }
    var showSettings by remember { mutableStateOf(false) }
    var showCalculationSheet by remember { mutableStateOf(false) }
    var showFullPlayer by remember { mutableStateOf(false) }
    val snackbarHostState = remember { SnackbarHostState() }

    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) {
        prayerViewModel.refreshHealth()
        homeViewModel.refreshHealth()
        settingsViewModel.refreshHealth()
    }

    val locationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        if (grants.values.any { it }) {
            prayerViewModel.useLastKnownLocation()
        }
    }

    LaunchedEffect(prayerState.message) {
        val msg = prayerState.message ?: return@LaunchedEffect
        snackbarHostState.showSnackbar(msg)
        prayerViewModel.clearMessage()
    }

    LaunchedEffect(hadithState.message) {
        val msg = hadithState.message ?: return@LaunchedEffect
        snackbarHostState.showSnackbar(msg)
        hadithViewModel.clearMessage()
    }

    if (showQibla) {
        BackHandler { showQibla = false }
        QiblaScreen(
            location = prayerState.prefs.location,
            onPickLocation = {
                showQibla = false
                currentTab = RootTab.PRAYER
            },
            onBack = { showQibla = false }
        )
        return
    }

    if (showAlarmHealth && prayerState.healthReport != null) {
        BackHandler { showAlarmHealth = false }
        AlarmHealthScreen(
            report = prayerState.healthReport!!,
            onRefresh = {
                prayerViewModel.refreshHealth()
                homeViewModel.refreshHealth()
                settingsViewModel.refreshHealth()
            },
            onRequestNotificationPermission = {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                }
            },
            onScheduleTestAdhan = prayerViewModel::scheduleTestAdhan,
            onBack = { showAlarmHealth = false }
        )
        return
    }

    if (showSettings) {
        BackHandler { showSettings = false }
        SettingsScreen(
            state = settingsState,
            viewModel = settingsViewModel,
            onOpenAlarmHealth = { showAlarmHealth = true },
            onOpenCalculationSheet = { showCalculationSheet = true },
            onBack = { showSettings = false }
        )
        if (showCalculationSheet) {
            PrayerCalculationSheet(
                prefs = prayerState.prefs,
                onMethodSelected = prayerViewModel::setMethod,
                onMadhabSelected = prayerViewModel::setMadhab,
                onHighLatSelected = prayerViewModel::setHighLatRule,
                onOffsetChanged = prayerViewModel::setPrayerOffset,
                onDismiss = { showCalculationSheet = false }
            )
        }
        return
    }

    val activeQuranPage = quranState.activeReaderPage
    if (activeQuranPage != null) {
        BackHandler { quranViewModel.closeReader() }
        QuranReaderScreen(
            initialPage = activeQuranPage,
            state = quranState,
            viewModel = quranViewModel,
            onPlaySurah = { surahId, surahName ->
                val surah = quranState.surahs.firstOrNull { it.id == surahId }
                if (surah != null) {
                    audioViewModel.playSurah(surah)
                    showFullPlayer = true
                }
            },
            onPlayAyah = { surahId, ayahNumber, surahName, repeatCount ->
                audioViewModel.playAyah(surahId, ayahNumber, surahName, repeatCount)
                showFullPlayer = true
            },
            onBack = quranViewModel::closeReader
        )
        if (showFullPlayer) {
            AudioPlayerSheet(
                playback = audioState.playback,
                downloads = audioState.downloads,
                onTogglePlayPause = audioViewModel::togglePlayPause,
                onSeekTo = audioViewModel::seekTo,
                onNext = audioViewModel::playNext,
                onPrevious = audioViewModel::playPrevious,
                onSelectReciter = audioViewModel::selectReciter,
                onCycleRepeat = audioViewModel::cycleRepeatMode,
                onSpeedSelected = audioViewModel::setPlaybackSpeed,
                onSleepTimerSelected = audioViewModel::setSleepTimerMinutes,
                onDownloadCurrent = {
                    val sId = audioState.playback.surahNumber ?: return@AudioPlayerSheet
                    audioViewModel.downloadSurah(audioState.playback.reciter, sId)
                },
                onCancelDownload = {
                    val sId = audioState.playback.surahNumber ?: return@AudioPlayerSheet
                    audioViewModel.cancelDownload(audioState.playback.reciter.id, sId)
                },
                onDeleteCurrentDownload = {
                    val sId = audioState.playback.surahNumber ?: return@AudioPlayerSheet
                    audioViewModel.deleteDownload(audioState.playback.reciter.id, sId)
                },
                onDismiss = { showFullPlayer = false }
            )
        }
        return
    }

    if (azkarState.showTasbeeh) {
        BackHandler { azkarViewModel.closeTasbeeh() }
        TasbeehScreen(
            state = azkarState,
            onSelectPhrase = azkarViewModel::selectTasbeehPhrase,
            onIncrement = azkarViewModel::incrementTasbeeh,
            onResetSession = azkarViewModel::resetTasbeehSession,
            onUpdateTarget = azkarViewModel::updateTasbeehTarget,
            onAddCustomPhrase = azkarViewModel::addCustomTasbeehPhrase,
            onDeleteCustomPhrase = azkarViewModel::deleteCustomTasbeehPhrase,
            onToggleHaptics = azkarViewModel::toggleHaptics,
            onBack = azkarViewModel::closeTasbeeh
        )
        return
    }

    val activeAzkarCategory = azkarState.activeCategory
    if (activeAzkarCategory != null) {
        BackHandler { azkarViewModel.closeCategory() }
        AzkarDetailScreen(
            category = activeAzkarCategory,
            items = azkarState.activeItems,
            hapticsEnabled = azkarState.hapticsEnabled,
            onIncrement = azkarViewModel::incrementItem,
            onResetCategory = azkarViewModel::resetActiveCategory,
            onBack = azkarViewModel::closeCategory
        )
        return
    }

    if (hadithState.showSearch) {
        BackHandler { hadithViewModel.closeSearch() }
        HadithSearchScreen(
            state = hadithState,
            onQueryChange = hadithViewModel::updateSearchQuery,
            onSelectBookFilter = hadithViewModel::updateSearchBookFilter,
            onOpenResultChapter = hadithViewModel::openChapterFromSearch,
            onToggleFavorite = hadithViewModel::toggleFavorite,
            onBack = hadithViewModel::closeSearch
        )
        return
    }

    val activeHadithBook = hadithState.activeBook
    val activeHadithChapter = hadithState.activeChapter
    if (activeHadithBook != null && activeHadithChapter != null) {
        BackHandler { hadithViewModel.closeChapter() }
        HadithListScreen(
            book = activeHadithBook,
            chapter = activeHadithChapter,
            chapters = hadithState.chapters,
            hadiths = hadithState.hadiths,
            favoriteKeys = hadithState.favoriteKeys,
            readingFontSizeSp = hadithState.readingFontSizeSp,
            isLoading = hadithState.isLoadingHadiths,
            onAdjustFontSize = hadithViewModel::adjustReadingFontSize,
            onToggleFavorite = hadithViewModel::toggleFavorite,
            onNavigateDelta = hadithViewModel::navigateChapterDelta,
            onBack = hadithViewModel::closeChapter
        )
        return
    }

    if (activeHadithBook != null) {
        BackHandler { hadithViewModel.closeBook() }
        HadithChaptersScreen(
            book = activeHadithBook,
            chapters = hadithState.chapters,
            isLoading = hadithState.isLoadingChapters,
            onOpenChapter = hadithViewModel::openChapter,
            onOpenGlobalSearch = hadithViewModel::openSearch,
            onBack = hadithViewModel::closeBook
        )
        return
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(if (currentTab == RootTab.HOME) "أوراد" else currentTab.label) },
                actions = {
                    IconButton(onClick = { showSettings = true }) {
                        Icon(Icons.Rounded.Settings, contentDescription = "الإعدادات والمصادر")
                    }
                }
            )
        },
        bottomBar = {
            Column {
                MiniAudioPlayerBar(
                    playback = audioState.playback,
                    onOpenFullPlayer = { showFullPlayer = true },
                    onTogglePlayPause = audioViewModel::togglePlayPause,
                    onClose = audioViewModel::stopAndHide
                )
                NavigationBar {
                    RootTab.entries.forEach { tab ->
                        NavigationBarItem(
                            selected = currentTab == tab,
                            onClick = { currentTab = tab },
                            icon = { Icon(tab.icon, contentDescription = tab.label) },
                            label = { Text(tab.label) }
                        )
                    }
                }
            }
        },
        snackbarHost = { SnackbarHost(snackbarHostState) }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            when (currentTab) {
                RootTab.HOME -> HomeScreen(
                    state = homeState,
                    onRefreshHealth = homeViewModel::refreshHealth,
                    onOpenPrayerTab = { currentTab = RootTab.PRAYER },
                    onOpenQuranTab = { currentTab = RootTab.QURAN },
                    onOpenSurahKahf = {
                        currentTab = RootTab.QURAN
                        quranViewModel.openPage(293)
                    },
                    onContinueWird = {
                        currentTab = RootTab.QURAN
                        quranViewModel.openPage(homeState.wirdProgress.lastPage)
                    },
                    onOpenAzkarTab = {
                        currentTab = RootTab.AZKAR
                        if (homeState.azkarPeriod.trackableToday) {
                            azkarViewModel.openCategoryByPeriod(homeState.azkarPeriod.key)
                        }
                    },
                    onOpenHadithTab = { currentTab = RootTab.HADITH },
                    onOpenAlarmHealth = { showAlarmHealth = true },
                    onLogWirdPage = homeViewModel::logWirdPageRead,
                    onToggleAzkarDone = homeViewModel::toggleCurrentAzkarDone
                )
                RootTab.PRAYER -> PrayerScreen(
                    state = prayerState,
                    viewModel = prayerViewModel,
                    onOpenAlarmHealth = { showAlarmHealth = true },
                    onOpenQibla = { showQibla = true },
                    onRequestLocationPermission = {
                        locationPermissionLauncher.launch(
                            arrayOf(
                                Manifest.permission.ACCESS_COARSE_LOCATION,
                                Manifest.permission.ACCESS_FINE_LOCATION
                            )
                        )
                    }
                )
                RootTab.QURAN -> QuranIndexScreen(
                    state = quranState,
                    audioState = audioState,
                    onSearchQueryChange = quranViewModel::updateSearchQuery,
                    onOpenPage = quranViewModel::openPage,
                    onDeleteHighlight = quranViewModel::deleteHighlight,
                    onRetrySeed = quranViewModel::retrySeed,
                    onSelectReciter = audioViewModel::selectReciter,
                    onPlaySurah = audioViewModel::playSurah,
                    onPlayDownloadedPlaylist = audioViewModel::playDownloadedPlaylist,
                    onDownloadSurah = audioViewModel::downloadSurah,
                    onCancelDownload = audioViewModel::cancelDownload,
                    onDeleteDownload = audioViewModel::deleteDownload
                )
                RootTab.AZKAR -> AzkarHomeScreen(
                    state = azkarState,
                    onOpenCategory = azkarViewModel::openCategory,
                    onOpenTasbeeh = azkarViewModel::openTasbeeh,
                    onCreateCustom = azkarViewModel::createCustomCategory,
                    onDeleteCustom = azkarViewModel::deleteCustomCategory
                )
                RootTab.HADITH -> HadithLibraryScreen(
                    state = hadithState,
                    onPrefetchSizes = hadithViewModel::prefetchCatalogSizes,
                    onOpenSearch = hadithViewModel::openSearch,
                    onOpenBook = hadithViewModel::openBook,
                    onDownloadBook = hadithViewModel::downloadBook,
                    onCancelDownload = hadithViewModel::cancelDownload,
                    onDeleteBook = hadithViewModel::deleteBook,
                    onRemoveFavorite = hadithViewModel::removeFavorite,
                    onUpdateFavoriteNote = hadithViewModel::updateFavoriteNote
                )
            }
        }
    }

    if (showFullPlayer) {
        AudioPlayerSheet(
            playback = audioState.playback,
            downloads = audioState.downloads,
            onTogglePlayPause = audioViewModel::togglePlayPause,
            onSeekTo = audioViewModel::seekTo,
            onNext = audioViewModel::playNext,
            onPrevious = audioViewModel::playPrevious,
            onSelectReciter = audioViewModel::selectReciter,
            onCycleRepeat = audioViewModel::cycleRepeatMode,
            onSpeedSelected = audioViewModel::setPlaybackSpeed,
            onSleepTimerSelected = audioViewModel::setSleepTimerMinutes,
            onDownloadCurrent = {
                val sId = audioState.playback.surahNumber ?: return@AudioPlayerSheet
                audioViewModel.downloadSurah(audioState.playback.reciter, sId)
            },
            onCancelDownload = {
                val sId = audioState.playback.surahNumber ?: return@AudioPlayerSheet
                audioViewModel.cancelDownload(audioState.playback.reciter.id, sId)
            },
            onDeleteCurrentDownload = {
                val sId = audioState.playback.surahNumber ?: return@AudioPlayerSheet
                audioViewModel.deleteDownload(audioState.playback.reciter.id, sId)
            },
            onDismiss = { showFullPlayer = false }
        )
    }
}
