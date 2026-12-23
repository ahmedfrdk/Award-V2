import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpenText,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Headphones,
  Highlighter,
  Loader2,
  Pause,
  Play,
  Repeat,
  Share2,
  StickyNote,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { HighlightModel, QuranAyah } from '../../types/models';
import { downloadService, getReciterById, UNIFIED_RECITERS } from '../../services/audioService';
import { getSurahById } from '../../data/surahsData';
import { HIGHLIGHT_SWATCHES } from '../../services/wirdService';
import { colorIntToHex, toArabicDigits } from '../../utils/arabic';
import { AyahMarker } from './AyahMarker';

export type AyahMenuView = 'menu' | 'tafsir' | 'audio' | 'highlight' | 'note';

interface AyahActionMenuProps {
  ayah: QuranAyah;
  tafsirText: string;
  tafsirLoading: boolean;
  isPlayingThis: boolean;
  isOfflinePlayback?: boolean;
  currentReciterId: string;
  existingHighlights: HighlightModel[];
  repeatCount: number;
  isPageBookmarked: boolean;
  onRepeatCountChange: (count: number) => void;
  onReciterChange: (reciterId: string) => void;
  onTogglePlay: () => void;
  onToggleBookmark: () => void;
  onSaveHighlight: (colorValue: number, note: string) => void;
  onDeleteHighlight: (id: string) => void;
  onCopy: () => void;
  onShare: () => void;
  onClose: () => void;
}

const REPEAT_OPTIONS = [1, 2, 3, 5] as const;

/**
 * Organized Ayah Action Menu:
 * Opens cleanly on ayah tap with focused choices (تفسير، استماع، تظليل، ملاحظة، علامة، نسخ ومشاركة)
 * instead of dumping every panel at once. Selecting any choice navigates smoothly inside the same sheet.
 */
