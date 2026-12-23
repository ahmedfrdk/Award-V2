import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpenText,
  CheckCircle2,
  Download,
  Headphones,
  Highlighter,
  Loader2,
  Palette,
  Pause,
  Play,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { AppRoute, HighlightModel, QuranBookmark, Reciter, Surah } from '../types/models';
import { getPrimarySurahForPage, getSurahNameArabic, SURAHS_DATA } from '../data/surahsData';
import { quranService } from '../services/quranService';
import {
  audioService,
  AudioStateSnapshot,
  downloadService,
  UNIFIED_RECITERS,
} from '../services/audioService';
import { wirdService } from '../services/wirdService';
import { calculateKhatmProgress, JuzStartEntry, TOTAL_QURAN_PAGES } from '../utils/quranLogic';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { colorIntToHex, toArabicDigits } from '../utils/arabic';

interface QuranScreenProps {
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}

type QuranHubTab = 'surahs' | 'juz' | 'saved' | 'audio';

interface VerseHit {
  surah: number;
  ayah: number;
  text: string;
  page: number;
  surahName: string;
  juz: number;
}

export const QuranScreen: React.FC<QuranScreenProps> = ({ onBack, onNavigate }) => {
  const { wirdDailyGoal, setQuranReadingMode, setTajweedEnabled } = useSettings();
  const { showToast } = useToast();

  const [tab, setTab] = useState<QuranHubTab>('surahs');
  const [searchQuery, setSearchQuery] = useState('');
  const [revelationFilter, setRevelationFilter] = useState<'all' | 'مكية' | 'مدنية'>('all');
  const [reciterFilter, setReciterFilter] = useState<'all' | 'مرتل' | 'مجود' | 'timed'>('all');
  const [verseHits, setVerseHits] = useState<VerseHit[]>([]);
  const [isSearchingVerses, setIsSearchingVerses] = useState(false);

  const [juzList, setJuzList] = useState<JuzStartEntry[]>([]);
  const [sajdas, setSajdas] = useState<
    Array<{ surah: number; ayah: number; page: number; surahName: string }>
  >([]);
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>(() => wirdService.getBookmarks());
  const [highlights, setHighlights] = useState<HighlightModel[]>(() => wirdService.getAllHighlights());
  const [audioSnap, setAudioSnap] = useState<AudioStateSnapshot>(() => audioService.getSnapshot());
  const [downloadedCounts, setDownloadedCounts] = useState<Record<string, number>>({});
  const [downloadedSurahIds, setDownloadedSurahIds] = useState<Set<number>>(() => new Set());
  const [downloadingSurahId, setDownloadingSurahId] = useState<number | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);

  const lastPage = wirdService.getLastPage() ?? 1;
  const lastSurah = getPrimarySurahForPage(lastPage);
  const khatm = calculateKhatmProgress(lastPage, wirdDailyGoal);

  useEffect(() => {
    const unsubAudio = audioService.subscribe(() => setAudioSnap(audioService.getSnapshot()));
    const unsubDl = downloadService.subscribe(() => {
      downloadService
        .getDownloadedSurahsForReciter(audioService.currentReciter.id)
        .then((ids) => setDownloadedSurahIds(new Set(ids)))
        .catch(() => undefined);
    });
    quranService.getJuzIndex().then(setJuzList).catch(() => undefined);
    quranService.getSajdaAyahs().then(setSajdas).catch(() => undefined);
    return () => {
      unsubAudio();
      unsubDl();
    };
  }, []);

  useEffect(() => {
    downloadService
      .getDownloadedSurahsForReciter(audioSnap.currentReciter.id)
      .then((ids) => setDownloadedSurahIds(new Set(ids)))
      .catch(() => undefined);
  }, [audioSnap.currentReciter.id]);

  useEffect(() => {
    if (tab === 'audio') {
      Promise.all(
        UNIFIED_RECITERS.map(async (r) => ({
          id: r.id,
          count: await downloadService.getDownloadedSurahCount(r.id),
        }))
      )
        .then((rows) => {
          const map: Record<string, number> = {};
          for (const row of rows) map[row.id] = row.count;
          setDownloadedCounts(map);
        })
        .catch(() => undefined);
    }
  }, [tab]);

  // Instant offline full-Quran verse search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setVerseHits([]);
      setIsSearchingVerses(false);
      return;
    }
    let cancelled = false;
    setIsSearchingVerses(true);
    const id = window.setTimeout(() => {
      quranService
        .searchVerses(trimmed)
        .then((hits) => {
          if (!cancelled) {
            setVerseHits(hits);
            setIsSearchingVerses(false);
          }
        })
        .catch(() => {
          if (!cancelled) setIsSearchingVerses(false);
        });
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [searchQuery]);

  const filteredSurahs = useMemo<Surah[]>(() => {
    const base = searchQuery.trim() ? quranService.searchSurahs(searchQuery) : SURAHS_DATA;
    if (revelationFilter === 'all') return base;
    return base.filter((s) => s.type === revelationFilter);
  }, [searchQuery, revelationFilter]);

  const filteredReciters = useMemo<Reciter[]>(() => {
    if (reciterFilter === 'all') return UNIFIED_RECITERS;
    if (reciterFilter === 'timed') return UNIFIED_RECITERS.filter((r) => Boolean(r.qdcId));
    return UNIFIED_RECITERS.filter((r) => r.style === reciterFilter);
  }, [reciterFilter]);

  const handlePlaySurah = async (surah: Surah) => {
    try {
      if (audioSnap.currentSurah === surah.id && !audioSnap.isAyahPlayback && audioSnap.isPlaying) {
        audioService.pause();
        return;
      }
      await audioService.playSurah(surah.id);
    } catch {
      showToast('تعذر تشغيل السورة حالياً. تحقق من الاتصال.');
    }
  };

  const handleDownloadSurah = async (surah: Surah) => {
    if (downloadingSurahId !== null) return;
    const reciter = audioSnap.currentReciter;
    setDownloadingSurahId(surah.id);
    setDownloadProgress(0);
    try {
      if (reciter.qdcId) {
        const res = await downloadService.downloadSurah(reciter, surah.id, (p) =>
          setDownloadProgress(p)
        );
        showToast(
          res.hasExactTimings
            ? `تم تحميل سورة ${surah.arabicName} مع توقيت الآيات للاستماع دون إنترنت`
            : `تم تحميل سورة ${surah.arabicName} للاستماع دون إنترنت`
        );
      } else {
        await downloadService.downloadSurah(reciter, surah.id, (p) =>
          setDownloadProgress(p * 0.45)
        );
        await downloadService.downloadSurahAyahsOffline(reciter, surah.id, surah.verseCount, (p) =>
          setDownloadProgress(0.45 + p * 0.55)
        );
        showToast(`تم تحميل سورة ${surah.arabicName} ومقاطع آياتها دون إنترنت`);
      }
      setDownloadedSurahIds((prev) => new Set(prev).add(surah.id));
    } catch {
      showToast('تعذر تحميل السورة. تحقق من الاتصال بالإنترنت.');
    } finally {
      setDownloadingSurahId(null);
      setDownloadProgress(0);
    }
  };

  const handleRemoveBookmark = (page: number) => {
    wirdService.removeBookmark(page);
    setBookmarks(wirdService.getBookmarks());
    showToast('تمت إزالة العلامة');
  };

  const handleRemoveHighlight = (id: string) => {
    wirdService.removeHighlight(id);
    setHighlights(wirdService.getAllHighlights());
    showToast('تم حذف التظليل');
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] pb-28 lg:pb-16">
      <div className="lg:hidden">
        <AppBar title="القرآن الكريم" onBack={onBack} />
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
        {/* Desktop title + Resume Banner */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div>
              <h1 className="hidden lg:block font-amiri font-bold text-4xl leading-[1.35] text-[var(--ink)]">
                القرآن الكريم
              </h1>
              <p className="text-sm text-[var(--ink-muted)] mt-2">
                مصحف المدينة العادي (افتراضي) ومصحف التجويد الملوّن · 114 سورة · {UNIFIED_RECITERS.length} قارئاً موحداً.
              </p>
            </div>

            {/* Instant Offline Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute right-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم السورة، رقمها، أو أي كلمة في الآيات..."
                className="w-full h-12 pr-11 pl-10 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--primary)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Resume Reading Card */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[var(--brass)]">استكمل من حيث توقفت</div>
                <div className="font-tajawal font-bold text-xl mt-1 whitespace-nowrap">
                  سورة {lastSurah.arabicName}
                </div>
                <div className="text-xs text-[var(--ink-muted)] mt-1 tabular-nums whitespace-nowrap">
                  صفحة {lastPage} من {TOTAL_QURAN_PAGES} · {khatm.percent}% من الختمة
                </div>
              </div>
              <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-2 shrink-0 self-center">
                <button
                  type="button"
                  onClick={() => {
                    setTajweedEnabled(false);
                    setQuranReadingMode('book');
                    onNavigate({ name: 'quran-read', initialPage: lastPage, isWirdMode: true });
                  }}
                  className="h-10 px-4 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer whitespace-nowrap"
                >
                  <BookOpenText className="w-4 h-4" />
                  <span>المصحف العادي</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTajweedEnabled(true);
                    setQuranReadingMode('book');
                    onNavigate({ name: 'quran-read', initialPage: lastPage, isWirdMode: true });
                  }}
                  className="h-10 px-4 rounded-xl border border-[#0E723B]/45 bg-[#0E723B]/10 text-[#0E723B] dark:border-[#4ADE80]/40 dark:bg-[#0E723B]/25 dark:text-[#7CEAA4] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer whitespace-nowrap"
                >
                  <Palette className="w-4 h-4" />
                  <span>مصحف التجويد</span>
                </button>
              </div>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--surface-muted)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--brass)]"
                style={{ width: `${khatm.percent}%` }}
              />
            </div>
          </div>
        </section>

        {/* Search Results Overlay for Ayahs */}
        {searchQuery.trim().length >= 2 && (
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--line)] flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--ink)]">
                نتائج البحث في الآيات {isSearchingVerses ? '...' : `(${verseHits.length})`}
              </span>
              <span className="text-[var(--ink-muted)]">بحث فوري بدون إنترنت</span>
            </div>
            {verseHits.length === 0 && !isSearchingVerses ? (
              <div className="px-5 py-6 text-sm text-[var(--ink-muted)] text-center">
                لا توجد آيات مطابقة لعبارة "{searchQuery.trim()}".
              </div>
            ) : (
              <div className="divide-y divide-[var(--line)] max-h-[380px] overflow-y-auto">
                {verseHits.map((hit) => (
                  <button
                    key={`${hit.surah}-${hit.ayah}`}
                    type="button"
                    onClick={() =>
                      onNavigate({
                        name: 'quran-read',
                        initialPage: hit.page,
                        isWirdMode: false,
                        focusAyah: { surah: hit.surah, ayah: hit.ayah },
                      })
                    }
                    className="w-full px-5 py-4 text-right hover:bg-[var(--surface-muted)]/60 transition-colors cursor-pointer space-y-1.5"
                  >
                    <p className="font-uthmanic text-xl leading-[1.9] text-[var(--ink)]">
                      {hit.text}
                    </p>
                    <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] tabular-nums">
                      <span>
                        سورة {hit.surahName} · آية {toArabicDigits(hit.ayah)} · الجزء{' '}
                        {toArabicDigits(hit.juz)}
                      </span>
                      <span className="text-[var(--primary)] font-medium">ص {hit.page}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Segmented Navigation Tabs */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--line)] overflow-x-auto">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'surahs', label: 'السور (114)' },
                { id: 'juz', label: 'الأجزاء (30)' },
                {
                  id: 'saved',
                  label: `العلامات والملاحظات (${bookmarks.length + highlights.length})`,
                },
                { id: 'audio', label: `القراء والتحميل (${UNIFIED_RECITERS.length})` },
              ] as Array<{ id: QuranHubTab; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative px-4 py-3 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'text-[var(--primary)] font-bold'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {t.label}
                {tab === t.id && (
                  <span className="absolute bottom-0 right-2 left-2 h-[2px] bg-[var(--primary)] rounded-t-full" />
                )}
              </button>
            ))}
          </div>

          {tab === 'surahs' && (
            <div className="hidden sm:flex items-center gap-1 text-xs pb-1.5">
              {(['all', 'مكية', 'مدنية'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setRevelationFilter(f)}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    revelationFilter === f
                      ? 'bg-[var(--primary-soft)] text-[var(--primary)] font-bold'
                      : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  {f === 'all' ? 'الكل' : f}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* TAB 1: Surahs */}
        {tab === 'surahs' && (
          <section className="space-y-3">
            <div className="text-xs text-[var(--ink-muted)] flex items-center justify-between flex-wrap gap-2">
              <span>
                القارئ النشط للتشغيل والتحميل:{' '}
                <strong className="text-[var(--ink)]">{audioSnap.currentReciter.name}</strong>
              </span>
              <button
                type="button"
                onClick={() => setTab('audio')}
                className="font-bold text-[var(--primary)] hover:underline cursor-pointer"
              >
                تغيير القارئ ({UNIFIED_RECITERS.length} قارئاً) ←
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredSurahs.map((surah) => {
                const isPlayingThis =
                  audioSnap.currentSurah === surah.id &&
                  !audioSnap.isAyahPlayback &&
                  audioSnap.isPlaying;
                const isDownloaded = downloadedSurahIds.has(surah.id);
                const isDownloadingThis = downloadingSurahId === surah.id;

                return (
                  <div
                    key={surah.id}
                    className="group rounded-xl border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--primary)]/45 transition-colors flex items-center justify-between gap-2 p-4"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({
                          name: 'quran-read',
                          initialPage: surah.startPage,
                          isWirdMode: false,
                        })
                      }
                      className="flex-1 flex items-center gap-3.5 text-right min-w-0 cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-lg border border-[var(--line)] bg-[var(--canvas)] flex items-center justify-center shrink-0 font-tajawal font-bold text-sm tabular-nums text-[var(--brass)] group-hover:border-[var(--brass)]/60 transition-colors">
                        {surah.id}
                      </div>
                      <div className="min-w-0">
                        <div className="font-amiri font-bold text-xl leading-tight text-[var(--ink)] truncate">
                          {surah.arabicName}
                        </div>
                        <div className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums truncate">
                          {surah.type} · {surah.verseCount} آية · ص {surah.startPage}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadSurah(surah)}
                        disabled={isDownloadingThis || isDownloaded}
                        title={
                          isDownloaded
                            ? 'السورة محملة محلياً للاستماع دون إنترنت'
                            : 'تحميل السورة للاستماع دون إنترنت'
                        }
                        aria-label={`تحميل سورة ${surah.arabicName}`}
                        className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                          isDownloaded
                            ? 'text-[var(--primary)] bg-[var(--primary-soft)]'
                            : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--primary)]'
                        }`}
                      >
                        {isDownloadingThis ? (
                          <span className="flex items-center text-[10px] font-bold tabular-nums">
                            {Math.round(downloadProgress * 100)}%
                          </span>
                        ) : isDownloaded ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Download className="w-4 h-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePlaySurah(surah)}
                        aria-label={
                          isPlayingThis
                            ? `إيقاف سورة ${surah.arabicName}`
                            : `استماع إلى سورة ${surah.arabicName}`
                        }
                        className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                          isPlayingThis
                            ? 'bg-[var(--primary)] text-white dark:text-[#0B1210]'
                            : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--primary)]'
                        }`}
                      >
                        {isPlayingThis ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4 mr-0.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 2: 30 Juz + Sajda Verses */}
        {tab === 'juz' && (
          <div className="space-y-8">
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {juzList.map((j) => (
                <button
                  key={j.juz}
                  type="button"
                  onClick={() =>
                    onNavigate({
                      name: 'quran-read',
                      initialPage: j.startPage,
                      isWirdMode: false,
                      focusAyah: { surah: j.startSurah, ayah: j.startAyah },
                    })
                  }
                  className="rounded-xl border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--primary)]/45 p-4 flex items-center justify-between text-right transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-lg border border-[var(--line)] bg-[var(--canvas)] flex items-center justify-center font-bold text-sm tabular-nums text-[var(--primary)]">
                      {j.juz}
                    </div>
                    <div>
                      <div className="font-bold text-sm">الجزء {toArabicDigits(j.juz)}</div>
                      <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                        سورة {getSurahNameArabic(j.startSurah)} · آية {toArabicDigits(j.startAyah)}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs tabular-nums text-[var(--ink-muted)]">
                    ص {j.startPage}
                  </span>
                </button>
              ))}
            </section>

            {sajdas.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-tajawal font-bold text-base">
                  مواضع سجدات التلاوة ({sajdas.length})
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                  {sajdas.map((sj) => (
                    <button
                      key={`${sj.surah}-${sj.ayah}`}
                      type="button"
                      onClick={() =>
                        onNavigate({
                          name: 'quran-read',
                          initialPage: sj.page,
                          isWirdMode: false,
                          focusAyah: { surah: sj.surah, ayah: sj.ayah },
                        })
                      }
                      className="rounded-xl border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--brass)]/60 px-3.5 py-3 text-right transition-colors cursor-pointer"
                    >
                      <div className="text-sm font-bold flex items-center justify-between">
                        <span>{sj.surahName}</span>
                        <span className="text-[var(--brass)]">۩</span>
                      </div>
                      <div className="text-xs text-[var(--ink-muted)] mt-1 tabular-nums">
                        آية {toArabicDigits(sj.ayah)} · ص {sj.page}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* TAB 3: Bookmarks & Highlights */}
        {tab === 'saved' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--line)] flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-[var(--brass)]" />
                <h2 className="font-bold text-sm">العلامات المرجعية ({bookmarks.length})</h2>
              </div>
              {bookmarks.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--ink-muted)]">
                  لا توجد علامات محفوظة. اضغط على أيقونة العلامة داخل صفحة القراءة لحفظ موضعك.
                </div>
              ) : (
                <div className="divide-y divide-[var(--line)]">
                  {bookmarks.map((bm) => (
                    <div
                      key={bm.page}
                      className="px-5 py-3.5 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ name: 'quran-read', initialPage: bm.page, isWirdMode: false })
                        }
                        className="flex-1 text-right cursor-pointer"
                      >
                        <div className="font-bold text-sm">سورة {bm.surahName}</div>
                        <div className="text-xs text-[var(--ink-muted)] tabular-nums">
                          صفحة {bm.page} · الجزء {toArabicDigits(bm.juz)}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveBookmark(bm.page)}
                        aria-label="حذف العلامة"
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--line)] flex items-center gap-2">
                <Highlighter className="w-4 h-4 text-[var(--primary)]" />
                <h2 className="font-bold text-sm">
                  الآيات المميزة والملاحظات ({highlights.length})
                </h2>
              </div>
              {highlights.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--ink-muted)]">
                  اضغط على أي آية أثناء القراءة لتظليلها أو إضافة خاطرة وملاحظة.
                </div>
              ) : (
                <div className="divide-y divide-[var(--line)]">
                  {highlights.map((hl) => {
                    const surah = getSurahNameArabic(hl.surahId);
                    const targetPage =
                      hl.page ?? SURAHS_DATA.find((s) => s.id === hl.surahId)?.startPage ?? 1;
                    return (
                      <div
                        key={hl.id}
                        className="px-5 py-3.5 flex items-start justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({
                              name: 'quran-read',
                              initialPage: targetPage,
                              isWirdMode: false,
                              focusAyah: { surah: hl.surahId, ayah: hl.ayahId },
                            })
                          }
                          className="flex-1 text-right cursor-pointer space-y-1"
                        >
                          <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: colorIntToHex(hl.color) }}
                            />
                            <span className="font-bold text-[var(--ink)]">
                              سورة {surah} · آية {toArabicDigits(hl.ayahId)}
                            </span>
                          </div>
                          <p className="font-uthmanic text-base line-clamp-2 text-[var(--ink)]">
                            {hl.selectedText}
                          </p>
                          {hl.note && (
                            <div className="text-xs text-[var(--primary)]">ملاحظة: {hl.note}</div>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveHighlight(hl.id)}
                          aria-label="حذف التظليل"
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-red-500 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 4: Unified 29 Reciters & Downloads */}
        {tab === 'audio' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                جميع القراء الـ {UNIFIED_RECITERS.length} يعملون موحدين لتلاوة{' '}
                <strong className="text-[var(--ink)]">السور الكاملة والآيات الفردية</strong> معاً.
                القراء ذوو العلامة <strong className="text-[var(--brass)]">★</strong> يدعمون تشغيل أي آية مباشرة من ملف السورة المحمّل دون إنترنت بتوقيت دقيق.
              </p>

              <div className="flex items-center gap-1 text-xs">
                {(
                  [
                    { id: 'all', label: `الكل (${UNIFIED_RECITERS.length})` },
                    { id: 'timed', label: 'توقيت دقيق ★' },
                    { id: 'مرتل', label: 'مرتل' },
                    { id: 'مجود', label: 'مجود' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setReciterFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      reciterFilter === f.id
                        ? 'bg-[var(--primary-soft)] text-[var(--primary)] font-bold'
                        : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredReciters.map((reciter: Reciter) => {
                const isActive = audioSnap.currentReciter.id === reciter.id;
                const dlCount = downloadedCounts[reciter.id] ?? 0;
                return (
                  <div
                    key={reciter.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                      isActive
                        ? 'border-[var(--primary)] bg-[var(--primary-soft)]/50'
                        : 'border-[var(--line)] bg-[var(--surface)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-[var(--canvas)] border border-[var(--line)] flex items-center justify-center text-[var(--primary)] shrink-0">
                          <Headphones className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm truncate flex items-center gap-1.5">
                            <span className="truncate">{reciter.name}</span>
                            {reciter.qdcId && (
                              <span
                                className="text-[var(--brass)] shrink-0"
                                title="يدعم تشغيل الآيات من ملف السورة المحمّل دون إنترنت"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums flex items-center gap-1.5 flex-wrap">
                            {reciter.style && <span>{reciter.style}</span>}
                            <span>·</span>
                            <span>
                              {dlCount > 0
                                ? `${dlCount} سورة محملة`
                                : reciter.qdcId
                                ? 'توقيت آيات دون إنترنت'
                                : 'سور + مقاطع آيات'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          audioService.changeReciter(reciter);
                          showToast(`تم اختيار القارئ ${reciter.name}`);
                        }}
                        className={`flex-1 h-9 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-[var(--primary)] text-white dark:text-[#0B1210]'
                            : 'border border-[var(--line)] hover:bg-[var(--surface-muted)]'
                        }`}
                      >
                        {isActive ? 'القارئ النشط' : 'اختيار للاستماع'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate({ name: 'downloaded-surahs', reciter })}
                        className="h-9 px-3 rounded-lg border border-[var(--line)] hover:bg-[var(--surface-muted)] text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>التنزيلات</span>
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Hidden inline loader indicator if downloading in background */}
        {downloadingSurahId !== null && (
          <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 rounded-full border border-[var(--line)] bg-[var(--surface)] shadow-xl px-4 py-2 text-xs font-bold flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--primary)]" />
            <span>
              جاري تحميل سورة {getSurahNameArabic(downloadingSurahId)} (
              {Math.round(downloadProgress * 100)}%)
            </span>
          </div>
        )}
      </main>
    </div>
  );
};
