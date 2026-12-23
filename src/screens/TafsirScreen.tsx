import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { quranService } from '../services/quranService';
import { tafsirService } from '../services/tafsirService';
import { toArabicDigits } from '../utils/arabic';

interface TafsirScreenProps {
  surahNumber: number;
  surahName: string;
  filterPageNumber?: number;
  onBack: () => void;
}

interface TafsirRow {
  ayah: number;
  ayahText: string;
  tafsirText: string;
}

export const TafsirScreen: React.FC<TafsirScreenProps> = ({
  surahNumber,
  surahName,
  filterPageNumber,
  onBack,
}) => {
  const [rows, setRows] = useState<TafsirRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);

    Promise.all([tafsirService.loadTafsir(), quranService.getSurahAyahs(surahNumber)])
      .then(([, ayahs]) => {
        if (!active) return;
        const filtered = filterPageNumber
          ? ayahs.filter((a) => a.page === filterPageNumber)
          : ayahs;
        setRows(
          filtered.map((a) => ({
            ayah: a.numberInSurah,
            ayahText: a.rawText ?? a.text,
            tafsirText: tafsirService.getTafsir(surahNumber, a.numberInSurah),
          }))
        );
        setIsLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('خطأ في تحميل التفسير');
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [surahNumber, filterPageNumber]);

  const title = filterPageNumber ? `تفسير الصفحة ${filterPageNumber}` : `تفسير سورة ${surahName}`;

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] pb-24 lg:pb-14">
      <AppBar title={title} subtitle="التفسير الميسر" onBack={onBack} />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5">
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-7 h-7 animate-spin text-[var(--primary)]" />
          </div>
        ) : error ? (
          <div className="text-center py-24 text-red-600 font-bold text-sm">{error}</div>
        ) : rows.length === 0 ? (
          <div className="text-center py-24 text-[var(--ink-muted)] text-sm">
            لا توجد بيانات لهذا الجزء
          </div>
        ) : (
          <div className="space-y-4">
            {rows.map((item) => (
              <article
                key={item.ayah}
                className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 space-y-3"
              >
                <div className="text-xs font-bold text-[var(--brass)] tabular-nums">
                  الآية {toArabicDigits(item.ayah)}
                </div>
                <p className="font-uthmanic text-2xl leading-[2.1] text-right">
                  {item.ayahText}
                </p>
                <p className="pt-3 border-t border-[var(--line)] text-sm sm:text-[15px] leading-[1.95] text-[var(--ink-muted)]">
                  {item.tafsirText}
                </p>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
