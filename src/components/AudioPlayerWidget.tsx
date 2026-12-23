import React, { useEffect, useState } from 'react';
import {
  HardDrive,
  Loader2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import { audioService, AudioStateSnapshot } from '../services/audioService';
import { getSurahNameArabic } from '../data/surahsData';
import { formatDuration, toArabicDigits } from '../utils/arabic';

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5] as const;

export const AudioPlayerWidget: React.FC = () => {
  const [snap, setSnap] = useState<AudioStateSnapshot>(() => audioService.getSnapshot());

  useEffect(() => {
    return audioService.subscribe(() => {
      setSnap(audioService.getSnapshot());
    });
  }, []);

  if (!snap.showPlayer || snap.currentSurah === null) {
    return null;
  }

  const surahName = getSurahNameArabic(snap.currentSurah);
  const progressMax = snap.duration > 0 ? snap.duration : 1;
  const progressVal = Math.min(snap.position, progressMax);

  const cycleRate = () => {
    const idx = PLAYBACK_RATES.indexOf(snap.playbackRate as (typeof PLAYBACK_RATES)[number]);
    const next = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    audioService.setPlaybackRate(next);
  };

  return (
    <div
      className="fixed bottom-16 lg:bottom-0 left-0 right-0 z-[55] border-t border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-md shadow-lg"
      role="region"
      aria-label="مشغل التلاوة"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5">
        {/* Track Info */}
        <div className="flex items-center justify-between sm:justify-start gap-3 min-w-0 sm:w-64 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center shrink-0">
              <Volume2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-tajawal font-bold text-sm text-[var(--ink)] flex items-center gap-1.5 min-w-0">
                <span className="truncate">
                  سورة {surahName}
                  {snap.isAyahPlayback && snap.currentAyah !== null
                    ? ` · آية ${toArabicDigits(snap.currentAyah)}`
                    : ''}
                </span>
                {snap.isOfflineSource && (
                  <span
                    className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[var(--primary)] bg-[var(--primary-soft)] px-1.5 py-0.5 rounded shrink-0"
                    title="يعمل من التنزيلات المحلية دون إنترنت"
                  >
                    <HardDrive className="w-2.5 h-2.5" />
                    <span>محلي</span>
                  </span>
                )}
              </div>
              <div className="font-tajawal text-xs text-[var(--ink-muted)] truncate">
                {snap.currentReciter.name}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => audioService.stop()}
            aria-label="إغلاق المشغل"
            className="sm:hidden p-2 rounded-full text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Transport & Progress */}
        <div className="flex-1 flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => audioService.playPrevious()}
              aria-label={snap.isAyahPlayback ? 'الآية السابقة' : 'السورة السابقة'}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (snap.isPlaying) {
                  audioService.pause();
                } else {
                  audioService.resume();
                }
              }}
              aria-label={snap.isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              className="w-10 h-10 rounded-full bg-[var(--primary)] text-white dark:text-[#0B1210] flex items-center justify-center hover:opacity-90 transition-opacity cursor-pointer"
            >
              {snap.isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : snap.isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current mr-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => audioService.playNext()}
              aria-label={snap.isAyahPlayback ? 'الآية التالية' : 'السورة التالية'}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 flex items-center gap-2 min-w-0" dir="ltr">
            <span className="text-[11px] text-[var(--ink-muted)] tabular-nums w-10 text-left shrink-0">
              {formatDuration(snap.position)}
            </span>
            <input
              type="range"
              min={0}
              max={progressMax}
              step={0.5}
              value={progressVal}
              aria-label="موضع التلاوة"
              onChange={(e) => audioService.seek(Number(e.target.value))}
              className="flex-1 h-1.5 rounded-full appearance-none bg-[var(--line)] accent-[var(--primary)] cursor-pointer"
            />
            <span className="text-[11px] text-[var(--ink-muted)] tabular-nums w-10 text-right shrink-0">
              {formatDuration(snap.duration)}
            </span>
          </div>
        </div>

        {/* Speed & Close */}
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={cycleRate}
            aria-label="سرعة التلاوة"
            className="h-8 px-2.5 rounded-md border border-[var(--line)] text-xs font-semibold tabular-nums text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer whitespace-nowrap"
          >
            {snap.playbackRate}×
          </button>
          <button
            type="button"
            onClick={() => audioService.stop()}
            aria-label="إغلاق المشغل"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {snap.error && (
        <div className="text-center text-xs text-red-600 dark:text-red-400 pb-2 px-4">
          {snap.error}
        </div>
      )}
    </div>
  );
};