export const AyahActionMenu: React.FC<AyahActionMenuProps> = ({
  ayah,
  tafsirText,
  tafsirLoading,
  isPlayingThis,
  isOfflinePlayback = false,
  currentReciterId,
  existingHighlights,
  repeatCount,
  isPageBookmarked,
  onRepeatCountChange,
  onReciterChange,
  onTogglePlay,
  onToggleBookmark,
  onSaveHighlight,
  onDeleteHighlight,
  onCopy,
  onShare,
  onClose,
}) => {
  const [view, setView] = useState<AyahMenuView>('menu');
  const existingPrimary = existingHighlights[0];
  const [selectedColor, setSelectedColor] = useState<number>(
    existingPrimary?.color ?? HIGHLIGHT_SWATCHES[0].value
  );
  const [note, setNote] = useState<string>(existingPrimary?.note ?? '');
  const [copied, setCopied] = useState(false);

  // Offline download status for this reciter + surah
  const [offlineState, setOfflineState] = useState<'surah-slice' | 'ayah-clip' | null>(null);
  const [surahDownloaded, setSurahDownloaded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const reciter = getReciterById(currentReciterId);
  const surahMeta = getSurahById(ayah.surahNumber);

  // Reset to main menu cleanly when switching to a different ayah
  useEffect(() => {
    setView('menu');
    const first = existingHighlights[0];
    setSelectedColor(first?.color ?? HIGHLIGHT_SWATCHES[0].value);
    setNote(first?.note ?? '');
  }, [ayah.surahNumber, ayah.numberInSurah, existingHighlights]);

  useEffect(() => {
    if (view !== 'audio') return;
    let active = true;
    const refresh = async () => {
      const [ready, fullDl] = await Promise.all([
        downloadService.isOfflineAyahReady(currentReciterId, ayah.surahNumber, ayah.numberInSurah),
        downloadService.isSurahDownloaded(currentReciterId, ayah.surahNumber),
      ]);
      if (!active) return;
      setOfflineState(ready);
      setSurahDownloaded(fullDl);
    };
    void refresh();
    const unsub = downloadService.subscribe(() => void refresh());
    return () => {
      active = false;
      unsub();
    };
  }, [view, currentReciterId, ayah.surahNumber, ayah.numberInSurah]);

  const handleDownloadForOffline = async () => {
    if (downloading) return;
    setDownloading(true);
    setDownloadProgress(0);
    setDownloadError(null);
    try {
      if (reciter.qdcId) {
        await downloadService.downloadSurah(reciter, ayah.surahNumber, (p) =>
          setDownloadProgress(p)
        );
      } else {
        await downloadService.downloadSurah(reciter, ayah.surahNumber, (p) =>
          setDownloadProgress(p * 0.45)
        );
        await downloadService.downloadSurahAyahsOffline(
          reciter,
          ayah.surahNumber,
          surahMeta.verseCount,
          (p) => setDownloadProgress(0.45 + p * 0.55)
        );
      }
    } catch {
      setDownloadError('تعذر التحميل. تحقق من الاتصال بالإنترنت.');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopy = () => {
    onCopy();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const viewTitle: Record<AyahMenuView, string> = {
    menu: `سورة ${ayah.surahName} · الآية ${toArabicDigits(ayah.numberInSurah)}`,
    tafsir: 'التفسير الميسر',
    audio: 'استماع بصوت الشيخ',
    highlight: 'تظليل الآية',
    note: 'ملاحظة وتدبّر',
  };

  return (
    <div className="flex flex-col max-h-[84vh] bg-[var(--surface)] text-[var(--ink)]">
      {/* Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--line)] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {view !== 'menu' && (
            <button
              type="button"
              onClick={() => setView('menu')}
              aria-label="العودة للقائمة"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-pointer shrink-0"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          <div className="min-w-0">
            <h2 className="font-tajawal font-bold text-sm sm:text-base truncate leading-tight">
              {viewTitle[view]}
            </h2>
            <p className="text-[11px] text-[var(--ink-muted)] tabular-nums truncate mt-0.5">
              {view === 'menu'
                ? `الجزء ${toArabicDigits(ayah.juz)} · صفحة ${toArabicDigits(ayah.page)}`
                : `سورة ${ayah.surahName} · الآية ${toArabicDigits(ayah.numberInSurah)}`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق القائمة"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
        {/* MAIN MENU VIEW — Crisp, organized choices */}
        {view === 'menu' && (
          <>
            {/* Compact Ayah Preview */}
            <div className="px-3.5 py-2.5 rounded-xl bg-[var(--canvas)] border border-[var(--line)]">
              <p className="font-uthmanic text-lg leading-[1.9] text-right text-[var(--ink)] line-clamp-2">
                {ayah.text}
                <AyahMarker number={ayah.numberInSurah} color="var(--brass)" />
              </p>
            </div>

            {/* Organized Action Choices */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setView('tafsir')}
                className="flex flex-col items-start gap-2 rounded-xl border border-[var(--line)] bg-[var(--canvas)] hover:border-[var(--primary)]/50 hover:bg-[var(--primary-soft)]/40 p-3.5 text-right transition-colors cursor-pointer"
              >
                <span className="w-9 h-9 rounded-lg bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center">
                  <BookOpenText className="w-4 h-4" />
                </span>
                <div className="min-w-0 w-full">
                  <div className="text-sm font-bold text-[var(--ink)]">التفسير الميسر</div>
                  <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">
                    عرض معنى الآية
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setView('audio')}
                className="flex flex-col items-start gap-2 rounded-xl border border-[var(--line)] bg-[var(--canvas)] hover:border-[var(--primary)]/50 hover:bg-[var(--primary-soft)]/40 p-3.5 text-right transition-colors cursor-pointer"
              >
                <span className="w-9 h-9 rounded-lg bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center">
                  {isPlayingThis ? <Pause className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}
                </span>
                <div className="min-w-0 w-full">
                  <div className="text-sm font-bold text-[var(--ink)]">
                    {isPlayingThis ? 'يتلو الآن...' : 'استماع بصوت الشيخ'}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">
                    {reciter.name}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setView('highlight')}
                className="flex flex-col items-start gap-2 rounded-xl border border-[var(--line)] bg-[var(--canvas)] hover:border-[var(--brass)]/60 hover:bg-[var(--brass-soft)]/50 p-3.5 text-right transition-colors cursor-pointer"
              >
                <span
                  className="w-9 h-9 rounded-lg flex items-center justify-center"
                  style={{
                    backgroundColor: existingPrimary
                      ? `${colorIntToHex(existingPrimary.color)}28`
                      : 'var(--brass-soft)',
                    color: existingPrimary ? colorIntToHex(existingPrimary.color) : 'var(--brass)',
                  }}
                >
                  <Highlighter className="w-4 h-4" />
                </span>
                <div className="min-w-0 w-full">
                  <div className="text-sm font-bold text-[var(--ink)]">
                    {existingPrimary ? 'تعديل التظليل' : 'تظليل الآية'}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">
                    {existingPrimary ? 'الآية مظللة حالياً' : 'اختر لون التمييز'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setView('note')}
                className="flex flex-col items-start gap-2 rounded-xl border border-[var(--line)] bg-[var(--canvas)] hover:border-[var(--brass)]/60 hover:bg-[var(--brass-soft)]/50 p-3.5 text-right transition-colors cursor-pointer"
              >
                <span className="w-9 h-9 rounded-lg bg-[var(--brass-soft)] text-[var(--brass)] flex items-center justify-center">
                  <StickyNote className="w-4 h-4" />
                </span>
                <div className="min-w-0 w-full">
                  <div className="text-sm font-bold text-[var(--ink)]">ملاحظة وتدبّر</div>
                  <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">
                    {existingPrimary?.note ? 'تعديل الملاحظة' : 'أضف خاطرة أو فائدة'}
                  </div>
                </div>
              </button>
            </div>

            {/* Quiet Quick Utilities Row */}
            <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onToggleBookmark}
                className={`flex-1 h-9 px-2.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  isPageBookmarked
                    ? 'bg-[var(--brass-soft)] text-[var(--brass)] font-bold'
                    : 'hover:bg-[var(--surface-muted)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isPageBookmarked ? 'fill-current' : ''}`} />
                <span>{isPageBookmarked ? 'الصفحة محفوظة' : 'حفظ علامة'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="flex-1 h-9 px-2.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[var(--surface-muted)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[var(--primary)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
              </button>

              <button
                type="button"
                onClick={onShare}
                className="flex-1 h-9 px-2.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[var(--surface-muted)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>مشاركة</span>
              </button>
            </div>
          </>
        )}

        {/* FOCUSED TAFSIR VIEW */}
        {view === 'tafsir' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[var(--canvas)] border border-[var(--line)]">
              <p className="font-uthmanic text-xl leading-[2.05] text-right text-[var(--ink)]">
                {ayah.text}
                <AyahMarker number={ayah.numberInSurah} color="var(--brass)" />
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                <span className="font-bold text-[var(--ink)]">التفسير الميسر</span>
                <span>مجمع الملك فهد</span>
              </div>
              {tafsirLoading ? (
                <p className="text-sm text-[var(--ink-muted)] py-4">جاري تحميل التفسير...</p>
              ) : (
                <p className="text-[15px] leading-[2] text-[var(--ink)]">{tafsirText}</p>
              )}
            </div>

            <div className="pt-2 border-t border-[var(--line)] flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex-1 h-9 rounded-lg border border-[var(--line)] hover:bg-[var(--surface-muted)] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[var(--primary)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? 'تم النسخ' : 'نسخ الآية'}</span>
              </button>
              <button
                type="button"
                onClick={onShare}
                className="flex-1 h-9 rounded-lg border border-[var(--line)] hover:bg-[var(--surface-muted)] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>مشاركة</span>
              </button>
            </div>
          </div>
        )}

        {/* FOCUSED AUDIO & RECITER VIEW */}
        {view === 'audio' && (
          <div className="space-y-4">
            <div className="px-3.5 py-2.5 rounded-xl bg-[var(--canvas)] border border-[var(--line)]">
              <p className="font-uthmanic text-lg leading-[1.9] text-right text-[var(--ink)] line-clamp-2">
                {ayah.text}
                <AyahMarker number={ayah.numberInSurah} color="var(--brass)" />
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onTogglePlay}
                className="h-11 px-5 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] text-sm font-bold inline-flex items-center gap-2 hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap"
              >
                {isPlayingThis ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlayingThis ? 'إيقاف' : 'تشغيل الآية'}</span>
              </button>

              <select
                value={currentReciterId}
                onChange={(e) => onReciterChange(e.target.value)}
                aria-label="اختيار القارئ"
                className="flex-1 min-w-0 h-11 px-3 rounded-xl border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--primary)]"
              >
                {UNIFIED_RECITERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                    {r.qdcId ? ' ★' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[var(--ink-muted)]">
                <Repeat className="w-3.5 h-3.5" />
                عدد مرات التكرار:
              </span>
              <div className="flex items-center gap-1">
                {REPEAT_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onRepeatCountChange(opt)}
                    className={`h-8 px-2.5 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                      repeatCount === opt
                        ? 'bg-[var(--primary-soft)] text-[var(--primary)] border border-[var(--primary)]/30'
                        : 'border border-[var(--line)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    {opt}×
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-3 space-y-2">
              {(offlineState === 'surah-slice' ||
                (offlineState === 'ayah-clip' && surahDownloaded) ||
                (isPlayingThis && isOfflinePlayback)) ? (
                <div className="flex items-center gap-2 text-xs text-[var(--primary)] font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    سورة {ayah.surahName} متاحة محلياً — تعمل هذه الآية دون إنترنت.
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--ink-muted)] leading-snug inline-flex items-center gap-1.5">
                      <WifiOff className="w-3.5 h-3.5 shrink-0" />
                      <span>حمّل سورة {ayah.surahName} للاستماع دون إنترنت</span>
                    </span>
                    <button
                      type="button"
                      disabled={downloading}
                      onClick={handleDownloadForOffline}
                      className="h-8 px-3 rounded-lg border border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--primary-soft)] text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      {downloading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span className="tabular-nums">
                            {Math.round(downloadProgress * 100)}%
                          </span>
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" />
                          <span>تحميل</span>
                        </>
                      )}
                    </button>
                  </div>
                  {downloading && (
                    <div className="h-1.5 w-full rounded-full bg-[var(--line)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--primary)] transition-all duration-150"
                        style={{ width: `${Math.max(4, Math.round(downloadProgress * 100))}%` }}
                      />
                    </div>
                  )}
                  {downloadError && <p className="text-[11px] text-red-600">{downloadError}</p>}
                </>
              )}
            </div>
          </div>
        )}

        {/* FOCUSED HIGHLIGHT VIEW */}
        {view === 'highlight' && (
          <div className="space-y-4">
            <div
              className="p-4 rounded-xl border border-[var(--line)] transition-colors"
              style={{ backgroundColor: `${colorIntToHex(selectedColor)}24` }}
            >
              <p className="font-uthmanic text-xl leading-[2.05] text-right text-[var(--ink)]">
                {ayah.text}
                <AyahMarker number={ayah.numberInSurah} color="var(--brass)" />
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold text-[var(--ink-muted)]">اختر لون التظليل</div>
              <div className="flex items-center justify-between gap-2">
                {HIGHLIGHT_SWATCHES.map((sw) => {
                  const active = selectedColor === sw.value;
                  return (
                    <button
                      key={sw.value}
                      type="button"
                      onClick={() => setSelectedColor(sw.value)}
                      aria-label={sw.name}
                      title={sw.name}
                      className={`w-10 h-10 rounded-full transition-transform cursor-pointer flex items-center justify-center ${
                        active
                          ? 'ring-2 ring-offset-2 ring-[var(--primary)] scale-110'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: colorIntToHex(sw.value) }}
                    >
                      {active && <Check className="w-4 h-4 text-white drop-shadow" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onSaveHighlight(selectedColor, note.trim());
                  onClose();
                }}
                className="flex-1 h-10 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] font-bold text-sm hover:opacity-90 cursor-pointer"
              >
                {existingPrimary ? 'تحديث التظليل' : 'حفظ التظليل'}
              </button>
              {existingPrimary && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteHighlight(existingPrimary.id);
                    onClose();
                  }}
                  aria-label="حذف التظليل"
                  className="h-10 px-4 rounded-xl border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>حذف</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* FOCUSED NOTE VIEW */}
        {view === 'note' && (
          <div className="space-y-4">
            <div className="px-3.5 py-2.5 rounded-xl bg-[var(--canvas)] border border-[var(--line)]">
              <p className="font-uthmanic text-lg leading-[1.9] text-right text-[var(--ink)] line-clamp-2">
                {ayah.text}
                <AyahMarker number={ayah.numberInSurah} color="var(--brass)" />
              </p>
            </div>

            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              autoFocus
              placeholder="اكتب خاطرة أو تدبّراً أو ملاحظة حفظ لهذه الآية..."
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--primary)] resize-none leading-relaxed"
            />

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {HIGHLIGHT_SWATCHES.map((sw) => {
                  const active = selectedColor === sw.value;
                  return (
                    <button
                      key={sw.value}
                      type="button"
                      onClick={() => setSelectedColor(sw.value)}
                      aria-label={sw.name}
                      className={`w-7 h-7 rounded-full cursor-pointer flex items-center justify-center ${
                        active ? 'ring-2 ring-offset-1 ring-[var(--primary)]' : 'opacity-75'
                      }`}
                      style={{ backgroundColor: colorIntToHex(sw.value) }}
                    >
                      {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                    </button>
                  );
                })}
              </div>
              {existingPrimary && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteHighlight(existingPrimary.id);
                    onClose();
                  }}
                  className="text-xs text-red-600 dark:text-red-400 inline-flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onSaveHighlight(selectedColor, note.trim());
                onClose();
              }}
              className="w-full h-10 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] font-bold text-sm hover:opacity-90 cursor-pointer"
            >
              {existingPrimary?.note ? 'تحديث الملاحظة' : 'حفظ الملاحظة'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
