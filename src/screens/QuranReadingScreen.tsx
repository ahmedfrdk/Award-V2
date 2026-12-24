import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  List,
  Palette,
  Plus,
  Type,
} from 'lucide-react';
import { HighlightModel, PageSegment, QuranAyah, QuranBookmark } from '../types/models';
import { getQuranFontMeta, QURAN_PAPER_THEMES, useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { quranService } from '../services/quranService';
import { tafsirService } from '../services/tafsirService';
import { tajweedService } from '../services/tajweedService';
import { madinahPageService } from '../services/madinahPageService';
import { audioService, AudioStateSnapshot, getReciterById } from '../services/audioService';
import { wirdService } from '../services/wirdService';
import { getPrimarySurahForPage } from '../data/surahsData';
import { JuzStartEntry, TOTAL_QURAN_PAGES } from '../utils/quranLogic';
import { toArabicDigits } from '../utils/arabic';
import { TajweedSegment } from '../utils/tajweed';
import { MadinahPageLayout } from '../utils/madinahLayout';
import { QuranVerseListView } from '../components/quran/QuranVerseListView';
import { QuranBookView } from '../components/quran/QuranBookView';
import { AyahActionMenu } from '../components/quran/AyahActionMenu';
import { QuranJumpDrawer } from '../components/quran/QuranJumpDrawer';
import { QuranDisplayPopover } from '../components/quran/QuranDisplayPopover';
import { TajweedLegendModal } from '../components/quran/TajweedLegendModal';

interface QuranReadingScreenProps {
  initialPage: number;
  isWirdMode?: boolean;
  focusAyah?: { surah: number; ayah: number };
  onBack: () => void;
  onFocusModeChange?: (active: boolean) => void;
}

export const QuranReadingScreen: React.FC<QuranReadingScreenProps> = ({
  initialPage,
  isWirdMode = false,
  focusAyah,
  onBack,
  onFocusModeChange,
}) => {
  const {
    quranPaperMode,
    quranReadingMode,
    setQuranReadingMode,
    quranFontSize,
    quranFontId,
    tajweedEnabled,
    setTajweedEnabled,
    twoPageSpread,
    setTwoPageSpread,
    wirdDailyGoal,
  } = useSettings();
  const { showToast } = useToast();
  const paper = QURAN_PAPER_THEMES[quranPaperMode];
  const fontMeta = getQuranFontMeta(quranFontId);

  const [pageNum, setPageNum] = useState<number>(() =>
    Math.max(1, Math.min(TOTAL_QURAN_PAGES, initialPage))
  );
  const [segments, setSegments] = useState<PageSegment[]>([]);
  const [facingSegments, setFacingSegments] = useState<PageSegment[] | null>(null);
  const [madinahLayouts, setMadinahLayouts] = useState<Map<number, MadinahPageLayout>>(
    () => new Map()
  );
  const [tajweedLayouts, setTajweedLayouts] = useState<Map<number, MadinahPageLayout>>(
    () => new Map()
  );
  const [loading, setLoading] = useState(true);
  const [tafsirReady, setTafsirReady] = useState(false);

  // Tajweed page markup cache in state (Map<pageNum, Map<'surah_ayah', TajweedSegment[]>>)
  const [tajweedPages, setTajweedPages] = useState<Map<number, Map<string, TajweedSegment[]>>>(
    () => new Map()
  );
  const [tajweedLoading, setTajweedLoading] = useState(false);
  const [tajweedLegendOpen, setTajweedLegendOpen] = useState(false);

  // Track failed tajweed pages so offline users never hit repeated retry/toast loops
  const failedTajweedPagesRef = useRef<Set<number>>(new Set());
  // Track consumed focusAyah so changing settings/spread never re-opens the modal
  const consumedFocusRef = useRef<string | null>(null);

  const [selectedAyah, setSelectedAyah] = useState<QuranAyah | null>(null);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [displayOpen, setDisplayOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [repeatCount, setRepeatCount] = useState(1);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [isDesktopWide, setIsDesktopWide] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : false
  );

  const [juzList, setJuzList] = useState<JuzStartEntry[]>([]);
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>(() => wirdService.getBookmarks());
  const [highlights, setHighlights] = useState<HighlightModel[]>(() => wirdService.getAllHighlights());
  const [audioSnap, setAudioSnap] = useState<AudioStateSnapshot>(() => audioService.getSnapshot());

  // Unified experience: anything other than 'verses' renders the official 15-line Madinah Mushaf
  const isBookMode = quranReadingMode !== 'verses';
  const isSpreadActive = isBookMode && twoPageSpread && isDesktopWide;
  const rightPageNum = isSpreadActive ? (pageNum % 2 === 1 ? pageNum : Math.max(1, pageNum - 1)) : pageNum;
  const leftPageNum = isSpreadActive && rightPageNum < TOTAL_QURAN_PAGES ? rightPageNum + 1 : null;

  useEffect(() => {
    const onResize = () => setIsDesktopWide(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const unsub = audioService.subscribe(() => setAudioSnap(audioService.getSnapshot()));
    quranService.getJuzIndex().then(setJuzList).catch(() => undefined);
    tafsirService
      .loadTafsir()
      .then(() => setTafsirReady(true))
      .catch(() => undefined);
    return unsub;
  }, []);

  useEffect(() => {
    onFocusModeChange?.(focusMode || isBookMode);
    return () => onFocusModeChange?.(false);
  }, [focusMode, isBookMode, onFocusModeChange]);

  // Load main page (+ facing page in spread) from bundled offline Quran data
  useEffect(() => {
    let active = true;
    setLoading(true);

    const loadMain = quranService.getPageSegments(rightPageNum);
    const loadFacing = leftPageNum ? quranService.getPageSegments(leftPageNum) : Promise.resolve(null);

    Promise.all([loadMain, loadFacing])
      .then(([mainSegs, faceSegs]) => {
        if (!active) return;
        setSegments(mainSegs);
        setFacingSegments(faceSegs);
        setLoading(false);
        wirdService.savePage(pageNum);

        if (focusAyah) {
          const focusKey = `${focusAyah.surah}:${focusAyah.ayah}`;
          if (consumedFocusRef.current !== focusKey) {
            const all = [...mainSegs, ...(faceSegs ?? [])];
            for (const seg of all) {
              const match = seg.ayahs.find(
                (a) => a.surahNumber === focusAyah.surah && a.numberInSurah === focusAyah.ayah
              );
              if (match) {
                consumedFocusRef.current = focusKey;
                setSelectedAyah(match);
                break;
              }
            }
          }
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [pageNum, rightPageNum, leftPageNum, focusAyah]);

  // Load official KFGQPC 15-line Madinah Mushaf page layouts & verified fonts in book mode.
  // - Classic mode: QCF v1 (`code_v1`) non-colored calligraphy.
  // - Tajweed mode: QCF v4 COLRv1 (`mushaf=19`, `code_v2`) with scholarly-verified baked Tajweed colors.
  useEffect(() => {
    if (!isBookMode) return;
    let active = true;
    const targets = [rightPageNum];
    if (leftPageNum) targets.push(leftPageNum);

    if (!tajweedEnabled) {
      targets.forEach((p) => {
        const cachedFull = madinahPageService.getCached(p);
        if (cachedFull && madinahLayouts.has(p)) return;
        madinahPageService
          .loadPage(p)
          .then((layout) => {
            if (!active || !layout) return;
            setMadinahLayouts((prev) => {
              if (prev.has(p)) return prev;
              const next = new Map(prev);
              next.set(p, layout);
              return next;
            });
          })
          .catch(() => undefined);
      });

      const neighbors = [rightPageNum + 1, rightPageNum + 2, rightPageNum - 1, rightPageNum - 2].filter(
        (n) => n >= 1 && n <= TOTAL_QURAN_PAGES && !targets.includes(n)
      );
      madinahPageService.prefetch(neighbors);
    } else {
      const missingV4 = targets.filter(
        (p) => !(madinahPageService.getCachedTajweed(p) && tajweedLayouts.has(p))
      );
      if (missingV4.length > 0) {
        setTajweedLoading(true);
        Promise.all(
          missingV4.map(async (p) => ({
            page: p,
            layout: await madinahPageService.loadTajweedPage(p),
          }))
        )
          .then((results) => {
            if (!active) return;
            setTajweedLayouts((prev) => {
              const next = new Map(prev);
              for (const r of results) {
                if (r.layout) next.set(r.page, r.layout);
              }
              return next;
            });
          })
          .finally(() => {
            if (active) setTajweedLoading(false);
          });
      }

      // Also keep lightweight v1 layout only if v4 fails offline
      targets.forEach((p) => {
        if (madinahLayouts.has(p)) return;
        madinahPageService
          .loadLayoutOnly(p)
          .then((layout) => {
            if (!active || !layout) return;
            setMadinahLayouts((prev) => {
              if (prev.has(p)) return prev;
              const next = new Map(prev);
              next.set(p, layout);
              return next;
            });
          })
          .catch(() => undefined);
      });

      const neighbors = [rightPageNum + 1, rightPageNum + 2, rightPageNum - 1, rightPageNum - 2].filter(
        (n) => n >= 1 && n <= TOTAL_QURAN_PAGES && !targets.includes(n)
      );
      madinahPageService.prefetchTajweed(neighbors);
    }

    return () => {
      active = false;
    };
  }, [isBookMode, tajweedEnabled, rightPageNum, leftPageNum, madinahLayouts, tajweedLayouts]);

  // Load Al-Quran Cloud Tajweed markup for Ayah & Tafsir list view (and offline fallback)
  useEffect(() => {
    if (!tajweedEnabled) return;
    if (isBookMode) {
      // Only fetch text fallback if official QCF V4 font isn't loaded for this page
      const hasAllV4 =
        tajweedLayouts.has(rightPageNum) && (!leftPageNum || tajweedLayouts.has(leftPageNum));
      if (hasAllV4) return;
    }
    let active = true;
    const pagesToLoad = [rightPageNum];
    if (leftPageNum) pagesToLoad.push(leftPageNum);
    const missing = pagesToLoad.filter(
      (p) => !tajweedPages.has(p) && !failedTajweedPagesRef.current.has(p)
    );
    if (missing.length === 0) return;

    setTajweedLoading(true);
    Promise.all(
      missing.map(async (p) => ({ page: p, map: await tajweedService.loadPageTajweed(p) }))
    )
      .then((results) => {
        if (!active) return;
        setTajweedPages((prev) => {
          const next = new Map(prev);
          for (const r of results) {
            next.set(r.page, r.map);
            failedTajweedPagesRef.current.delete(r.page);
          }
          return next;
        });
      })
      .catch(() => {
        if (active) {
          for (const p of missing) {
            failedTajweedPagesRef.current.add(p);
          }
          showToast('تعذر تحميل ألوان التجويد لهذه الصفحة. تحقق من الاتصال بالإنترنت.');
        }
      })
      .finally(() => {
        if (active) setTajweedLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isBookMode, tajweedEnabled, rightPageNum, leftPageNum, tajweedPages, tajweedLayouts, showToast]);

  const goPrevPage = useCallback(() => {
    const step = isSpreadActive ? 2 : 1;
    setPageNum((p) => {
      if (isSpreadActive) {
        const pairStart = p % 2 === 1 ? p : p - 1;
        return Math.max(1, pairStart - step);
      }
      return Math.max(1, p - 1);
    });
  }, [isSpreadActive]);

  const goNextPage = useCallback(() => {
    const step = isSpreadActive ? 2 : 1;
    setPageNum((p) => {
      if (isSpreadActive) {
        const pairStart = p % 2 === 1 ? p : p - 1;
        return Math.min(TOTAL_QURAN_PAGES, pairStart + step);
      }
      return Math.min(TOTAL_QURAN_PAGES, p + 1);
    });
  }, [isSpreadActive]);

  // Keyboard navigation (RTL: ArrowLeft advances forward in Arabic Mushaf)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') goNextPage();
      else if (e.key === 'ArrowRight') goPrevPage();
      else if (e.key === 'Escape') {
        if (selectedAyah) setSelectedAyah(null);
        else if (jumpOpen) setJumpOpen(false);
        else if (displayOpen) setDisplayOpen(false);
        else if (tajweedLegendOpen) setTajweedLegendOpen(false);
        else if (focusMode) setFocusMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNextPage, goPrevPage, selectedAyah, jumpOpen, displayOpen, tajweedLegendOpen, focusMode]);

  const highlightsByAyah = useMemo(() => {
    const map = new Map<string, HighlightModel[]>();
    for (const h of highlights) {
      const k = `${h.surahId}_${h.ayahId}`;
      const arr = map.get(k);
      if (arr) arr.push(h);
      else map.set(k, [h]);
    }
    return map;
  }, [highlights]);

  const primarySurah = getPrimarySurahForPage(pageNum);
  const currentJuz = segments[0]?.ayahs[0]?.juz ?? 1;
  const isPageBookmarked = bookmarks.some((b) => b.page === pageNum);
  const selectedKey = selectedAyah ? `${selectedAyah.surahNumber}_${selectedAyah.numberInSurah}` : null;
  const playingKey =
    audioSnap.isAyahPlayback && audioSnap.currentSurah !== null && audioSnap.currentAyah !== null
      ? `${audioSnap.currentSurah}_${audioSnap.currentAyah}`
      : null;

  const handleToggleBookmark = () => {
    const targetPage = isSpreadActive ? rightPageNum : pageNum;
    const surah = getPrimarySurahForPage(targetPage);
    const added = wirdService.toggleBookmark({
      page: targetPage,
      surahNumber: surah.id,
      surahName: surah.arabicName,
      juz: currentJuz,
    });
    setBookmarks(wirdService.getBookmarks());
    showToast(
      added
        ? `تم حفظ العلامة المرجعية لصفحة ${toArabicDigits(targetPage)}`
        : `تمت إزالة العلامة المرجعية من صفحة ${toArabicDigits(targetPage)}`
    );
  };

  const handleLogWirdPage = () => {
    const count = wirdService.logPageRead(pageNum);
    showToast(`تم تسجيل الصفحة في ورد اليوم (${count} / ${wirdDailyGoal})`);
  };

  const handlePlayAyah = async (ayah: QuranAyah) => {
    const key = `${ayah.surahNumber}_${ayah.numberInSurah}`;
    if (playingKey === key && audioSnap.isPlaying) {
      audioService.pause();
      return;
    }
    try {
      await audioService.playAyah(ayah.surahNumber, ayah.numberInSurah, repeatCount);
    } catch {
      showToast('تعذر تشغيل الآية. إذا كنت غير متصل بالإنترنت فحمّل السورة أولاً.');
    }
  };

  const handleCopyAyah = async (ayah: QuranAyah) => {
    const text = `﴿${ayah.rawText ?? ayah.text}﴾ [سورة ${ayah.surahName}: ${ayah.numberInSurah}]`;
    try {
      await navigator.clipboard.writeText(text);
      const k = `${ayah.surahNumber}_${ayah.numberInSurah}`;
      setCopiedKey(k);
      showToast('تم نسخ الآية');
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      showToast('تعذر النسخ');
    }
  };

  const handleShareAyah = async (ayah: QuranAyah) => {
    const text = `﴿${ayah.rawText ?? ayah.text}﴾\n[سورة ${ayah.surahName}: ${ayah.numberInSurah}]`;
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // user cancelled
      }
    }
    await handleCopyAyah(ayah);
  };

  const handleSaveHighlight = (color: number, note: string) => {
    if (!selectedAyah) return;
    const id = `${selectedAyah.surahNumber}_${selectedAyah.numberInSurah}`;
    wirdService.saveHighlight({
      id,
      surahId: selectedAyah.surahNumber,
      ayahId: selectedAyah.numberInSurah,
      page: selectedAyah.page,
      wordIndices: [],
      selectedText: selectedAyah.rawText ?? selectedAyah.text,
      note,
      color,
      createdAt: new Date().toISOString(),
    });
    setHighlights(wirdService.getAllHighlights());
    showToast('تم حفظ التظليل والملاحظة');
  };

  const handleDeleteHighlight = (id: string) => {
    wirdService.removeHighlight(id);
    setHighlights(wirdService.getAllHighlights());
    showToast('تم حذف التظليل');
  };

  const handleToggleTajweed = () => {
    const next = !tajweedEnabled;
    if (next) {
      // Allow manual re-attempt of previously failed pages when user explicitly toggles back on
      failedTajweedPagesRef.current.clear();
      showToast('تم تفعيل مصحف التجويد الملوّن');
    }
    setTajweedEnabled(next);
  };

  const progressPct = Math.round((pageNum / TOTAL_QURAN_PAGES) * 100);

  return (
    <div
      className={`min-h-screen transition-colors ${
        focusMode || isBookMode ? 'pb-0' : 'pb-24 lg:pb-12'
      }`}
      style={{ backgroundColor: focusMode || isBookMode ? paper.bg : 'var(--canvas)' }}
    >
      {/* ONE UNIFIED AUTHENTIC 15-LINE MADINAH MUSHAF */}
      {isBookMode ? (
        <QuranBookView
          pageNum={pageNum}
          rightPageNum={rightPageNum}
          leftPageNum={leftPageNum}
          rightSegments={segments}
          leftSegments={facingSegments}
          rightMadinahLayout={madinahLayouts.get(rightPageNum) ?? null}
          leftMadinahLayout={leftPageNum ? madinahLayouts.get(leftPageNum) ?? null : null}
          rightTajweedLayout={tajweedLayouts.get(rightPageNum) ?? null}
          leftTajweedLayout={leftPageNum ? tajweedLayouts.get(leftPageNum) ?? null : null}
          isSpreadActive={isSpreadActive}
          twoPageSpreadPref={twoPageSpread}
          onToggleTwoPageSpread={() => setTwoPageSpread(!twoPageSpread)}
          fontClassName={fontMeta.className}
          baseLineHeight={fontMeta.defaultLineHeight}
          paper={paper}
          selectedAyahKey={selectedKey}
          playingAyahKey={playingKey}
          highlightsByAyah={highlightsByAyah}
          tajweedEnabled={tajweedEnabled}
          tajweedLoading={tajweedLoading}
          rightTajweedMap={tajweedPages.get(rightPageNum)}
          leftTajweedMap={leftPageNum ? tajweedPages.get(leftPageNum) : undefined}
          onToggleTajweed={handleToggleTajweed}
          onOpenTajweedLegend={() => setTajweedLegendOpen(true)}
          onOpenJump={() => setJumpOpen(true)}
          onOpenDisplay={() => setDisplayOpen(true)}
          onLogWirdPage={handleLogWirdPage}
          onSelectAyah={setSelectedAyah}
          onPrevPage={goPrevPage}
          onNextPage={goNextPage}
          onExitBookMode={onBack}
          isBookmarked={(p) => bookmarks.some((b) => b.page === p)}
          onToggleBookmark={handleToggleBookmark}
        />
      ) : (
        <>
          {/* Secondary Ayah & Tafsir List Toolbar */}
          <header className="sticky top-0 lg:top-16 z-20 h-14 border-b border-[var(--line)] bg-[var(--canvas)]/95 backdrop-blur-md">
            <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 min-w-0">
                <button
                  type="button"
                  onClick={onBack}
                  aria-label="رجوع"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer shrink-0"
                >
                  <ArrowRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setJumpOpen(true)}
                  className="h-9 px-2.5 rounded-lg flex items-center gap-1.5 text-right hover:bg-[var(--surface-muted)] transition-colors cursor-pointer min-w-0"
                >
                  <List className="w-4 h-4 text-[var(--primary)] shrink-0" />
                  <div className="min-w-0 leading-tight">
                    <div className="font-bold text-sm truncate text-[var(--ink)]">
                      سورة {primarySurah.arabicName}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] tabular-nums truncate">
                      ج {toArabicDigits(currentJuz)} · ص {toArabicDigits(pageNum)} /{' '}
                      {toArabicDigits(TOTAL_QURAN_PAGES)}
                    </div>
                  </div>
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuranReadingMode('book')}
                  title="العودة لمصحف المدينة"
                  className="inline-flex h-9 px-3 rounded-lg bg-[var(--primary)] text-white dark:text-[#0D1311] text-xs font-bold items-center gap-1.5 hover:opacity-90 cursor-pointer whitespace-nowrap"
                >
                  <BookOpenText className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">مصحف المدينة</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleTajweed}
                  aria-label="مصحف التجويد"
                  title="تفعيل/إيقاف ألوان التجويد"
                  className={`h-9 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    tajweedEnabled
                      ? 'border-[var(--brass)] bg-[var(--brass-soft)] text-[var(--brass)] font-bold'
                      : 'border-[var(--line)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">
                    {tajweedLoading ? 'جاري...' : 'تجويد'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleBookmark}
                  aria-label={isPageBookmarked ? 'إزالة العلامة' : 'حفظ علامة مرجعية'}
                  title={isPageBookmarked ? 'إزالة العلامة' : 'حفظ علامة مرجعية'}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                    isPageBookmarked
                      ? 'text-[var(--brass)] bg-[var(--brass-soft)]'
                      : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isPageBookmarked ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => setDisplayOpen(true)}
                  aria-label="إعدادات العرض والخط"
                  title="المظهر"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <Type className="w-4 h-4" />
                </button>
              </div>
            </div>
          </header>

          {/* Main Content Grid: Ayah & Tafsir List + Desktop Split Side Inspector */}
          <div
            className={`max-w-7xl mx-auto px-3 sm:px-6 pt-5 sm:pt-6 grid grid-cols-1 gap-6 ${
              selectedAyah ? 'lg:grid-cols-12' : ''
            }`}
          >
            <div
              className={
                selectedAyah ? 'lg:col-span-8 min-w-0' : 'max-w-4xl mx-auto w-full min-w-0'
              }
            >
              {tajweedEnabled && (
                <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs">
                  <span className="text-[var(--ink-muted)]">
                    وضع مصحف التجويد مفعّل {tajweedLoading ? '— جاري تحميل الألوان...' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTajweedLegendOpen(true)}
                    className="font-bold text-[var(--primary)] hover:underline cursor-pointer"
                  >
                    دليل الألوان
                  </button>
                </div>
              )}

              {loading ? (
                <div
                  className="rounded-2xl border p-12 text-center text-sm"
                  style={{
                    backgroundColor: paper.bg,
                    borderColor: paper.border,
                    color: paper.muted,
                  }}
                >
                  جاري فتح الصفحة {toArabicDigits(pageNum)}...
                </div>
              ) : (
                <QuranVerseListView
                  segments={segments}
                  fontSize={quranFontSize}
                  fontClassName={fontMeta.className}
                  lineHeight={fontMeta.defaultLineHeight}
                  paper={paper}
                  selectedAyahKey={selectedKey}
                  playingAyahKey={playingKey}
                  isAudioPlaying={audioSnap.isPlaying}
                  highlightsByAyah={highlightsByAyah}
                  tajweedEnabled={tajweedEnabled}
                  tajweedMap={tajweedPages.get(rightPageNum)}
                  getTafsir={(s, a) => tafsirService.getTafsir(s, a)}
                  tafsirReady={tafsirReady}
                  copiedKey={copiedKey}
                  onSelectAyah={setSelectedAyah}
                  onPlayAyah={handlePlayAyah}
                  onCopyAyah={handleCopyAyah}
                  onShareAyah={handleShareAyah}
                />
              )}

              {/* Page Navigation & Wird Log Bar */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={goPrevPage}
                  disabled={pageNum <= 1}
                  className="h-10 px-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[var(--surface-muted)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>السابقة</span>
                </button>

                <div className="flex items-center gap-3">
                  {(isWirdMode || !focusMode) && (
                    <button
                      type="button"
                      onClick={handleLogWirdPage}
                      className="h-10 px-4 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] text-sm font-bold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>تسجيل للورد</span>
                    </button>
                  )}
                  <span className="hidden sm:inline text-xs text-[var(--ink-muted)] tabular-nums">
                    {progressPct}% من الختمة
                  </span>
                </div>

                <button
                  type="button"
                  onClick={goNextPage}
                  disabled={pageNum >= TOTAL_QURAN_PAGES}
                  className="h-10 px-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[var(--surface-muted)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>التالية</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-3 h-1 rounded-full bg-[var(--line)] overflow-hidden">
                <div
                  className="h-full bg-[var(--primary)] transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Desktop Split Side Menu & Focused Sub-Views */}
            {selectedAyah && (
              <aside className="hidden lg:block lg:col-span-4 rounded-2xl border border-[var(--line)] overflow-hidden sticky top-36 max-h-[calc(100vh-10.5rem)] bg-[var(--surface)] shadow-sm">
                <AyahActionMenu
                  ayah={selectedAyah}
                  tafsirText={
                    tafsirReady
                      ? tafsirService.getTafsir(
                          selectedAyah.surahNumber,
                          selectedAyah.numberInSurah
                        )
                      : ''
                  }
                  tafsirLoading={!tafsirReady}
                  isPlayingThis={playingKey === selectedKey && audioSnap.isPlaying}
                  isOfflinePlayback={audioSnap.isOfflineSource}
                  currentReciterId={audioSnap.currentReciter.id}
                  existingHighlights={selectedKey ? highlightsByAyah.get(selectedKey) ?? [] : []}
                  repeatCount={repeatCount}
                  isPageBookmarked={isPageBookmarked}
                  onRepeatCountChange={setRepeatCount}
                  onReciterChange={(id) => audioService.changeReciter(getReciterById(id))}
                  onTogglePlay={() => handlePlayAyah(selectedAyah)}
                  onToggleBookmark={handleToggleBookmark}
                  onSaveHighlight={handleSaveHighlight}
                  onDeleteHighlight={handleDeleteHighlight}
                  onCopy={() => handleCopyAyah(selectedAyah)}
                  onShare={() => handleShareAyah(selectedAyah)}
                  onClose={() => setSelectedAyah(null)}
                />
              </aside>
            )}
          </div>
        </>
      )}

      {/* Organized Ayah Action Menu (centered dialog on desktop Mushaf / bottom sheet on mobile) */}
      {selectedAyah && (
        <div
          className={`${
            isBookMode ? '' : 'lg:hidden'
          } fixed inset-0 z-[60] flex items-end lg:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 lg:p-6`}
          onClick={() => setSelectedAyah(null)}
        >
          <div
            className="w-full lg:max-w-md max-h-[85vh] rounded-t-2xl lg:rounded-2xl overflow-hidden shadow-2xl border border-[var(--line)] flex flex-col bg-[var(--surface)]"
            onClick={(e) => e.stopPropagation()}
          >
            <AyahActionMenu
              ayah={selectedAyah}
              tafsirText={
                tafsirReady
                  ? tafsirService.getTafsir(selectedAyah.surahNumber, selectedAyah.numberInSurah)
                  : ''
              }
              tafsirLoading={!tafsirReady}
              isPlayingThis={playingKey === selectedKey && audioSnap.isPlaying}
              isOfflinePlayback={audioSnap.isOfflineSource}
              currentReciterId={audioSnap.currentReciter.id}
              existingHighlights={selectedKey ? highlightsByAyah.get(selectedKey) ?? [] : []}
              repeatCount={repeatCount}
              isPageBookmarked={isPageBookmarked}
              onRepeatCountChange={setRepeatCount}
              onReciterChange={(id) => audioService.changeReciter(getReciterById(id))}
              onTogglePlay={() => handlePlayAyah(selectedAyah)}
              onToggleBookmark={handleToggleBookmark}
              onSaveHighlight={handleSaveHighlight}
              onDeleteHighlight={handleDeleteHighlight}
              onCopy={() => handleCopyAyah(selectedAyah)}
              onShare={() => handleShareAyah(selectedAyah)}
              onClose={() => setSelectedAyah(null)}
            />
          </div>
        </div>
      )}

      <QuranJumpDrawer
        open={jumpOpen}
        currentPage={pageNum}
        juzList={juzList}
        bookmarks={bookmarks}
        onJump={setPageNum}
        onClose={() => setJumpOpen(false)}
      />

      <QuranDisplayPopover
        open={displayOpen}
        focusMode={focusMode}
        onToggleFocus={() => setFocusMode((f) => !f)}
        onOpenTajweedLegend={() => setTajweedLegendOpen(true)}
        onClose={() => setDisplayOpen(false)}
      />

      <TajweedLegendModal
        open={tajweedLegendOpen}
        onClose={() => setTajweedLegendOpen(false)}
        paperIsDark={paper.isDark}
      />
    </div>
  );
};
