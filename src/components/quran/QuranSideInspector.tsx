import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  Pause,
  Play,
  Repeat,
  Share2,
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

interface QuranSideInspectorProps {
  ayah: QuranAyah;
  tafsirText: string;
  tafsirLoading: boolean;
  isPlayingThis: boolean;
  isOfflinePlayback?: boolean;
  currentReciterId: string;
  existingHighlights: HighlightModel[];
  repeatCount: number;
  onRepeatCountChange: (count: number) => void;
  onReciterChange: (reciterId: string) => void;
  onTogglePlay: () => void;
  onSaveHighlight: (colorValue: number, note: string) => void;
  onDeleteHighlight: (id: string) => void;
  onCopy: () => void;
  onShare: () => void;
  onClose: () => void;
}

const REPEAT_OPTIONS = [1, 2, 3, 5] as const;

export const QuranSideInspector: React.FC<QuranSideInspectorProps> = ({
  ayah,
  tafsirText,
  tafsirLoading,
  isPlayingThis,
  isOfflinePlayback = false,
  currentReciterId,
  existingHighlights,
  repeatCount,
  onRepeatCountChange,
  onReciterChange,
  onTogglePlay,
  onSaveHighlight,
  onDeleteHighlight,
  onCopy,
  onShare,
  onClose,
}) => {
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

  useEffect(() => {
    const first = existingHighlights[0];
    setSelectedColor(first?.color ?? HIGHLIGHT_SWATCHES[0].value);
    setNote(first?.note ?? '');
  }, [ayah.surahNumber, ayah.numberInSurah, existingHighlights]);

  useEffect(() => {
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
  }, [currentReciterId, ayah.surahNumber, ayah.numberInSurah]);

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
        // Non-QDC reciter: download full surah MP3 + individual ayah clips so offline ayah play works genuinely!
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

  return (
    <div className="flex flex-col h-full bg-[var(--surface)] text-[var(--ink)]">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[var(--brass)]">تفاصيل الآية</div>
          <h2 className="font-tajawal font-bold text-base truncate">
            سورة {ayah.surahName} · الآية {toArabicDigits(ayah.numberInSurah)}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق لوحة التفسير"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
        {/* Verbatim Ayah */}
        <div className="p-4 rounded-xl bg-[var(--canvas)] border border-[var(--line)]">
          <p className="font-uthmanic text-xl leading-[2.05] text-right text-[var(--ink)]">
            {ayah.text}
            <AyahMarker number={ayah.numberInSurah} color="var(--brass)" />
          </p>
          <div className="mt-3 pt-2.5 border-t border-[var(--line)] flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <span className="tabular-nums">
              الجزء {toArabicDigits(ayah.juz)} · ص {toArabicDigits(ayah.page)}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleCopy}
                className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1 hover:bg-[var(--surface-muted)] text-[var(--ink)] cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[var(--primary)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>نسخ</span>
              </button>
              <button
                type="button"
                onClick={onShare}
                className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1 hover:bg-[var(--surface-muted)] text-[var(--ink)] cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>مشاركة</span>
              </button>
            </div>
          </div>
        </div>

        {/* Audio, Unified 29 Reciters & Offline Surah Playback */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-[var(--ink-muted)]">
              الاستماع والتكرار ({toArabicDigits(UNIFIED_RECITERS.length)} قارئاً)
            </h3>
            {(offlineState || (isPlayingThis && isOfflinePlayback)) && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--primary)]">
                <CheckCircle2 className="w-3 h-3" />
                متاح بدون إنترنت
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className="h-10 px-4 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] text-sm font-bold inline-flex items-center gap-2 hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap"
            >
              {isPlayingThis ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlayingThis ? 'إيقاف' : 'استماع للآية'}</span>
            </button>
            <select
              value={currentReciterId}
              onChange={(e) => onReciterChange(e.target.value)}
              aria-label="اختيار القارئ"
              className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--primary)]"
            >
              {UNIFIED_RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                  {r.qdcId ? ' ★' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Download Full Surah for Offline Ayah Listening */}
          <div className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-3 space-y-2">
            {offlineState === 'surah-slice' ? (
              <div className="flex items-center gap-2 text-xs text-[var(--primary)] font-medium">
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                <span>
                  سورة {ayah.surahName} محمّلة مع توقيت الآيات — تعمل هذه الآية دون إنترنت.
                </span>
              </div>
            ) : offlineState === 'ayah-clip' && surahDownloaded ? (
              <div className="flex items-center gap-2 text-xs text-[var(--primary)] font-medium">
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                <span>هذه الآية والسورة محمّلتان محلياً وتعملان دون إنترنت.</span>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--ink-muted)] leading-snug">
                    {reciter.qdcId
                      ? `حمّل سورة ${ayah.surahName} مرة واحدة للاستماع لأي آية فيها دون إنترنت`
                      : `حمّل سورة ${ayah.surahName} ومقاطع آياتها للاستماع دون إنترنت`}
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
                        <span className="tabular-nums">{Math.round(downloadProgress * 100)}%</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>تحميل السورة</span>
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
                  className={`h-7 px-2.5 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer ${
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
        </section>

        {/* Verbatim Tafsir al-Muyassar */}
        <section className="space-y-2 border-t border-[var(--line)] pt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--ink)]">التفسير الميسر</h3>
            <span className="text-[11px] text-[var(--ink-muted)]">مجمع الملك فهد</span>
          </div>
          {tafsirLoading ? (
            <p className="text-sm text-[var(--ink-muted)]">جاري تحميل التفسير...</p>
          ) : (
            <p className="text-sm sm:text-[15px] leading-[1.95] text-[var(--ink)]">{tafsirText}</p>
          )}
        </section>

        {/* Highlight & Personal Note */}
        <section className="space-y-3 border-t border-[var(--line)] pt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--ink)]">تظليل وملاحظة</h3>
            {existingPrimary && (
              <button
                type="button"
                onClick={() => onDeleteHighlight(existingPrimary.id)}
                className="text-xs text-red-600 dark:text-red-400 inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                حذف
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {HIGHLIGHT_SWATCHES.map((sw) => {
              const active = selectedColor === sw.value;
              return (
                <button
                  key={sw.value}
                  type="button"
                  onClick={() => setSelectedColor(sw.value)}
                  aria-label={sw.name}
                  title={sw.name}
                  className={`w-8 h-8 rounded-full transition-transform cursor-pointer flex items-center justify-center ${
                    active ? 'ring-2 ring-offset-2 ring-[var(--primary)] scale-105' : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: colorIntToHex(sw.value) }}
                >
                  {active && <Check className="w-4 h-4 text-white drop-shadow" />}
                </button>
              );
            })}
          </div>

          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="أضف خاطرة أو فائدة أو ملاحظة حفظ لهذه الآية..."
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--primary)] resize-none"
          />

          <button
            type="button"
            onClick={() => onSaveHighlight(selectedColor, note.trim())}
            className="w-full h-10 rounded-xl border border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--primary-soft)] font-bold text-sm transition-colors cursor-pointer"
          >
            {existingPrimary ? 'تحديث التظليل والملاحظة' : 'حفظ التظليل والملاحظة'}
          </button>
        </section>
      </div>
    </div>
  );
};
