import React, { useEffect, useState } from 'react';
import { CheckCircle2, CloudOff, Loader2, Pause, Play, Trash2 } from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { getSurahNameArabic } from '../data/surahsData';
import { audioService, downloadService } from '../services/audioService';
import { Reciter } from '../types/models';
import { useToast } from '../context/ToastContext';

interface DownloadedSurahsScreenProps {
  reciter: Reciter;
  onBack: () => void;
}

export const DownloadedSurahsScreen: React.FC<DownloadedSurahsScreenProps> = ({
  reciter,
  onBack,
}) => {
  const { showToast } = useToast();
  const [surahIds, setSurahIds] = useState<number[]>([]);
  const [timingReadyMap, setTimingReadyMap] = useState<Record<number, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [audioSnap, setAudioSnap] = useState(() => audioService.getSnapshot());

  const loadDownloads = async () => {
    setIsLoading(true);
    const ids = await downloadService.getDownloadedSurahsForReciter(reciter.id);
    setSurahIds(ids);
    const statusMap: Record<number, boolean> = {};
    await Promise.all(
      ids.map(async (id) => {
        const [hasTimings, cachedCount] = await Promise.all([
          downloadService.hasSurahTimings(reciter.id, id),
          downloadService.getCachedAyahCount(reciter.id, id),
        ]);
        statusMap[id] = hasTimings || cachedCount > 0;
      })
    );
    setTimingReadyMap(statusMap);
    setIsLoading(false);
  };

  useEffect(() => {
    void loadDownloads();
    return audioService.subscribe(() => setAudioSnap(audioService.getSnapshot()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reciter.id]);

  const handleTogglePlay = async (surahId: number, idx: number) => {
    const isCurrent =
      audioSnap.currentSurah === surahId &&
      audioSnap.currentReciter.id === reciter.id &&
      !audioSnap.isAyahPlayback;
    if (isCurrent) {
      if (audioSnap.isPlaying) audioService.pause();
      else audioService.resume();
      return;
    }
    try {
      showToast(`جاري تشغيل سورة ${getSurahNameArabic(surahId)}...`);
      await audioService.playDownloadedPlaylist(reciter, surahIds, idx);
    } catch {
      showToast('تعذر تشغيل السورة', true);
    }
  };

  const handleDelete = async (surahId: number) => {
    await downloadService.deleteSurah(reciter.id, surahId);
    showToast('تم حذف السورة المحملة');
    void loadDownloads();
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] pb-28 lg:pb-16">
      <AppBar title={reciter.name} subtitle="السور المحملة محلياً" onBack={onBack} />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5">
        {isLoading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="w-7 h-7 animate-spin text-[var(--primary)]" />
          </div>
        ) : surahIds.length === 0 ? (
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] py-16 text-center space-y-3 px-6">
            <CloudOff className="w-10 h-10 mx-auto text-[var(--ink-muted)] opacity-50" />
            <p className="text-sm text-[var(--ink-muted)]">
              لا توجد تنزيلات لهذا القارئ بعد. يمكنك تحميل أي سورة مباشرة من قائمة السور أو من داخل صفحة الآية.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {surahIds.map((surahId, idx) => {
              const isThisPlaying =
                audioSnap.isPlaying &&
                !audioSnap.isAyahPlayback &&
                audioSnap.currentSurah === surahId &&
                audioSnap.currentReciter.id === reciter.id;
              const ayahOffline = timingReadyMap[surahId];
              return (
                <div
                  key={surahId}
                  onClick={() => handleTogglePlay(surahId, idx)}
                  className="rounded-xl border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--primary)]/45 px-4 py-3.5 flex items-center gap-3 transition-colors cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-lg bg-[var(--canvas)] border border-[var(--line)] text-[var(--brass)] font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                    {surahId}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-amiri font-bold text-xl leading-tight">
                      سورة {getSurahNameArabic(surahId)}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] flex items-center gap-1 mt-0.5">
                      {ayahOffline ? (
                        <span className="inline-flex items-center gap-1 text-[var(--primary)] font-medium">
                          <CheckCircle2 className="w-3 h-3" />
                          جاهز للاستماع آية بآية دون إنترنت
                        </span>
                      ) : (
                        <span>جاهز للاستماع للسورة كاملة دون إنترنت</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(surahId);
                    }}
                    aria-label="حذف"
                    className="p-2 text-[var(--ink-muted)] hover:text-red-500 rounded-full cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="w-9 h-9 rounded-full bg-[var(--primary)] text-white dark:text-[#0B1210] flex items-center justify-center shrink-0">
                    {isThisPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 fill-current mr-0.5" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
