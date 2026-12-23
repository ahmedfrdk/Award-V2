import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, Search, X } from 'lucide-react';
import { QuranBookmark } from '../../types/models';
import { SURAHS_DATA, getSurahNameArabic } from '../../data/surahsData';
import { JuzStartEntry, TOTAL_QURAN_PAGES } from '../../utils/quranLogic';
import { normalizeArabic, toArabicDigits } from '../../utils/arabic';

interface QuranJumpDrawerProps {
  open: boolean;
  currentPage: number;
  juzList: JuzStartEntry[];
  bookmarks: QuranBookmark[];
  onJump: (page: number) => void;
  onClose: () => void;
}

type JumpTab = 'surah' | 'juz' | 'bookmarks';

export const QuranJumpDrawer: React.FC<QuranJumpDrawerProps> = ({
  open,
  currentPage,
  juzList,
  bookmarks,
  onJump,
  onClose,
}) => {
  const [tab, setTab] = useState<JumpTab>('surah');
  const [query, setQuery] = useState('');
  const [sliderPage, setSliderPage] = useState(currentPage);
  const [pageInput, setPageInput] = useState(String(currentPage));

  useEffect(() => {
    if (open) {
      setSliderPage(currentPage);
      setPageInput(String(currentPage));
    }
  }, [open, currentPage]);

  const handleJumpPage = (rawPage: number) => {
    const safe = Math.max(1, Math.min(TOTAL_QURAN_PAGES, Math.round(rawPage)));
    onJump(safe);
    onClose();
  };

  const filteredSurahs = useMemo(() => {
    const q = normalizeArabic(query);
    if (!q) return SURAHS_DATA;
    return SURAHS_DATA.filter(
      (s) =>
        normalizeArabic(s.arabicName).includes(q) ||
        s.englishName.toLowerCase().includes(query.trim().toLowerCase()) ||
        String(s.id) === query.trim()
    );
  }, [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-start bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-sm h-full bg-[var(--surface)] text-[var(--ink)] border-l border-[var(--line)] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between">
          <h2 className="font-tajawal font-bold text-base">الانتقال السريع</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Page Slider + Direct Number Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = parseInt(pageInput, 10);
            handleJumpPage(Number.isFinite(parsed) ? parsed : sliderPage);
          }}
          className="px-5 py-4 border-b border-[var(--line)] space-y-2.5"
        >
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span>الانتقال المباشر إلى صفحة</span>
            <span className="font-bold text-[var(--ink)] tabular-nums">
              {toArabicDigits(sliderPage)} / {toArabicDigits(TOTAL_QURAN_PAGES)}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={TOTAL_QURAN_PAGES}
            value={sliderPage}
            onChange={(e) => {
              const val = Number(e.target.value);
              setSliderPage(val);
              setPageInput(String(val));
            }}
            className="w-full accent-[var(--primary)] cursor-pointer"
          />
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={TOTAL_QURAN_PAGES}
              inputMode="numeric"
              aria-label="رقم الصفحة"
              value={pageInput}
              onChange={(e) => {
                setPageInput(e.target.value);
                const parsed = parseInt(e.target.value, 10);
                if (Number.isFinite(parsed) && parsed >= 1 && parsed <= TOTAL_QURAN_PAGES) {
                  setSliderPage(parsed);
                }
              }}
              className="w-24 h-8 px-2.5 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-xs font-bold tabular-nums text-center focus:outline-none focus:border-[var(--primary)]"
            />
            <button
              type="submit"
              className="flex-1 h-8 px-3 rounded-lg bg-[var(--primary)] text-white dark:text-[#0B1210] text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              انتقال إلى الصفحة
            </button>
          </div>
        </form>

        {/* Tabs */}
        <div className="px-5 pt-3 flex gap-1 border-b border-[var(--line)]">
          {(
            [
              { id: 'surah', label: 'السور' },
              { id: 'juz', label: 'الأجزاء' },
              { id: 'bookmarks', label: `العلامات (${bookmarks.length})` },
            ] as Array<{ id: JumpTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative pb-2.5 px-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === t.id ? 'text-[var(--primary)] font-bold' : 'text-[var(--ink-muted)]'
              }`}
            >
              {t.label}
              {tab === t.id && (
                <span className="absolute bottom-0 right-1 left-1 h-[2px] bg-[var(--primary)]" />
              )}
            </button>
          ))}
        </div>

        {tab === 'surah' && (
          <div className="p-3 border-b border-[var(--line)]">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث باسم السورة أو رقمها..."
                className="w-full h-9 pr-9 pl-3 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm focus:outline-none focus:border-[var(--primary)]"
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--line)]">
          {tab === 'surah' &&
            filteredSurahs.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onJump(s.startPage);
                  onClose();
                }}
                className="w-full px-5 py-3 flex items-center justify-between text-right hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold tabular-nums text-[var(--brass)] w-6">
                    {s.id}
                  </span>
                  <div>
                    <div className="font-bold text-sm">{s.arabicName}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {s.type} · {s.verseCount} آية
                    </div>
                  </div>
                </div>
                <span className="text-xs tabular-nums text-[var(--ink-muted)]">
                  ص {s.startPage}
                </span>
              </button>
            ))}

          {tab === 'juz' &&
            juzList.map((j) => (
              <button
                key={j.juz}
                type="button"
                onClick={() => {
                  onJump(j.startPage);
                  onClose();
                }}
                className="w-full px-5 py-3 flex items-center justify-between text-right hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
              >
                <div>
                  <div className="font-bold text-sm">الجزء {toArabicDigits(j.juz)}</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    بداية سورة {getSurahNameArabic(j.startSurah)}
                  </div>
                </div>
                <span className="text-xs tabular-nums text-[var(--ink-muted)]">
                  ص {j.startPage}
                </span>
              </button>
            ))}

          {tab === 'bookmarks' &&
            (bookmarks.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--ink-muted)]">
                لا توجد علامات مرجعية محفوظة بعد.
              </div>
            ) : (
              bookmarks.map((bm) => (
                <button
                  key={bm.page}
                  type="button"
                  onClick={() => {
                    onJump(bm.page);
                    onClose();
                  }}
                  className="w-full px-5 py-3 flex items-center justify-between text-right hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Bookmark className="w-4 h-4 text-[var(--brass)] fill-current" />
                    <div>
                      <div className="font-bold text-sm">سورة {bm.surahName}</div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {bm.label || `الجزء ${toArabicDigits(bm.juz)}`}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs tabular-nums text-[var(--ink-muted)]">
                    ص {bm.page}
                  </span>
                </button>
              ))
            ))}
        </div>
      </aside>
    </div>
  );
};
